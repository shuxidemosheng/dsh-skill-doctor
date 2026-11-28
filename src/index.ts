/**
 * dsh-skill-doctor —— 技能体检。
 *
 * 模型工具：
 *   skill_doctor  —— 技能体检（结论优先）
 *   skill_lint    —— 静态 lint（frontmatter/name/description/体积/引用/遮蔽/可疑指令）
 *   skill_explain —— 解释一个技能为什么没出现、没被模型选中、或加载失败
 *   plugin_doctor —— 已安装插件之间的结构性冲突（抢同一条目、重复安装、装了没启用）
 *
 * 斜杠命令（宿主侧，原生蓝色 chip）：`/doctor`、`/scope`、`/followup`、`/rewrite`。
 *
 * CLI：`dsh-skill-lint`，给技能作者和 CI 用。
 *
 * 纪律：
 *  - 绝不 export default（Loader 的 unwrapExports 会折叠模块并丢掉 inject）；
 *  - apply() 内不做 IO；配置非法时 warn + return，绝不阻断会话创建；
 *  - 工具名撞车时先查 ctx.tools.get，确定性让位；
 *  - 技能文件本体默认只读；仅有的三类写入（病历 JSON、setDescription 的
 *    description 单行、BOM/CRLF 字节修复）都要求显式参数并带备份回滚，
 *    1.5.0 起走两阶段确认（先出计划，`confirm: true` 才落盘）；
 *  - 不执行技能里的脚本。
 *
 * @module dsh-skill-doctor
 */
import type { Context } from '@deepseek-ai/cordis'
import { registerCommands } from './commands.js'
import { registerInstallWatch } from './plugins/review.js'
import { resolveConfig } from './config.js'
import type { Config } from './config.js'
import { buildDoctorTool } from './tools/doctor.js'
import { buildExplainTool } from './tools/explain.js'
import { buildLintTool } from './tools/lint.js'
import { buildPluginTool } from './tools/plugin.js'
import { TOOL_NAMES } from './tool-names.js'

export const name = 'skill-doctor'

/** 宿主服务依赖：工具注册、技能注册表、会话工作目录。 */
export const inject = ['tools', 'skills', 'workingDirectory'] as const

/** 本插件注册的工具名（与 tools 数组顺序一致）；定义在 tool-names.ts，供运行时体检复用。 */

/**
 * 注册技能体检工具。
 * @param ctx - 携带 tools / skills / workingDirectory 的 Cordis 上下文。
 * @param config - patch 行里的 config。
 */
export function apply(ctx: Context, config: Config | undefined): void {
  let resolved
  try {
    resolved = resolveConfig(config)
  } catch (error) {
    ctx.logger.warn(
      `skill-doctor disabled: invalid config: ${error instanceof Error ? error.message : String(error)}`,
    )
    return
  }

  const tools = [
    buildDoctorTool(ctx, resolved),
    buildLintTool(ctx, resolved),
    buildExplainTool(ctx, resolved),
    buildPluginTool(ctx, resolved),
  ]
  for (const [index, tool] of tools.entries()) {
    const toolName = TOOL_NAMES[index]!
    if (ctx.tools.get(toolName) !== undefined) {
      ctx.logger.warn(`skill-doctor: tool "${toolName}" is already registered — skipping it`)
      continue
    }
    ctx.tools.register(tool)
  }

  // 命令是加分项：服务探测不到（老版本 dsh）或注册失败，都不能影响上面四个工具。
  try {
    registerCommands(ctx, resolved)
  } catch (error) {
    ctx.logger.warn(
      `skill-doctor: slash commands unavailable: ${error instanceof Error ? error.message : String(error)}`,
    )
  }

  // 安装完成事件的订阅是「尽力而为」：探测不到服务时函数内部只记一行 info 就返回，
  // 绝不把 remote 写进 inject，也绝不影响上面四个工具。
  try {
    registerInstallWatch(ctx)
  } catch (error) {
    ctx.logger.warn(
      `skill-doctor: install watch unavailable: ${error instanceof Error ? error.message : String(error)}`,
    )
  }

  // 插件页安装门禁已拆成独立组件行（id: skill-doctor-gate，入口 gate-entry.ts）。
  // 这样遇到「明知有风险仍要装」的插件时，在插件页关掉那一行即可安装。
  // 老配置里的 installGate 键仍然接受，但已不再生效，这里给一次迁移提示。
  if (resolved.installGate !== undefined) {
    ctx.logger.warn(
      `skill-doctor: config.installGate is deprecated and no longer takes effect (got "${resolved.installGate}"); `
      + 'turn the "skill-doctor-gate" component off in the plugin page instead',
    )
  }
}
