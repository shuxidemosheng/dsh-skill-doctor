/**
 * 落盘层：备份 → 写入 → 复验 → 复验失败自动回滚。
 *
 * 单独抽出来是因为"写文件"必须带这几个保护，任何一个缺失都会让
 * 一个 bug 变成用户技能被改坏：
 *   - 写前一致性校验（1.5.0）：计划时的内容与磁盘现状不一致就跳过——
 *     编辑器/同步盘在扫描与修复之间改过文件的话，直接写会把用户的
 *     修改静默回退成旧内容（TOCTOU）；
 *   - 备份：独占创建（COPYFILE_EXCL），并发修复也不互相覆盖（1.5.0）；
 *   - 原子写入（1.5.0）：先写同目录临时文件再 rename，崩溃/磁盘满
 *     不会留下半截目标文件；
 *   - 复验回滚：写完重扫，不过就还原。
 */
import { constants as fsConstants } from 'node:fs'
import { copyFile, readFile, rename, rm, writeFile } from 'node:fs/promises'
import type { FixTarget } from './plan.js'

/** 复验回调：返回空数组表示这份改动是安全的，否则返回人话问题列表。 */
export type Verify = (target: FixTarget) => Promise<readonly string[]>

export interface FixOutcome {
  readonly target: FixTarget
  /** applied 成功；failed 没写成；rolled-back 写成了但复验不过，已还原；
   *  skipped-stale 计划时的内容与磁盘现状不一致，为防覆盖用户编辑主动跳过。 */
  readonly status: 'applied' | 'failed' | 'rolled-back' | 'skipped-stale'
  readonly backup?: string
  readonly error?: string
  /** 复验发现的问题（rolled-back 时非空）。 */
  readonly problems: readonly string[]
}

/**
 * 独占创建备份：从 .bak 到 .bak.99 依次尝试，COPYFILE_EXCL 保证目标已存在
 * 即失败——两个进程并发修复同一目录时不会选中同一个名字互相覆盖
 * （旧实现 existsSync 探测后再复制，探测与复制之间的窗口就是竞态）。
 * @param file - 原始文件路径。
 * @returns 实际创建的备份路径。
 */
export async function createBackup(file: string): Promise<string> {
  let lastError: unknown
  for (const candidate of backupCandidates(file)) {
    try {
      await copyFile(file, candidate, fsConstants.COPYFILE_EXCL)
      return candidate
    } catch (error) {
      lastError = error
      // 目标已存在 → 换下一个名字；其他错误（源文件读不到等）直接失败。
      if ((error as NodeJS.ErrnoException | undefined)?.code !== 'EEXIST') throw error
    }
  }
  throw new Error(
    `备份文件太多了（.bak.1 ~ .bak.99 都已存在），请先清理；最后一次错误：${
      lastError instanceof Error ? lastError.message : String(lastError)
    }`,
  )
}

/** 备份路径候选：.bak、.bak.1 … .bak.99。 */
function backupCandidates(file: string): readonly string[] {
  return [`${file}.bak`, ...Array.from({ length: 99 }, (_, index) => `${file}.bak.${index + 1}`)]
}

/**
 * 原子写入：先写同目录临时文件，再 rename 到目标。
 * 同目录 rename 在 Windows/POSIX 上都是原子操作；进程崩溃或磁盘满最多
 * 留下一个 .tmp 旁路文件，不会留下半截目标文件。
 */
export async function atomicWriteFile(
  file: string,
  data: string | Uint8Array,
  encoding: BufferEncoding = 'utf8',
): Promise<void> {
  const tmp = `${file}.tmp-${process.pid}`
  try {
    await writeFile(tmp, data, encoding)
    await rename(tmp, file)
  } catch (error) {
    try { await rm(tmp, { force: true }) } catch { /* 清理失败忽略：tmp 是旁路文件 */ }
    throw error
  }
}

/**
 * 依次应用修复。单个文件失败不影响其他文件。
 * @param targets - 修复计划里的目标。
 * @param verify - 写后复验；返回问题列表则回滚。
 */
export async function applyFixes(
  targets: readonly FixTarget[],
  verify: Verify,
): Promise<FixOutcome[]> {
  const outcomes: FixOutcome[] = []

  for (const target of targets) {
    // 写前一致性校验（TOCTOU）：plan 读过 before 之后，文件可能已被编辑器/
    // 同步盘改过——直接写会把期间的修改静默回退成旧内容。不一致就跳过，
    // 让用户重新体检生成新计划（verify 是语义级检查，查不出这种漂移）。
    let current: Buffer
    try {
      current = await readFile(target.file)
    } catch (error) {
      outcomes.push({
        target,
        status: 'failed',
        error: `写入前读文件失败：${error instanceof Error ? error.message : String(error)}`,
        problems: [],
      })
      continue
    }
    if (!current.equals(target.before)) {
      outcomes.push({
        target,
        status: 'skipped-stale',
        error: '文件在扫描后被修改过（与计划时的内容不一致），为避免覆盖你的编辑，本次跳过；请重新体检生成新计划再修复。',
        problems: [],
      })
      continue
    }

    let backup: string
    try {
      backup = await createBackup(target.file)
    } catch (error) {
      outcomes.push({
        target,
        status: 'failed',
        error: `备份失败，没有写入：${error instanceof Error ? error.message : String(error)}`,
        problems: [],
      })
      continue
    }

    try {
      // 字节级写入：target.after 是 Buffer（BOM/CRLF 修复要求字节精确），
      // atomicWriteFile 对 Uint8Array 忽略 encoding，原样落盘。
      await atomicWriteFile(target.file, target.after)
    } catch (error) {
      outcomes.push({
        target,
        status: 'failed',
        backup,
        error: `写入失败：${error instanceof Error ? error.message : String(error)}`,
        problems: [],
      })
      continue
    }

    let problems: readonly string[]
    try {
      problems = await verify(target)
    } catch (error) {
      problems = [`复验过程本身出错：${error instanceof Error ? error.message : String(error)}`]
    }

    if (problems.length > 0) {
      // 复验不过说明这次修改引入了新问题，立刻用备份还原，
      // 宁可什么都没改成，也不能把用户的技能留在更坏的状态。
      try {
        await copyFile(backup, target.file)
        outcomes.push({ target, status: 'rolled-back', backup, problems })
      } catch (error) {
        outcomes.push({
          target,
          status: 'failed',
          backup,
          error: `复验不过且还原失败，请手动用备份覆盖：${error instanceof Error ? error.message : String(error)}`,
          problems,
        })
      }
      continue
    }

    outcomes.push({ target, status: 'applied', backup, problems: [] })
  }

  return outcomes
}
