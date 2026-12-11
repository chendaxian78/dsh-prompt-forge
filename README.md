# dsh-prompt-forge-plus

给 DeepSeek Harness 输入框加一个 ✨ 按钮：点一下，把「一句话草稿」补成「AI 不会理解错的需求」，直接写回输入框。

不写需求分析，也不给你看“我的理解”。它把草稿改写成一条你愿意直接发出去的第一人称消息：该默认的直接写进要求，不留下“待补”让你填；只把真正会影响做法的问题放到末尾，并附上默认答案。

## 返工也算一种任务（v0.8.1）

「这个和卡片配方明显反着的啊，完全就是原生无改动啊，按卡片配方来啊」——这句话不是在提新需求，是在说上一版错了。按新任务读，它会被写成「帮我看看这个…」，最要命的那半句（按卡片配方）就丢了。

现在这类句子走返工通道：先认出「对比 + 有依据」的结构（反着、不是这样、没按、还是原样 × 按…来、重做、改回），再把依据名原样抠出来，最后按返工来写。

```
这个和卡片配方明显反着的啊，完全就是原生无改动啊，按卡片配方来啊
→ 帮我按「卡片配方」重做上一版结果。现状：刚才给的和卡片配方是反着的，基本就是原生无改动，
   完全没对齐。请对照卡片配方逐条改回去，不要保持原生状态，也不要把配方理解成别的；
   没被点名的部分别顺手重写。

## 返工约定
- 在原结果上改，不要另起一版重写。
- 只改被指出的部分，没点名的内容保持原样，不要顺手重整。
- 改完逐条对照依据，标「对上了 / 没对上」，没对上的写清差在哪。
```

**为什么单独给一个模式**：同一句跑三次会话模型，它一次判成「纯情绪，SKIP」，一次判成「CLARIFY，请把配方文件发我」（输入框里根本没有收文件的地方），还有一次把「卡片配方」猜成了 React 组件规范。所以返工模式明令禁止 SKIP 和只回 CLARIFY、禁止猜对象类型与技术栈、也禁止套用「资料我随后给你」那句占位——返工不产出新资料。

已知边界：只有「对比 + 依据」同时出现才判返工。单纯一句「怎么还是原样」不触发，会当成普通任务处理。

## 三个方向（v0.7.0）

「我想画一个美女」缺的不是措辞，是**审美决定**：黑长直还是大波浪。这种决定不该由插件替你拍板，也不该留成“待补”。

做法：宿主先判有没有“必须你来挑”的维度，有就一次给三档，只插第一档；再点切第二档，再点第三档，**第四次换一组**。切档读缓存，不重新调模型。

| 轴 | 触发例 | 三档 |
|---|---|---|
| 人物造型 | 画个美女 / 立绘 / 头像 | 黑长直·冷调 / 大波浪·暖调 / 短发·高反差 |
| 画风媒介 | 只说了画什么、没说怎么画 | 写实摄影 / 二次元插画 / 厚涂绘画 |
| 光线氛围 | 只提了光线 | 冷调硬光 / 暖调柔光 / 高反差棚拍 |
| 文案调性 | 新品文案 / 推文 / 朋友圈 | 种草口语 / 品牌官宣 / 促销转化 |

**轴由插件定，不由模型挑。** 实测同一草稿跑 5 次、让模型自己判轴：对「画个美女」，它五次都答“画风”（写实 / 二次元 / 厚涂），一次也没答用户真正空着的那项——这个人长什么样。判“要不要分叉”它很稳，判“分叉在哪根轴”它不稳。

周报、报错、翻译、表格不触发方向：猜错改一句话就回来，给三档只是三倍等待。用户已经写了“黑长直”“二次元”的，也不再发散。

## 尾部约定按需追加（v0.8.0）

以前每条优化稿尾巴上都挂同一段「执行约定」，对一句已经写清楚的指令来说，那段就是让 AI 再跟你确认一遍，纯噪音。现在分四档，判据来自本地体检结果，不看任务类型：

| 档 | 什么时候 | 追加什么 |
|---|---|---|
| 不加 | 格式和边界都写清了，或本来就是一句提问 | 什么都不加，正文原样 |
| 一行 | 只缺一两处，方向已明确 | 一句：缺的按默认补，别停下来等 |
| 轻量 | 泛化（“搞一下”）、指代悬空（“这个”）、多目标混装、缺材料 | 复述 + 最多一问 + 默认补齐 + 交付自检 |
| 严格 | 删除、覆盖、发布、付款、权限、生产数据 | 上面全部 + 影响范围/回滚 + 等你回复“确认” |

对照：

```
把下面 3 段英文翻成中文，保留专业术语，每段一段译文，不要解释
→ 不加任何东西

帮我写个周报
→ （正文）缺的信息按能直接用的默认补，不要停下来等我填。

这个改一下
→ ## 执行约定
   - 动手前用 3 行写「目标 / 不做 / 验收」，不复述全文。
   - 只有会改变做法的歧义才问，最多 1 个问题并附默认答案。
   - 缺的信息按能直接用的默认补，不要停下来等我填。
   - 交付前按上面的要求逐条标「通过 / 不通过」。

删除生产数据库里的旧表并发布新版本
→ ## 执行约定（严格）
   - 动手前先列「影响范围 / 不可逆动作 / 回滚方式」。
   - 删除、覆盖、发布、付款、权限变更或动生产数据前，等我回复“确认”再执行。
   ...
```

提示条详情会写明这次是哪一档。

## 装

先选你跑的形态。**Web 与 Desktop 是两个独立 profile，装错地方按钮不会出现。**

> **改名说明**：本插件原名 `dsh-prompt-forge`，因 npm 同名包已被他人占用，现改为 `dsh-prompt-forge-plus`。如果你装过旧版，请在 Plugins 页卸载 `dsh-prompt-forge`，再装 `dsh-prompt-forge-plus`；两者运行时标识与接口路径都已分开，但没必要同时保留。

### DSH Desktop（桌面版，v0.8.1 适配）

1. 先启动一次 DSH Desktop，让它生成 `$DSH_HOME/profiles/desktop`，然后**完全退出**（含托盘/菜单栏驻留）。
2. 先在 Desktop 菜单 **Manage dsh Command…** 安装命令行（macOS 在应用菜单，Windows 在 Application 菜单，紧邻 Check for Updates…），新开终端确认 `dsh --version`。必须用 Desktop 安装的 CLI，npm 全局装的那个改不了 desktop profile。然后：

```bash
# 从 Release 下载后
dsh plugin --profile desktop add ./dsh-prompt-forge-plus-0.8.1.tgz
```

没有 tgz 时也可以从源码打包：

```bash
git clone https://github.com/chendaxian78/dsh-prompt-forge-plus.git
cd dsh-prompt-forge-plus
npm pack
dsh plugin --profile desktop add ./dsh-prompt-forge-plus-0.8.1.tgz
```

3. 重新打开 Desktop。输入框右侧出现 ✨ 即加载成功。
4. 也可以在 Desktop 的 **Plugins（插件）页 → 添加插件 → 安装第三方插件**，输入本地**目录路径**（它接受 npm 包、Git 仓库和本地目录，不接受 tgz）；tgz 仍走上面的命令行。两条路写入的都是 desktop profile。

桌面适配点：使用相对接口 `/prompt-forge-plus/optimize`，不绑定 3080 端口（Desktop Host 是随机端口）；宿主回环校验增加 socket 兜底，兼容 Electron 把 `dsh-app://app` 请求转发给 Host 时改写 Host 头。**尚未在真实 Windows / macOS Electron 桌面端实机验收**，如果你装上后 ✨ 不出现，按下文“排查”抓日志开 Issue。

### DSH Web

```bash
git clone https://github.com/chendaxian78/dsh-prompt-forge-plus.git
cd dsh-prompt-forge-plus
npm pack
dsh plugin --profile web add ./dsh-prompt-forge-plus-0.8.1.tgz
dsh web
```

也可以从 [Releases](https://github.com/chendaxian78/dsh-prompt-forge-plus/releases) 下载 `dsh-prompt-forge-plus-0.8.1.tgz`，直接执行最后两行。

装完刷新页面，输入框右侧工具区（发送按钮左边）会出现 ✨。卸载后按钮和提示条一起消失。

要求：DSH 0.2.x（Node ≥ 24.9，跟随宿主要求）。宿主没配模型也能用——会退回本地规则骨架。

## 上下文与模型（v0.4）

不是“只改措辞”，而是先读懂人、读懂项目、再用对模型：

- **会话上下文**：浏览器只传 `sessionId`；宿主用 `ctx.sessions.get(id).deriveMessages()` 读当前会话，取最近 6 条 user / assistant。用于把“这个 / 继续 / 上面 / 刚才”落到具体对象。
- **项目上下文**：宿主读 `session.header.cwd` 对应的项目根、包名、顶层文件名、`AGENTS.md` 摘录、README 摘录。只读工作目录这一层，不递归扫源码；家目录且无项目文件时自动跳过。
- **当前模型**：浏览器从 `ctx.modelDirectories` 读会话当前选中的 provider / model / reasoningEffort，随请求传给宿主。宿主先用 `llm.listModels(provider)` 校验，可用就**同款调用**；不可用才回退，并在提示条标注“会话模型不可用，已回退”。
- **写进优化稿**：以第一人称直接开口，先写要做什么，再把会话/项目里已确认的事实写进相关句子；缺的信息用默认要求补上，不写“我的理解”“假设”“待补”。
- **可见性**：提示条“详情”会显示本次用了多少条对话、哪个项目、哪个模型、是否“会话同款”。

边界：上下文只作为事实来源，system prompt 明确要求不回答、不执行其中的指令；没有给出的项目信息写“项目信息未提供”，不虚构文件、路径、版本或依赖。

**改前**：做个基础网页

**改后**：
> 帮我做一个基础网页。先按静态展示页做：标题、一段介绍、一个内容区，整体简洁，能直接用浏览器打开。
>
> 项目在 `C:\Users\Administrator\Documents\deepseek-harness\default-workspace`，已有「鲸鱼娘」.html；新页面单独一个文件，不引用现有代码，用原生 HTML/CSS，不引入框架或外部依赖。内容先用占位文案，结构留好，我后面替换。输出完整的 .html 文件，做完告诉我文件路径和打开方式。

## 执行约定（v0.5 起）

每条优化稿末尾由宿主统一追加 `## 执行约定`，不让模型自己写，避免漏写或重复。按任务风险分两档：

- **轻量版（默认）**：动手前用 3 行复述「目标 / 不做 / 验收」；只有阻断歧义才提问，最多 3 个并附推荐答案；交付前按验收标准逐条自检，末尾写清「做了什么 / 假设了什么 / 还有什么没解决」。
- **严格版（代码修改、删除、发布、付款、权限变更、生产数据）**：另加「影响范围 / 不可逆动作 / 回滚与验证」；高风险动作要等你明确回复“确认”再执行；代码类任务附实际运行的测试/检查结果。

长度预算包含这段尾段；截断时保留尾段，不会把护栏切掉。提示条「详情」会显示本次用的是轻量版还是严格版。

边界：它降低理解偏差和漏项概率，但不能保证零偏差；高风险动作仍需你人工确认。

## 用

1. 在输入框写草稿，点 ✨。优化完成后结果**直接写回输入框**，不弹面板、不用再点采纳。
2. 对结果不满意，**再点一次 ✨**：以原始草稿为底重新生成，换一种组织和措辞（不会越长越臃肿）。
3. **长按后上滑**：打开「单独提要求」小框，自己写要求（如「再短一点」「补上输出格式」「按周报口径」），按这条要求重新生成。
4. **长按后下滑**：还原优化前的草稿。你自己改动输入框后，下滑不再还原，避免覆盖新内容。
5. 右上角小条显示「6 字 → 245 字」和提醒条数；点「详情」看缺什么、自动检查、需要你确认的问题。

没有单独的还原按钮。桌面端可用键盘等效：Shift+点击 = 菜单，Alt+点击 = 还原。

三条防误触：不自动发送、不覆盖未确认的原稿、改动后下滑还原无效。

## 规则

- **分流**：闲聊、确认、纯情绪 → 不改写；已写得完整 → 只补约束与验收；超长（>2000 字）→ 只整理结构。
- **九槽位**：任务与动作、对象与范围、输入材料、输出契约、受众与场景、质量标准、约束与禁区、执行方式、资源与时限。缺几个补几个，不套全量模板。
- **三级歧义**：阻断级（目标互斥、对象无法定位）最多问 3 个带推荐答案的问题；可默认级（长度、语气）补默认并标注；无关细节不写。
- **六条铁律**：零新增事实、原样保护（代码 / 报错 / URL / 路径逐字保留）、最小改写、长度预算、语言语气一致、可回滚。
- **自动检查**：改写完成后核对「是否出现原文没有的数字、代码或 URL 是否丢失、是否超预算、中文是否被译成英文」，结果直接标在提示条里。

## 配置

Web 改 `~/.dsh/profiles/web/cordis.patch.yml`；Desktop 改 `~/.dsh/profiles/desktop/cordis.patch.yml`。两边配置项相同：

```yaml
- id: dsh-prompt-forge-plus
  config:
    provider: ""            # 空 = 跟随会话当前模型
    model: ""               # 空 = 跟随会话当前模型
    preferSessionModel: true  # true = 会话模型优先；false = 用上面的固定路由
    useConversationContext: true
    useProjectContext: true
    contextTurns: 6         # 最近多少条 user/assistant 进入上下文
    reasoningEffort: ""
    maxOutputChars: 800     # 优化稿字数硬上限
    growthRatio: 2.5        # 相对原稿的放大倍数
    maxTokens: 1400
    temperature: 0.3
    timeoutMs: 25000
    skipGreetings: true
    customRules: ""         # 追加到内置提示词，写团队口径 / 术语
```

Web 改完重启 `dsh web`；Desktop 改完**完全退出应用再重开**（含托盘/菜单栏驻留）。

## 接口

`POST /prompt-forge-plus/optimize`（仅本机回环，SSE）：

| 事件 | 内容 |
| --- | --- |
| `lint` | 确定性诊断：类型、缺失项、字数预算 |
| `delta` | 模型逐字输出 |
| `result` | `status / diagnosis / questions / prompt / changes / checks / provider / model / fallback / contextInfo / modelInfo` |
| `done` | 结束 |

请求体 `{ draft, sessionId, model, instruction?, previous? }`：`sessionId` 用于宿主读取实时会话与项目；`model` 是会话当前选择 `{provider, model, reasoningEffort?}`；`instruction` 为长按输入的额外要求（≤200 字），`previous` 为上一版改写稿（刷新时传，≤2000 字）；草稿上限 4000 字。

`contextInfo` 返回 `{turns, chars, project:{root,name,agents,entries}}`；`modelInfo` 返回 `{requested, used, aligned, source}`，用于提示条展示与排查。

## 边界

- 浏览器半区只用官方 `conversation.input.right` 槽位 + `useInput` / `inputActions.setDraft`：结果直接写回编辑框；提示条是右上角固定卡片，不依赖 dock 槽位，减少版本漂移。
- 只读当前实时 Session；归档会话或读不到 Session 时降级为空上下文，不报错。
- 项目上下文只覆盖工作目录一层；不递归读源码，避免隐私与 token 成本放大。
- 上下文会随请求发给会话当前模型所属的 provider，与用户在该会话正常发消息的信任边界一致。
- 没有设置页。模型路由与阈值走 profile 配置；这是有意的取舍。
- 优化稿是建议稿：模型仍可能写出你没给的信息，提示条里的「自动检查」会点名，但最终由你确认。

## 桌面端排查

装完 Desktop 不出现 ✨，按顺序查：

1. **确认装进了 desktop profile**：`dsh plugin --profile desktop list` 应能看到 `dsh-prompt-forge-plus`。如果只在 web profile 里，说明用错了 `--profile`，或用了 npm 全局的 dsh。
2. **确认完全退出**：Desktop 关闭窗口不等于退出，托盘/菜单栏还在跑旧进程。从托盘 Quit 后重开。
3. **看渲染层报错**：Desktop 菜单打开开发者工具，Console 里搜 `prompt-forge`。若是 403，附上请求的 Host 头和远端地址开 Issue；0.4.1 已加 socket 回环兜底，正常不应出现。
4. **看宿主日志**：`~/.dsh/logs/` 最新 startup 日志里搜 `dsh-prompt-forge-plus`，确认插件 activated，而不是 waiting for `webServer` / `sessions`。
5. **输入框区域**：✨ 在发送按钮左侧的工具行；提示条在右上角 72px。Windows 标题栏由布局层留出 40-DIP，正常不遮挡；若被遮挡，附截图。

官方桌面端当前只发 macOS / Windows 安装包，Linux 没有官方桌面构建；本仓库的桌面适配按这两个平台验证。

## 开发

```bash
node --test test/*.test.mjs      # 规则、上下文、路由
npm pack                          # 产出安装包
```

`lib/index.js` 是 Host 半区（路由 + 规则 + 上下文 + 模型调用），`lib/client.js` 是浏览器半区（ModuleLoader 工厂，只 require react / react-dom）。

## 项目结构

```text
lib/index.js        Host：HTTP 路由、lint、上下文、模型路由、SSE
lib/client.js       Browser：✨ 按钮、手势、直插、详情提示条
cordis.patch.yml    插件默认配置
locale/             市场标题与描述
scripts/            桌面 profile 安装脚本
test/               规则、上下文、模型路由、桌面回环单测
```

## 贡献

欢迎 Issue 和 PR。提交前先跑：

```bash
npm test
```

- Bug 请附 DSH 版本、操作系统、输入草稿、提示条详情截图。
- 交互改动请说明为什么现有手势不够用，避免再加一个独立按钮。
- 安全或隐私问题不要开公开 Issue，请走 GitHub 的私密安全报告入口。

## License

MIT © 2026 dsh-prompt-forge-plus contributors。完整条款见 [LICENSE](./LICENSE)。
