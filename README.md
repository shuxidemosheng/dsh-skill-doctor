<div align="center">

# dsh-skill-doctor

[English](README.en.md) | 中文

**dsh 的技能与插件体检：告诉模型到底看到了什么、插件到底跑起来没、以及下一步该改哪里。**

[![npm version](https://img.shields.io/npm/v/dsh-skill-doctor)](https://www.npmjs.com/package/dsh-skill-doctor)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Node](https://img.shields.io/badge/node-%E2%89%A524-brightgreen.svg)](package.json)
[![dsh](https://img.shields.io/badge/dsh-%E2%89%A50.2.0--rc.2-4176E6.svg)](https://github.com/deepseek-ai/deepseek-harness)

[亮点](#亮点) | [安装](#安装) | [怎么用](#怎么用) | [面板](#面板) | [四个工具](#四个工具) | [规则](#规则) | [命令行](#命令行) | [外部技能挂载](#外部技能挂载可选第二组件) | [它做不到什么](#它做不到什么) | [故障排查](#故障排查)

</div>

技能坏了通常是**静默的**：不加载、被同名覆盖、description 超长被截断、正文里引用的文件根本不存在——用户只看到“模型不用它”。

`dsh-skill-doctor` 把这些隐性问题变成可读的报告。它不做技能市场，也不做**恶意代码判定**；安全侧只有静态启发式风险提示，不替代安全审查。它只回答一个问题：**这个东西在 dsh 里到底能不能正常工作？**

<p align="center">
  <img src="https://unpkg.com/dsh-skill-doctor@1.4.2/docs/images/checkup-report.png" alt="技能体检报告：13 个技能简介超长，模型看不到后半段触发词">
</p>

一次真实体检：36 个技能里有 13 个简介超长，**模型只看得到前半段**。报告把被切掉的那段原文原样贴出来——`nature-citation` 的「分段引用、自动给出引用、Nature 系列引用」，这些触发词从来没有进入过模型的上下文。

**449 个测试 · 4 个工具 · 4 行组件 · 运行时零依赖**

## 什么时候该用它

遇到下面任何一种情况，先跑一次体检，再决定改哪里：

| 你看到的 | 通常是什么 |
|---|---|
| 模型从来不用你写的 skill | 简介超长被截断，触发词落在切口之后 |
| skill 装了，但 `/` 菜单里没有 | frontmatter 不完整，或文件不在扫描根目录下 |
| 两个插件抢同一个技能名 | 同名只有一处生效，另一处静默失效 |
| 插件显示「已安装」，但功能没出现 | 组件行加载失败，或它的 patch 没生效 |
| 改完简介，不知道有没有变好 | 用复诊对照上次存档，别靠感觉 |

体检只读不改：扫描技能文件与插件运行时状态，给出问题、原因和处方。

## 亮点

- **告诉你模型到底看到了什么。** 不是一句“简介超长”，而是把截断后那段原文**原样贴出来**——你一眼就能看出自己的触发词在不在里面。
- **每条问题都给处方。** 🔧 能自动修 / 🖥 一条命令 / ✍️ 只能人工改，三档分得开，不用猜“然后呢”。简介截断还能直接出**改写工单**（触发词骨架 + 字数预算），模型填稿、你确认后写入——诊断到修复不再断链。
- **判断插件是真跑起来了，还是只是装了。** 读运行时 fiber 阶段，`failed` 的插件会被点名；探测不到时明确说“没查到”，而不是当成没问题。
- **会诊：技能和插件交叉看。** “0 个技能”未必是技能坏了——插件报告列出所有动了技能链路的 patch（谁 → 哪个条目 → 哪个键），技能报告在空手而归时反向指向插件层。
- **输入框里就能用，不经过模型。** 打 `/` 有一组中文条目（体检 / 查目录 / 改写 / 复诊 / 诊断 / 会诊 / 审查 / 安装），选中即是蓝色 chip，回车直接出结果——快，也不会被模型转述改写。面板上八个按钮写的是同一组命令。
- **会话里实时看模型在调什么。** 输入框上方常驻一条，模型读了哪个技能、调了哪些工具，一行一条。
- **有病历，能复诊。** 修完 11 个超长简介后再跑一次，报告不该还是一堆“还有 2 个超长”——对照上次存档，它告诉你“好了 11 个、新冒出来 1 个”。默认就开着，不用配置。
- **知道哪些技能模型从来不用。** 面板的「使用统计」按加载次数排行，跨会话累计——静态检查给不出的动态证据。
- **按根因看，不按个数看。** 13 个技能都“简介超长”，如果它们都叫 `nature-*`，那多半是一套模板的问题——报告会把它聚成一条，告诉你改一次顶 13 次。
- **尺子会过期，报告会说明。** “超过 500 字算长”是 dsh 当时的约定，不是常数。报告会把自己按哪个 dsh 版本校准过写出来；版本对不上时，明确提示阈值可能已过期。
- **一个插件，四行组件，可分别开关。** 第二行把 Claude Code / Codex / ZCode 的技能目录挂进 dsh；第三行是安装门禁（遇到「明知有风险仍要装」的插件时关掉它即可安装）；第四行是审查归档（完整结论落盘，可单独关掉）。诊断仍是主线，另外三行都是可选的。
- **门禁有细粒度出口。** 被拦住不等于只能卸载：`/doctor trust <包名>` 把这个包加进信任清单，之后门禁**照样完整审查、照样列出命中项**，只是不据以拒绝，并在报告里标注「按信任清单放行」；`/doctor untrust` 随时撤销。清单在 `$DSH_HOME/skill-doctor/trusted.json`，按包名记、不绑版本，改完立刻生效不用重启。
- **CI 里能跑。** `dsh-skill-lint` 不依赖 dsh 运行时，退出码和 `--json` 都准备好了。

## 安装

```bash
dsh plugin --profile <你的profile> add dsh-skill-doctor
```

装的是最新版；想锁定版本就在名字后面加版本号，例如 `@1.4.3`。

0.14.0 起插件页会显示**四个组件行**（体检 / 外部技能挂载 / 安装门禁 / 审查归档），可以分别开关；第二行默认把三家外部技能挂进 dsh，不想要就在插件页关掉，见[外部技能挂载](#外部技能挂载可选第二组件)。

装完**完全退出并重开** dsh（面板等客户端代码只在启动时加载）。

装好后直接在会话里说话就行，不需要记工具名：

> 帮我体检一下技能

## 怎么用

**最快的是斜杠命令**：输入框打 `/`，选一条（菜单是中文的），补上路径或技能名回车——由插件在本地算，不经过模型。下面三个场景则适合直接说话，让模型挑工具。

**「我怀疑某个技能没生效」**

> 解释一下 nature-citation 为什么可能没被模型用上

得到的是：模型实际读到的那 500 字原文 + 被切掉的触发说法 + 影响大不大 + 怎么改。

**「我怀疑某个插件没跑起来」**

> 查一下 desktop profile 的插件有没有冲突

磁盘层面查条目互抢、重复安装、装了没启用；运行时层面查 fiber 阶段，`failed` 的直接点名。

**「我想知道模型刚才在干什么」**

看输入框上方那条面板，或者点开看完整调用流。

## 面板

<p align="center">
  <img src="https://unpkg.com/dsh-skill-doctor@1.4.2/docs/images/panel-modes.png" alt="面板的功能页：八个按钮对应八条斜杠命令" width="560">
</p>

会话输入框上方常驻一条，点开是本次会话的调用流：

```
🩺 技能医生 · 读入技能 nature-citation      3 技能 · 1 插件 · 12 工具
```

```
🩺 技能医生 · 活动                    3 技能 · 1 插件 · 12 工具   ✕
──────────────────────────────────────────────────────
→ 读入技能 nature-citation
✓ skill_doctor · 29 个技能                        本插件
✓ read · HANDOFF.md
● grep · TODO                                     执行中
──────────────────────────────────────────────────────
只显示最近 20 条。工具属于哪个插件 dsh 没有暴露，只能显示工具名。
```

- **→** 技能加载：模型通过 `skill` 工具读技能，参数里带名字，所以能精确显示读的是哪个
- **绿色 + 「本插件」** 调用本插件自己的工具时标出来
- **●** 还没拿到结果，**✓** 已完成
- 右侧是本次会话累计：技能 / 插件 / 工具各多少次

面板读的是会话当前窗口，**滚出窗口的更早调用看不到**；见过的会攒住，所以累计数字不会倒退。底部写明了这一点。

浮层顶部有「功能 / 活动 / 使用统计」三个标签页。**功能页是入口**：八个按钮（体检全部、只看目录、改写工单、复诊对比、诊断一个、插件会诊、审查插件、门禁安装），点一下高亮，并把对应的 `/命令 ` 送进输入框——补上路径或技能名回车即可，不用记提示词，也不用记命令名。拿不到输入框权限时自动退化为复制到剪贴板，并在页面上直说。**使用统计是跨会话的**：每个技能被读进上下文的次数、最近使用日期、覆盖的会话数——按加载次数排行的“哪些技能模型从来不用”就是诊断的动态证据。数据只存在本机浏览器存储（localStorage），不上传、不进技能文件，面板里可一键清空；模型直接 `read` 技能文件不计——读不到归属，宁可少记不记错。

## 斜杠命令（客户端最顺手的入口）

装好就有八条命令。输入框打 `/` 会看到一组中文条目，选中即变成蓝色 chip，后面直接写参数、回车出结果——**全程不经过模型**：

| 菜单 | 输入框 | 作用 |
|---|---|---|
| 体检 | `/doctor` | 检查全部技能，看有没有坏、模型能否看到，并把同类问题合并。`/doctor trust [包名]` 管理门禁的信任清单（`untrust` 撤销）；`/doctor audit` 查看审查归档（`stats` / `prune` / `<包名>`） |
| 查目录 | `/scope <目录>` | 只检查你指定的目录，不看别处 |
| 改写 | `/rewrite <技能名>` | 给简介超长的技能出改写稿，附字数预算和被切掉的触发词 |
| 复诊 | `/followup` | 和上次体检对比，看哪些修好了、哪些又变差了 |
| 诊断 | `/why <技能名>` | 查一个技能为什么没被模型选中，给出具体原因和改法 |
| 会诊 | `/clash` | 检查有没有插件改坏了技能目录配置，导致技能突然消失 |
| 审查 | `/review <包名>` | 审查新装插件的静态风险提示与和已装插件的冲突；留空读最近一次自动审查 |
| 安装 | `/install <包名>` | 先审 registry tarball，通过后才调官方安装服务；命中高危规则就拒绝 |

输出是纯文本（会话流里的一个节点，不渲染 Markdown 表格），所以只写"先看什么"：

```text
技能体检 · 4 个技能（只查 D://skills）
⛔ 用不了 0 · ⚠️ 影响大 3 · 💡 影响小 0 · 💡 其他 0 · ✅ 正常 1

共性问题（先改这里最划算）
· 简介太长，后半段模型看不到：3 个（占 75%）；名字都以 nature- 开头，多半同一套模板

模型看不到部分触发说法（3 个）
· nature-alpha（565 字）被切掉：分段引用、自动给出引用
```

想要带处方的完整报告，仍然在会话里说「体检技能」让模型跑 `skill_doctor`——两条路读的是同一套扫描逻辑。

**为什么菜单是中文、输入框是 ASCII**：菜单那一列由插件提供，没有字符集限制；输入框里把文本渲染成 chip 走的是 dsh 的 `TEXT_REF_RE = /(^|\s)([/@])([\w-]+)/g`，**JS 的 `\w` 只有 `[A-Za-z0-9_]`**，中文名永远匹配不上。所以「中文名 + 蓝色 chip」在当前 dsh 上互斥，这里选了保住 chip。这些 token 由插件注册的**引用源**（`ctx.inputTriggers.registerSource`，技能的 `/名字` 用的就是它）提供，提交时原样交给命令执行。

面板上八个按钮写的就是这八个 token：点「复诊对比」= 输入框出现 `/followup `，补完参数回车即可。

> 如果哪天 dsh 把上面那条正则放宽到 `\p{L}`，把 `src/source.ts` 里候选的 `token` 换成中文即可，其余逻辑不用动。

> 补充（2026-11-08）：社区有 `dsh-chinese-skill-patch` 能让**中文技能名**被发现、补全和调用。它用 `require.resolve` 定位 `dsh-skill` / `dsh-skill-filesystem` / `dsh-tool-skill` 的 `lib/index.js`，把 `SKILL_NAME` 正则字符串替换成 `[\p{L}0-9]`，再加 `CN_GESTURE` 分支与 CN 版 `skill` 工具。它解决的是**技能名的发现与调用**，没有改输入框的 `TEXT_REF_RE`，也没有让中文变成蓝色 chip —— 上面的结论仍然成立。代价是持久化修改宿主文件、dsh 升级后被覆盖要重打，与本插件「只读、不碰宿主」的纪律冲突，所以不采用。

## 四个工具

| 工具 | 一句话 | 什么时候用 |
|---|---|---|
| `skill_doctor` | 技能体检，结论优先 | 默认先用它 |
| `skill_lint` | 逐条规则，技术口径 | CI、想按规则 ID 排查 |
| `skill_explain` | 解释单个技能为什么不生效 | 已经锁定是哪个技能 |
| `plugin_doctor` | 插件装得对不对 + 跑起来没 | 工具突然不见了 |

### `skill_doctor`

```json
{ "name": "nature-citation" }
```

省略 `name` 就是全体检。范围参数有两种，语义不同：

- `roots`：**只查这些**目录（或直接给某个 `SKILL.md`）。用户点名目录时必须用它，报告开头会写「本次只检查了指定范围」。
- `extraRoots`：在会话可见技能之外**追加**（查同名遮蔽时用），原有技能仍在报告里。

加 `"rewrite": true` 进入**改写工单模式**：不带 `name` 时给所有简介被截断的技能出工单（同前缀的归成模板组，写一份模板 + 各自变量段）；带 `name` 出单技能工单。工单 = 硬约束 + 模型可见/被切原文 + 提取的触发说法 + 确定性骨架——模型填稿、**用户确认后**才写入，写完重跑体检用复诊对比验证闭环。

工单确认之后，写入有两个参数（都必须带 `name`，批量写入不开放，避免一次误改一堆文件）。**1.5.0 起写入是两阶段协议**：第一次调用只返回计划（现值/新值对照或修复清单），**一个字节都不写**；模型把计划呈现给用户、用户确认后，再带上 `confirm: true` 重复调用才真正落盘：

```json
{ "name": "nature-citation", "setDescription": "你确认过的那段简介" }
{ "name": "nature-citation", "setDescription": "你确认过的那段简介", "confirm": true }
{ "name": "demo-skill", "fix": true }
{ "name": "demo-skill", "fix": true, "confirm": true }
```

- `setDescription`：只替换 frontmatter 里 description 那一行（JSON 双引号标量，引号/冒号/`#` 安全转义，其余字节与换行符原样保留），写前备份（轮换 `.bak` / `.bak.1`…，不会被下一次写入冲掉）、写后复验失败自动回滚；写前还会做一致性校验——文件在扫描后被改过就跳过而不是覆盖你的编辑。块标量写法会明确拒绝，请手动改。**工具不生成也不改写文案**，写的就是你给的那段。
- `fix: true`：只跑可自动修的规则（BOM / CRLF），plan → apply → 复验（重扫、错误数不得变多），失败回滚；写前同样有一致性校验。
- 为什么搞两阶段：description 是模型选择技能的依据，被注入的 SKILL.md 正文理论上可以诱导模型改写它——光靠工具描述里写"必须用户确认"挡不住，确认必须是协议参数。

输出顺序固定为「结论 → 证据 → 处方」：

- **结论**：一句话说清能不能用
- **摘要表**：技能、简介长度、截断影响、建议动作
- **模型看到的信息**：模型实际读到的简介**原文**（截到上限为止，不做二次摘要）
- **被切掉的部分**：截断位置 + 被切掉的触发说法 + 影响大/小
- **需要处理的问题**：每条都是「现在什么情况 + 处方」，不写规则名
- **技术细节（可跳过）**：provider、model-invocable、规则 ID 集中在最后

### `skill_lint`

逐条规则的 verbose 模式，规则 ID 直接写在每条前面，按「需要修复 / 描述被截断 / 其他提示 / 正常」分组。

| 参数 | 说明 |
|---|---|
| `name?` | 只查一个技能；省略则查全部 |
| `provider?` | 只看某个 provider |
| `rules?` | 只跑指定规则，例如 `["SD003","SD004"]` |
| `severity?` | `info` / `warn` / `error`，默认跟随配置 |
| `extraRoots?` | 额外扫描的根目录，用于发现同名遮蔽 |
| `format?` | `markdown`（默认）或 `json` |

### `skill_explain`

解释一个技能为什么没出现、没被模型选中、或加载失败：最终获胜的 provider/path、是否 model-invocable、description 长度、`ctx.skills.get` 是否真能加载、同名候选。

### `plugin_doctor`

```json
{ "profile": "desktop" }
```

**磁盘侧**读 profile 的 `package.json` 和每个插件的 `cordis.patch.yml`：

| ID | 级别 | 检查 |
|---|---|---|
| PL001 | warn | 同一个插件在 `dsh.profile.bundles` 里出现多次 |
| PL002 | warn | 两个插件各自 `insert` 同一条目 id（只有一个生效） |
| PL003 | warn | 两个插件改同一条目（后加载的覆盖前面的） |
| PL004 | error/info | 启用了但包不在 / 装了但没启用 |
| PL006 | warn | 插件动了技能链路：禁用技能条目、或关掉默认技能根又不给替代目录 |

**会诊：技能 × 插件交叉。** `skill_doctor` 管技能、`plugin_doctor` 管插件，但真实的故障经常跨两层——
某个插件的 patch 把技能目录改了，技能报告只会显示"0 个技能"，看起来像技能坏了。插件报告的
「会诊」章节把所有会改变"会话里能看到哪些技能"的插件层改动（谁 → 哪个条目 → 哪个键 → 什么值）
摆到一张桌子上；反过来，技能报告在"0 个技能"时也会指向插件层。一个入口、一次交叉判断。

**运行时侧**软探测 `pluginInventory` 拿 fiber 阶段，同时用 `ctx.tools.schemas(exec.agent)` 取当前会话真实的工具列表：

| 证据 | 强度 | 报告怎么说 |
|---|---|---|
| 启用了但 `fiberPhase` 是 `failed` | 确定 | ⛔ 点名，它注册的工具不会出现 |
| 服务不存在 / 超时 | — | 明写“这次没查到”，并强调**这不等于没问题** |
| 本插件工具不在列表里 | 中等 | 💡 并列两种可能：被同名工具占了，或被 agent scope 隐藏 |

`pluginInventory` 只在**桌面端 profile** 挂载，headless 下这一节必然是降级文案。

## 报告长什么样

单技能体检的第一屏（完整报告见下方折叠）：

```text
# 技能体检：`nature-citation`

**结论：能用，但模型只能看到简介的前 500 字；被切掉的正好是你平时叫它用的那些说法。**

| 项目 | 情况 |
|---|---|
| 技能 | `nature-citation` |
| 简介 | 956 字，模型可见前 500 字 |
| 截断影响 | 大（6 个触发说法看不到） |
| 建议动作 | 把触发词移到简介前 500 字以内 |
```

<details>
<summary>展开完整报告（模型看到的信息 / 被切掉的部分 / 处方 / 技术细节）</summary>

```text
## 模型看到的信息

**简介**（模型靠它决定“要不要用这个技能”）：

> Add strict Nature/CNS citations to manuscript text by splitting long passages into
> citable segments, searching only accepted flagship and subjournal titles from Nature
> Portfolio, the AAAS Science family, and Cell Press, filtering by publication time
> range, and exporting one reference-manager-ready output …

共 956 字；模型只能看到前 500 字，剩下 456 字它看不到。
- 模型能自己想到用它：能
- 你能用 `/nature-citation` 手动调用：能
- 正文：3607 字（模型决定用它之后会读全文）

## 被切掉的部分（模型看不到）

> text-to-reference correspondence, "分段引用", "自动给出引用", "Nature系列引用", …

里面有几处“什么时候该用它”的说法，模型完全收不到：

- “分段引用”
- “自动给出引用”
- “Nature系列引用”
- “CNS及子刊”
- “支撑文献”
- “补引用”

**影响：大。** 你平时大概就是这么说的话；模型看不到这些词，就不会主动用这个技能。

### 怎么改

把这些说法提到简介开头（前 500 字以内）。例如在开头加一句：

> 当用户说「分段引用」「自动给出引用」时使用本技能。

改完再跑一次 `skill_doctor`：这里变成“影响不大”，就说明模型能看到了。

## 需要处理的问题

没有别的问题。按上面的方法把触发词提到开头就行。

---

## 技术细节（可跳过）

- 来源：本地文件（provider: filesystem / source: custom）
- 位置：~/.claude/skills/nature-citation/SKILL.md
- 模型能不能自动用（model-invocable）：能
- 能不能用 `/nature-citation` 手动调用（user-invocable）：能
- 简介长度（description）：956 字 / 上限 500
- 阈值校准基线：dsh 0.2.1-rc.2，与当前 dsh 0.2.1-rc.2 一致
- 命中规则：SD004（warn）
```

</details>

多技能体检会先给一组“共性问题”——同一条规则命中很多技能时，通常只有一个根因：

```text
## 共性问题（1 组，先改这里最划算）

同一条规则命中很多技能，通常只有一个根因。按根因看，比按技能逐个看省事：

- **简介太长，后半段模型看不到**（SD004）—— 4 个技能，占 80%
  - 命中：`nature-doc`、`nature-pdf`、`nature-ppt`、`nature-xlsx`
  - 根因推测：4 个技能全部以 `nature-` 开头，大概率出自同一套模板——改模板比逐个改省事得多。
  - 怎么改：把 `nature-` 这套模板里的简介改短（前 500 字说完“什么时候用”），改一次顶 4 次。
```

## 规则

15 条技能规则，全部可以逐条开关或改级别：

| ID | 级别 | 检查 |
|---|---|---|
| SD001 | error | frontmatter 缺失或无法解析 |
| SD002 | error | 技能名不合法（kebab-case）或与目录名不一致 |
| SD003 | error | description 缺失 |
| SD004 | warn | description 超过目录上限（默认 500） |
| SD005 | warn | description 过短/过于笼统 |
| SD006 | error | 正文为空，或只有标题/分隔线 |
| SD007 | warn | 正文 token 估算超过预算（默认 8000） |
| SD008 | warn | `references/`、`scripts/`、`assets/` 引用不存在 |
| SD009 | warn | 多 root/provider 同名技能，可能被遮蔽 |
| SD010 | warn | invocation 字段不是布尔值（含 legacy camelCase） |
| SD011 | info | 技能名过长（>64） |
| SD012 | warn | 可疑指令启发式：忽略前置指令、外传凭证、隐藏 Unicode、裸 ESC、Unicode 标签字符、下载后直执行的管道、长 base64 |
| SD013 | info | 文件带 UTF-8 BOM |
| SD014 | info | 文件使用 CRLF |
| SD015 | warn | 资源引用包含路径穿越 |

> SD012 只是启发式：命中不等于恶意，需要人工复核。它不替代安全审查；插件审查的 RV001–RV012 同理，见下面「新装插件审查」。

## 命令行

插件同时提供 `dsh-skill-lint`，**不需要 dsh 运行时**：

```bash
# 扫描当前项目 / 单个技能 / 外部目录
npx --package dsh-skill-doctor dsh-skill-lint .
npx --package dsh-skill-doctor dsh-skill-lint ./skills/code-review
npx --package dsh-skill-doctor dsh-skill-lint ~/.claude/skills

# CI：JSON + warn 也失败
npx --package dsh-skill-doctor dsh-skill-lint . --json --warn-as-error

# 插件体检（直接读 profile 目录，不需要 dsh 运行时）
npx --package dsh-skill-doctor dsh-skill-lint --plugins --profile desktop
```

### 新装插件审查（静态启发式，非安全结论）

对**已经落盘**的插件目录（通常是 `<profile>/node_modules/<包名>`）做一次只读审查，回答两件事：

- **静态风险提示**：读 `package.json` 的 `dsh` / `scripts` / 依赖、`cordis.patch.yml` 的 insert 与配置、包内文本，跑 RV001–RV012 共 12 条启发式（安装期脚本下载执行、凭据路径、非 registry 依赖、疑似仿冒官方 scope、loader 条目 id 撞车、技能链路改动、远程执行管道、动态执行、不可见字符、体积上限、YAML 锚点）。
- **冲突聚焦**：复用 `plugin_doctor` 的 PL001–PL006，把涉及这个包的冲突单列，并指出冲突的对方插件。

三种只读审查入口（都不安装）：

```bash
# Git Bash：命令行，退出码恒 0（只有目录读不到 / 参数错才返回 2）
npx --package dsh-skill-doctor dsh-skill-lint --review <插件目录> --json
```

```text
/review <包名>     斜杠命令；不带参数则读最近一次自动审查结果
```

模型也可以调 `plugin_doctor` 并传 `review: "<包名>"`，报告会多出「安装审查（新包）」一节，JSON 多一个 `review` 字段。

**边界（比规则清单更重要）**：

- 这是**静态启发式风险提示，不是安全结论**。不替代安全审查、不判定恶意代码。`eval`、`child_process`、`postinstall` 在正常打包产物里几乎必然出现，这类规则刻意只给 `info`；命中不等于恶意。不做 AST / 沙箱 / 依赖供应链审计。
- `--review` 本身只读：不回滚、不删文件、不执行被审包的代码，全程只有 `readFile`。**审查之后是否安装由新入口决定**，见下面「安装门禁」；插件页的安装不受影响。
- 只支持已解压的目录，**不解析 `.tgz`**；不递归包内部的 `node_modules`；单文件 2 MiB、整包 10 MiB、500 文件以上的部分跳过并在报告里说明。
- **自动触发只覆盖插件页安装**：订阅的是 `plugin-manager/changed`。该事件的 payload 只有 `reason`、**不含包名**，所以靠 `scanProfile` 前后 `bundles` 差集定位新包；官方文档说明 CLI 安装与手工编辑不会发这个事件。订阅走进程内的 Cordis 事件表（`ctx.on`）——这张表在整棵上下文树里是同一个实例，与加载顺序、是否兄弟上下文都无关，`tests/review.spec.ts` 用真实 `Context` 锁住了这条前提，并有一条端到端用例。**已在 dsh 桌面版实测**（0.15.0 构建）：`apply` 执行、`ctx.on` 订阅成功、开关插件时收到两次 `{reason:"bundle"}`；此时 `bundles` 未变、差集为空，按设计跳过，真正「装新包触发审查」那一步没有实测。结果只放内存缓存并写一行日志，由 `/review` 主动查——**不要依赖它做门禁**。

### 自动修复

只修**改法唯一**的问题，默认只出计划、不写盘：

```bash
npx --package dsh-skill-doctor dsh-skill-lint ~/.claude/skills --fix          # 只看计划
npx --package dsh-skill-doctor dsh-skill-lint ~/.claude/skills --fix --apply  # 真写
npx --package dsh-skill-doctor dsh-skill-lint . --fix --only SD013            # 只修一条
```

能自动修的就两条：**SD013 BOM**（删掉开头 3 个字节）、**SD014 CRLF**（`\r\n` → `\n`）。

写入前在同目录留一份 `<文件>.bak`，写完立刻按同一份配置复验；复验发现新错误就用备份还原并如实报出来。`--apply` 单独使用会直接报错退出，防手滑。

**刻意不修的**：简介怎么重写、同名技能留哪一个、可疑指令要不要删——这些没有唯一答案，自动改等于替你猜意图。报告末尾会列出“命中了但没动”的规则和原因。

退出码：`0` 通过，`1` 有 error（或 `--warn-as-error` 时存在 warn），`2` 参数/读取错误。

### 安装门禁（审过才装）

这一版新增了**可选的**安装门禁：先把 registry 上的 tarball 取回来在内存里审一遍，命中高危规则就拒绝，通过后才调用 dsh 官方的 `installBundle`。三个入口共用同一套判定：

**启停方式**：门禁是一个独立组件行（`skill-doctor-gate`），在插件页关掉它，插件页与模型工具发起的安装就不再受约束；`--gate` 命令行与 `/install` 命令属于主组件，仍会审。关掉即生效——行开关卸载该 fiber，`ctx.effect` 里注册的还原函数把 `installBundle` 换回原方法，不需要重启（按 compat 行的同一机制推断，本行尚未在真实 dsh 里逐步验证）。老配置里的 `installGate` 键仍被接受，但已不再生效，读到会打一条迁移提示。

```bash
# Git Bash：只审不装，供脚本接退出码
npx --package dsh-skill-doctor dsh-skill-lint --gate <包名或精确版本> --json
```

```text
/install <包名或精确版本>    斜杠命令；审过后在 dsh 里真正安装
```

**增量对照（`--baseline`）**：升级时想看「这次改了什么」，加一个旧版本号：

```bash
dsh-skill-lint --gate <包名>@<新版本> --baseline <旧版本>
```

报告会多一节「本次变更」：新增 / 修改 / 删除的文件清单；命中项如果落在新增文件上，会标出「本次新增」。

**规则仍跑全量**——增量只改变呈现方式，不缩小审查范围，否则旧版本里本来就有的问题会被跳过。两个已知噪音：只比对**可读文本**（二进制不在范围内）；打包产物里带 hash 的文件名（`chunks/index-653r4dtn.js`）会显示成「删旧增新」，那是构建重命名的正常现象。

**CLI 的审查也会进归档**（`source: cli`），与插件内两条路共用同一个文件。CI 里通常不想把流水线记录混进本机归档，加 `--no-audit` 关闭单次，或设一次 `DSH_SKILL_DOCTOR_NO_AUDIT=1` 关掉整轮。

**判定规则**：GT001 安装期脚本把远程下载内容直接执行、GT002 patch 覆盖官方 scope 条目或用 `disabled: true` 静默关掉别人的插件、GT003 运行时依赖指向非 registry 的远端地址。这三条是 `error` 级，命中即拒；RV001–RV012 仍是 `info`/`warn` 提示，只展示、不参与拒绝——正常包几乎必然命中 `eval`、`postinstall` 之类，拿它们阻断会挡掉大量正常插件。

**影子规则（GT004–GT006，只观察不阻断）**：这三条命中会写进报告与归档，但**不改变结论、不影响退出码**。先跑一段时间收集真实误报率，再决定哪条升为 `error`：

| 编号 | 判断 | 为什么先不阻断 |
|---|---|---|
| GT004 | 本版发布者与上一版不同（读完整 packument 的 `_npmUser`） | 换 CI、转移维护权都会触发，正常操作也常见 |
| GT005 | 安装脚本里出现 `node -e` / `python -c` 这类动态求值 | 是 GT001 的盲区（能远程执行但绕过 `curl\|sh` 匹配），但少数构建脚本确实这么写 |
| GT006 | 主版本号跨两级以上（如 2.x → 9.x） | 被劫持账号常用大跳版，但大重构也会这样 |

GT004 需要额外请求一次完整 packument（corgi 格式不含 `_npmUser`），体积上限 1.5 MB，超限或失败就跳过并记一条 note——不会让安装变慢，也不会因此拒绝。

**退出码**：`--gate` 通过 `0`、命中高危 `1`、没审成 `2`。取不到包、解析失败、网络错误一律 `decision: 'error'`，**fail closed，绝不当成通过**。影子规则命中不影响退出码——它没有资格让 CI 变红。

**信任清单（按包放行）**

GT 规则是启发式，一定存在误报，也一定存在「我就是要装」。这种情况不必关组件、也不必改配置，把这个包加进信任清单：

```text
/doctor trust <包名>        加入信任；之后命中高危也放行，报告里标注「按信任清单放行」
/doctor trust               列出现状和文件路径
/doctor untrust <包名>      撤销
```

清单存 `$DSH_HOME/skill-doctor/trusted.json`，与病历同目录但**不按 profile 分**——信任是「我信这个包」，换 profile 不该重记一遍。按**包名**记、不绑版本：信任针对的是包，不是某一次发布。每次安装时现读，加完立刻点「重试」就生效，不需要重启。

三条刻意的设计：

- **放行不等于没问题。** 命中项照样列在报告里，只把结论从「拒绝安装」换成「通过（命中高危，但在信任清单里，已按授权放行）」，并提示撤销命令。
- **`--gate` 命令行不查清单。** 它是「只审不装」的检查工具，脚本靠退出码做门禁；被白名单放行就等于门禁失效。清单只影响 `/install` 与插件页。
- **清单文件坏了按空处理。** 读不出来最多回到默认行为（该拦的照拦），而抛错会让安装直接失败——那比误拦更糟。

插件页被拦时，弹窗里的说明就是这两条路：`/doctor trust <包名>` 后点「重试」，或者临时关掉 `skill-doctor-gate` 那一行。

**边界（比规则清单更重要）**：

- **覆盖插件页，但拦不住命令行。** 插件页的安装会经过 `plugin-manager` 服务实例上的 `installBundle`，doctor 包装了该方法，所以**插件页与模型调 `plugin_manager` 都会被拦住**。这一点是实测的：在真实 dsh 里包装 `setBundleEnabled` 后，插件页开关组合包确实经过包装（remote 按实例属性取方法）。但 CLI 的 `dsh plugin add`、手改 `package.json` 后的 `pnpm install` 不经过服务，属于包管理器的写入路径，**无法覆盖**。
- **被动经过时放行优先。** 插件页那条路只对「命中 GT 规则」阻断；取不到包、网络失败或包装自身出错时**放行并记一条 warn**——一次网络抖动不该让你什么都装不上，而且你未必知道是 doctor 导致的。主动入口（`--gate` / `/install`）仍然 fail closed。误报或明知有风险仍要装时，优先用 `/doctor trust <包名>` 按包放行（见下）；要整体关掉门禁，在插件页把 `skill-doctor-gate` 那一行关掉，装完再打开——不必改配置、不必重启、也不必卸载整个插件。
- **会绕过官方审批链。** `/install` 直接调 `ctx.pluginManager.installBundle`，不会经过 `plugin_manager` 工具的 `danger-full-access` / 单次批准（那层检查在 tool 层），等于以宿主进程权限安装并执行允许的构建脚本。这是自动门禁的代价，用之前要接受。
- **审的和装的是同一个精确版本、同一个源。** `--gate` 只接受包名、精确版本或 dist-tag，拒绝 `^1`、`~1`、`1.x` 这类范围表达式；解析出确切版本后，`/install` 用 `name@exactVersion` 安装。源也做了对齐：插件页调 `installBundle` 时会显式传 `registry`，门禁**直接用它取包**（而不是自己再去读 `~/.npmrc`），`/install` 再把同一个源交回安装。
  仍有一层消不掉的差异：pnpm 在指定源不可达时会回退到本机配置的备用源，所以**字节不保证完全相同**。另外显式传入的 registry 若不是合法 http(s) 地址，门禁直接判 `error` 而**不回退**——静默回退会重新造出「审 A 装 B」。
- **取包失败说得出原因。** `problem` 只给固定类别名，不给 URL 或本机路径：`version-not-found`、`http-404`、`network-error`、`timeout`、`bad-packument`、`no-tarball`、`tarball-too-large`、`registry-override-invalid`。之所以列清楚，是因为以前网络失败会退化成 `UNKNOWN`，用户无从判断是网络不通还是包有问题。
- **不落盘、不执行被审包的代码、不删文件。** tarball 在内存里解压，手写 tar 解析读文本；没有临时目录，也就没有清理动作。
- **不是恶意代码判定。** 不做 AST / 沙箱 / 依赖供应链审计；GT 规则是结构性启发式，会漏报也会误报。

### 审查归档（可选第四组件）

门禁每次审完，把**完整结论**交给归档行：命中的规则、判断依据原文（截断到 500 字）、RV 提示清单、最终决策、这次审查从哪个入口发起。

```text
/doctor audit              最近 10 条
/doctor audit <包名>        这个包的全部历史
/doctor audit stats        条数 / 占用 / 最旧与最新
/doctor audit prune        手动修剪
```

容量与生命周期独立管理：**单条 64 KB、总量 20 MB、5000 条、保留 180 天**，任一超限就从最旧的开始删。存储是单个 JSONL（`$DSH_HOME/skill-doctor/audit.jsonl`）——追加是 O(1)，只在超限时重写整个文件。

**关掉这一行就不再记录**，已有归档保留、仍可用 `/doctor audit` 查询。门禁本身不受影响：它在每次审查时**运行时软探测**归档服务，拿不到就跳过记录。

这也是为什么门禁**不能**把归档服务写进 `inject`——一旦写进去，用户关掉归档行会让门禁跟着失效（cordis 的语义是「注入列表里任一服务缺失就整体不 apply」）。`0.18.0` 那次事故就是这个机制的反面教材。

归档里**不写本机路径**，只写包名、版本、registry 地址和规则 id；证据字段是包内脚本片段这类判断依据，属于审查内容本身。

> **记录里含 registry 地址。** 如果本机配了内网私服，归档会记下那个主机名。文件只在本机、不会被插件上传；但把片段贴到 issue 或群里求助之前，先看一眼这一段。

### 技能装前自检（技能目录，不是插件）

装新技能之前，可以拿待安装目录手动跑一遍：

```bash
npx --package dsh-skill-doctor dsh-skill-lint <待安装目录> --json --warn-as-error
```

`--json` 给机器可读的 `ok / summary / findings`，`--warn-as-error` 让 warn 也算失败；退出码 `1` 可以直接接在脚本里决定要不要继续装。SD012 会报出裸 ESC、不可见 Unicode 标签字符、「下载后直接执行」的管道写法，但一律是 `warn` 级启发式提示——教人用 curl 的技能也会命中，命中不等于恶意，仍需人工看一眼。这一步由你主动发起，插件不 hook 技能导入流程。

GitHub Actions：

```yaml
- uses: actions/setup-node@v4
  with:
    node-version: 24
- run: npx --package dsh-skill-doctor dsh-skill-lint ./skills --warn-as-error
```

## 配置

在 bundle 行上配置：

```yaml
- insert:
    - id: skill-doctor
      name: dsh-skill-doctor
      config:
        maxDescriptionLength: 500
        maxBodyTokens: 8000
        extraRoots:
          - ~/.claude/skills
          - ~/.codex/skills
        rules:
          SD012: info        # 只提示，不吓人
          SD014: 'off'       # 关掉 CRLF 提示
```

| 字段 | 默认 | 说明 |
|---|---|---|
| `maxDescriptionLength` | `500` | 与 dsh 模型目录的 description 上限对齐 |
| `maxBodyTokens` | `8000` | 正文 token 估算预算 |
| `maxFileBytes` | `1048576` | 单文件读取上限 |
| `extraRoots` | `[]` | 额外扫描的技能根；外部目录默认不读 |
| `rules` | `{}` | 规则级覆盖：`off` / `info` / `warn` / `error` |
| `severityThreshold` | `info` | 输出过滤级别 |
| `includeProviders` | `[]` | 只检查这些 provider |
| `excludeProviders` | `[]` | 跳过这些 provider |
| `baseline` | `auto`（默认开启） | 病历：`auto` 按 profile 自动维护；`off` 关闭；或指定文件路径（支持 `~`）。默认即带「复诊对比」，无需配置 |

配置非法时插件只打一行 warn 并禁用自己，**不会阻断会话创建**。

安装门禁**不在这个 config 里**：它是一个独立组件行（`skill-doctor-gate`），用插件页的开关启停。旧配置里的 `installGate` 键仍被接受但已不再生效，读到会打一条迁移提示。

## 外部技能挂载（可选第二组件）

0.14.0 起这个包在插件页显示组件行，每行有自己的开关（前两行还有各自的 `config`）。当前是**四行**：

<p align="center">
  <img src="https://unpkg.com/dsh-skill-doctor@1.4.2/docs/images/component-rows.png" alt="插件页的四行组件：skill-doctor / skill-doctor-compat / skill-doctor-gate / skill-doctor-audit">
</p>


| 组件行 | 模块 | 做什么 |
|---|---|---|
| `skill-doctor` | `dsh-skill-doctor` | 四个体检工具、斜杠命令、面板（只读诊断） |
| `skill-doctor-gate` | `dsh-skill-doctor/gate` | 包装 `installBundle`，插件页安装前审 tarball；关掉即放行 |
| `skill-doctor-audit` | `dsh-skill-doctor/audit` | 把每次审查的完整结论归档，按容量与时间自动修剪；关掉即停止记录 |

后三行在插件页显示的**标题与简介**来自 `<子路径>/locale/{en,zh}.json` 里的 `meta.title` / `meta.description`（1.4.0 起）。技术路径 `dsh-skill-doctor/compat` 仍会以小字列在标题下方——那是模块解析地址，改了 loader 就找不到模块，所以保留。
| `skill-doctor-compat` | `dsh-skill-doctor/compat` | 把 Claude Code / Codex / ZCode 的技能目录挂进 dsh 的技能视图 |

关掉任一行只卸载那一行：关掉挂载行只是撤掉 provider，关掉门禁行只是解除包装，体检照常跑。底层原因：dsh 的一行组件就是 `cordis.patch.yml` 里 `- insert:` 下的一个子项，行开关作用于整行的 fiber（卸载/挂载）。多种能力写进同一个 `apply()` 就只能一起开、一起关，所以拆成多个模块入口，通过 `package.json` 的 `exports` 子路径（`./compat`、`./gate`）暴露。

**默认行为**：patch 里三家来源都写成 `true`，装上即挂载；目录不存在时静默跳过。dsh 原生技能同名时永远优先（rank 100/400 < 导入的 210–470），项目级导入压过用户级导入。

```yaml
- insert:
    - id: skill-doctor
      name: dsh-skill-doctor
      config:
        maxDescriptionLength: 500
    - id: skill-doctor-compat
      name: dsh-skill-doctor/compat
      config:
        sources:
          claude: true
          codex: false
          zcode: false
```

第二行可用字段（未知键 fail-fast 报错，插件只打一行 warn 并自行禁用，**不阻断会话创建**）：

| 字段 | 默认 | 说明 |
|---|---|---|
| `sources` | 三家全开 | `claude` / `codex` / `zcode`；写 `false` 关闭，也可写对象 `{ enabled, project, root, rank }` |
| `extraDirs` | `[]` | 追加任意目录：`{ path, label?, rank? }` |
| `providerName` | `skill-doctor-compat` | provider 名，避免与单独安装的 `dsh-skill-compat-plus` 撞名 |
| `slugifyNames` | `true` | 外来名不合 dsh 的 kebab-case 时自动转换；关掉则跳过该技能 |
| `synthesizeDescription` | `true` | Claude 允许缺省 description，此时从正文首个非空行合成 |

导入时做字段映射：`when_to_use` / `whenToUse` → `whenToUse`，`disable-model-invocation`、`user-invocable` 按语义折算；`allowed-tools`、`model`、`hooks` 这类 dsh 无对应物的字段留在 metadata 里。技能正文仍按需从原文件读取，不复制。

**四条边界，装前先看：**

- **不带热更新。** `list()` 结果由 registry 按 revision 缓存，改了 `SKILL.md` 要重启 dsh 才重新发现（`get()` 仍每次读当前文件）。这是最小移植砍掉 `chokidar` 换来的，代价是**零新增运行时依赖**。
- **只读发现，不做管理。** 不安装、不删除、不改写外来技能文件，也不执行技能里的脚本。
- **导入技能也会被体检。** `SD002`（kebab-case 名）、`SD004`（500 字截断）是 dsh 的约定、不是通用标准，外来技能容易刷出误报。只想看原生技能，在第一行加 `excludeProviders: [skill-doctor-compat]`。
- **和 `extraRoots` 不是一回事。** `extraRoots` 是体检时临时扫一遍文件（一次性、只影响报告）；`compat` 是运行时把技能挂进模型能看到的目录（长期生效）。两者可以都不开。

> 补充（2026-11-08）：社区里 `dsh-plugin-skill-autoroute` 监听 dsh 原生的 `skills/change` 事件来失效自己的技能目录缓存，说明存在比常驻 `chokidar` watcher 更轻的路径。**未验证**：该事件能否让第三方 provider 触发 registry 重新 collect（那个插件只失效自己的缓存）。验证之前，本插件仍不做热更新，上面的结论不变。

> `name: dsh-skill-doctor/compat` 这种第三方包子路径已在真实 dsh 桌面端验证：插件页显示「共 2 个组件 · 2 运行中」，两行都成功加载（那次实测时是两行；后续版本又增加了 `skill-doctor-gate` 与 `skill-doctor-audit`，加载方式相同）（验证的是 loader 与 fiber，不代表 `/doctor` 报告里导入技能的字段取值已在真实会话逐项核对）。若你的环境里第二行显示异常，先看 devtools 里的加载报错。

### 来源与遮蔽（报告里的新指标）

0.15.0 起，报告会多出一节「来源与遮蔽」，回答两个目录级问题：

- **这批技能来自哪里。** 按 `provider` 和来源根目录分组计数，如实列出实际取值，不猜「原生 / 导入」。
- **同名技能谁生效。** 结合 registry 的裁决结果给出确定答案：`demo  胜出 → ~/.claude/skills/demo/SKILL.md`，其余候选标「被遮蔽」。判定的依据是 `ctx.skills.snapshot()` 返回的目录本身就是裁决后的——每个名字只出现一次，用获胜者的文件路径与候选比对即可。路径对不上（例如 `/scope` 指向一个没注册进 registry 的目录）时，如实写「未判定胜出者，以 registry 为准」，不臆测。

所有路径在进报告前都折叠过：用户主目录写成 `~`、项目根写成 `<项目>`、其余绝对路径去掉盘符只留两段，不会带出本机目录结构。与目录预算一样，这一节纯展示——不产生 Finding、不进病历、不影响 `ok` 与退出码；且只在来源不止一种或存在同名副本时出现，单一来源的报告保持原样。

### 目录预算（报告里的新指标）

dsh 给模型的不是技能正文，而是第一层的精简目录：每个技能只有 `name` / `description` / `whenToUse`。这份目录常驻上下文，所以它的**总长度**是一份预算——每个技能单看都合规，几十个加起来仍可能把排在后面的整条条目挤出去，表现为「装了却永远不触发」。逐技能规则（包括 SD004 的 500 字截断）发现不了这个总量问题，这也是第二组件挂进约 50 个外部技能之后才真正值得看的指标。

0.15.0 起，技能数达到 10 个、或字符数达到参考值一半时，报告会多出「目录预算」一节，给出参与的技能数、实测字符数与粗估 token；JSON 输出始终带 `announcement` 字段。小目录的纯文本报告逐字不变，已发布的「示例输出」配图也不受影响。这一节纯展示，**不产生 Finding**、不进病历、不影响 `ok` 与退出码。

> **参考值 8000 字符不是 dsh 的已知阈值。** 它来自社区插件 `dsh-skill-hub` 的注释（称取自 Codex 初始技能清单的硬上限），我没有查到 dsh 官方资料确认它是同一阈值，也没有在真实会话里复现「尾部条目被截断」。因此这里只给实测数字、不判定是否超限，JSON 里的 `referenceCalibrated: false` 也是这个意思。

## 病历与复诊

体检一次不难，难的是知道“这次比上次好还是坏”。两种用法：

**默认就开着，不需要任何配置**：每次体检自动存病历、自动和上次对比——第一次建档时报告会说明，从第二次开始自带「复诊对比」。病历按 profile 分文件存在 `~/.dsh/skill-doctor/` 下，是你自己的数据目录，几 KB。

不想要就显式关掉（唯一会写病历的功能随之停用）：

```yaml
config:
  baseline: off    # 也可以写具体文件路径，自己管文件
```

**CLI 手动（CI / 想自己管文件）**：

```bash
# 第一次：体检 + 存病历
dsh-skill-lint ~/.claude/skills --save skill-doctor-baseline.json

# 修完之后：复诊，报告里多一节「复诊对比」
dsh-skill-lint ~/.claude/skills --compare skill-doctor-baseline.json

# 确认没问题后，把新状态存成下一份病历（一条命令完成“对比 + 存档”）
dsh-skill-lint ~/.claude/skills --compare skill-doctor-baseline.json --save skill-doctor-baseline.json
```

复诊对比按规则聚合，跟聚类同一个哲学——按根因看，不按个数看：

```text
## 复诊对比

对照上次的病历 `skill-doctor-baseline.json`（2026-10-31 存档），按规则看差值：

- ✅ 好转：简介太长，后半段模型看不到 4 → 2；简介太短或太笼统 1 → 0
- ⚠️ 变差：正文里提到的文件找不到 0 → 1（`new-report`）
- 🆕 这次新扫到：`new-report`
- 🗑 上次有、这次不在：`other-pdf`（改名或删了？）

整体：问题总数 5 → 3。
```

- 病历是普通 JSON，可以提交进仓库；CI 里 `--compare --json` 之后读 `comparison.regressed`，非空就挂门禁。
- 口径要一致：病历会记下当时的 `severityThreshold` 与启用的规则集，口径不同时报告会明确提示“数字不可直接比”，而不是硬比。
- **写入只有三条路径，全部带备份与复验，写操作走两阶段确认**（1.5.0：首次调用只出计划，`confirm: true` 才落盘）：① `baseline` 配置后写自己的病历 JSON；② `skill_doctor { name, setDescription }` 在用户确认草稿后写入 description 那一行；③ `skill_doctor { name, fix: true }` 做字节级的 BOM/CRLF 修复。工具不会自己生成或改写文案，也不碰语义内容。
- **同一条写入在终端也有确定性命令**：`dsh-skill-lint --set-description <技能名> --from <草稿文件>`（加 `--apply` 才落盘）与 `--fix --apply`。两者共用同一套实现（YAML 安全转义、保留其余内容与换行符、`.bak`、复验失败自动回滚），客户端里不必开终端。

## 它做不到什么

这几条是能力边界，不是没做：

- **不知道「工具属于哪个插件」。** 工具注册表没有 owner 字段，`schemas()` 能给全量工具名，给不出“谁注册的”。所以“A 和 B 撞名了”只能给疑似，不指名。
- **不知道「插件为什么失败」。** 运行时快照只投影 fiber 阶段，没有错误信息；dsh 也不落盘启动日志，失败只进桌面端 stdout。
- **看不到「完全没被 dsh 收录」的技能。** 名字不合规或文件头坏到解析不了的，压根不在视图里——要用 `roots` 指向那个目录，让插件直接扫文件才看得到。
- **不判断技能内容写得好不好。** 自动修复只有 BOM / CRLF 两条字节级规则；简介改写只出工单、由模型填稿、你确认后才写入，插件自己不生成文案。
- **拦不住命令行安装。** 插件页与模型工具发起的安装会经过包装后的 `installBundle`，所以**能被拦住**；但 `dsh plugin add` 和手改 `package.json` 后的 `pnpm install` 走的是包管理器的写入路径，不经过服务，无法覆盖。另外 `--review` 只读、不拒绝、不回滚、不删文件。目录预算只报实测数字，不判定是否超限。
- **token 估算是近似值。** ASCII ≈ 4 字符/token，CJK ≈ 0.75 token/字符，不承诺与 provider tokenizer 一致。
- **同名检测只扫配置的 root。** 看不到 registry 内部所有候选，结论标注为“候选”。
- **远端/虚拟技能没有文件级检查。** 没有本地路径，编码和引用规则自动跳过。
- **外部技能挂载不监听文件变化。** 第二行不带 watcher，改了 `SKILL.md` 要重启 dsh；它也不做字段之外的语义转换，外来技能不合 dsh 命名规则时只能 slug 化或跳过。
- **不判断外来技能合不合原 agent 的规矩。** 体检用的是 dsh 的规则（SD001–SD015），对 Claude / Codex 的技能只能给出"在 dsh 里会怎样"，不代表它在原工具里有问题。

## 兼容性承诺（1.0.0）

1.0.0 承诺稳定的是**这些**：

- 四个工具名与参数 schema：`skill_doctor` / `skill_lint` / `skill_explain` / `plugin_doctor`
- 八条斜杠命令的名字与用法，含 `/doctor trust` 子命令
- 配置键名与取值范围
- `cordis.patch.yml` 里四行组件的 `id`
- CLI 的 `--json` 字段与退出码语义（`0` 通过 / `1` 命中 / `2` 未审成）

**不承诺**与任意 dsh 版本兼容。下面四条契约由 dsh 定义，不在本仓库控制范围内：

| 契约 | 由谁定义 | 变了会怎样 |
|---|---|---|
| `pluginManager` 服务名 | dsh 的 plugin-manager | 拿不到服务，门禁静默降级 |
| `installBundle(spec, options)` 签名 | 同上 | 包装失效或行为异常 |
| `cordis.patch.yml` 的行结构 | dsh loader | 组件行加载失败 |
| 子路径 `exports` 的加载方式 | dsh loader | `./gate`、`./compat` 入口不可用 |

这四条变化时会跟随调整，**必要时发 2.0.0**。

`engines.dsh` 目前是开放下界 `>=0.2.0-rc.2`：dsh 仍在 rc 阶段，锁上界会让新版本装不上，所以没有锁。发现某个 dsh 版本不兼容时，先确认 `pluginManager` 服务名是否还在、`cordis.patch.yml` 是否还是四行结构，这两处是最常见的失效点。

## 故障排查

**工具完全没出现**

先确认插件真的进了 profile：

```bash
dsh plugin --profile <你的profile> list
```

在列表里就看工具名冲突——四个工具里少了某一个，说明被别的插件抢先注册，本插件会主动让位（日志里有一行 `already registered — skipping it`）。

**面板没出现，但工具正常**

1. 确认是**完全退出**重开，不是关窗口（托盘退出，或确认进程清空）
2. 打开开发者工具看控制台，`dsh-skill-doctor` 相关报错会写明原因
3. 条在但永远显示「还没有工具调用」→ 是会话 props 没注入，不是面板没加载

**报告里技能数是 0 或偏少**

`skill_doctor` 默认只看 dsh 当前视图。想只扫 `~/.claude/skills` 这类 dsh 不收录的目录，给 `roots`（限定范围），或在会话里说「只体检 D://skills 这个目录，别的地方不要看」。

**插件体检显示「运行时状态这次没查到」**

这是降级，不是失败：`pluginInventory` 只在桌面端 profile 挂载，headless 模板没有。headless 下这一节永远是降级文案。

**配置写错后工具全没了**

配置非法时插件会自禁用（设计如此，避免坏配置阻断会话）。检查 `cordis.patch.yml` 里 `config` 的字段名和类型，改回合法值重启即可。

## 工作原理

1. `ctx.skills.snapshot({ cwd, scope })` 拿当前视图的获胜技能
2. `ctx.skills.get(name)` 拿完整正文，确认它真的能加载
3. `path` 指向本地文件时，只读地读一遍原始 `SKILL.md`，做 frontmatter/引用/编码检查
4. 远端或虚拟技能没有本地路径，自动跳过文件级规则
5. 范围参数分两种：`roots` **限定**只查这些目录（用户点名目录时用），`extraRoots` 在会话技能之外**追加**（查同名遮蔽时用）
6. 文件级检查一律只读；写入只有四条显式路径（`baseline` 的病历 JSON、`setDescription` 写用户确认过的那一行、`fix` 修 BOM/CRLF、`/install` 在门禁通过后调用官方 `installBundle`）；前三条带轮换备份与复验回滚（1.5.0 起写操作还需 `confirm: true` 两阶段确认），最后一条由官方负责失败恢复
7. 第二组件行是独立模块（`src/compat-entry.ts`），`apply()` 里只做 `ctx.skills.registerProvider()`；它只读地发现外来技能，不参与上面任何一条写入路径
8. 第三组件行是独立模块（`src/gate-entry.ts`），`apply()` 里只调 `registerInstallGate(ctx, 'block')`；它只在安装链路前加一道判定，不写 profile、不回滚、不改包内容

它**不执行**技能里的脚本，**不自动改写**文案或语义，**不发送**技能内容到网络。

## 与同类插件的关系

生态里和技能沾边的插件大致三类，回答的问题不同，可以一起装：

- **管理类**（浏览、搜索、导入导出、删除技能）：回答"技能在哪、怎么增删"。
- **统计类**（技能使用记分板、被调用次数排行）：回答"用了多少"。本插件的面板也统计加载次数，但用途是"给诊断补动态证据"，不做长期看板。
- **插件审计类**（生态评分、路由鉴权、安装前试装门控）：回答"这个插件安不安全、能不能装"，并据此**拒绝**安装。

本插件回答的是**"为什么坏了 / 为什么模型不选它"**——诊断方向。安全侧有 SD012、RV001–RV012 两组提示（只提示、不下结论）与 GT001–GT003 三条门禁规则（命中即拒绝，可用信任清单按包放行）。不做恶意代码判定；命令行 `dsh plugin add` 与手改 `package.json` 后的 `pnpm install` 不受门禁约束，也不做完整的供应链审计。

0.14.0 起的第二组件把「挂载外部技能目录」也纳入了这个包，但它只做只读发现，仍不做浏览、增删、导入导出、技能市场或热更新；已单独装了 `dsh-skill-compat-plus` 的话，两边 provider 可共存（默认名不同）。

## 路线图

- ✅ 处方分级（能自动修 / 一条命令 / 只能人工）
- ✅ 插件运行时体检（fiber 阶段 + 工具注册表交叉）
- ✅ 会话内活动面板 + 跨会话使用统计
- ✅ 病历与复诊（`baseline: auto`，默认开启）
- ✅ 按根因聚类、规则阈值版本校准
- ✅ 技能 × 插件会诊（`PL006`）
- ✅ 改写工单 + 确认后写入（`setDescription`）
- ✅ 目录范围参数、斜杠命令与中文菜单
- ✅ 三组件行：体检 + 安装门禁 + 可选外部技能挂载（`./gate`、`./compat` 子路径导出，零新增依赖）
- ✅ 安装门禁（`--gate` / `/install`，GT001–GT003，审过才装）
- ⬜ 规则文档站与 capability registry
- ⬜ `skill_ab`：同一 prompt 带/不带技能各跑一次，比较 token、延迟和输出

## 开发

```bash
npm install
npm run build     # tsc + esbuild（host / cli / client / compat 四份产物）
npm test          # 442 个用例
npm run smoke     # 真 loader 冒烟
npm run e2e:all   # 真实 dsh headless，全组
```

客户端面板改动后要 `npm run build` 再重启 dsh；`tests/client-bundle.spec.ts` 会验证 bundle 外壳、导出和槽位注册，但视觉效果只能肉眼验。

## License

MIT
