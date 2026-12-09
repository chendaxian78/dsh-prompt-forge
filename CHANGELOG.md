# Changelog

## 0.6.0

- 改名：包名、运行时插件名、slot id、样式 id、接口路径统一从 `dsh-prompt-forge` 改为 `dsh-prompt-forge-plus`，避免与 npm 上他人占用的同名包混淆。
- 接口改为 `/prompt-forge-plus/optimize`；旧版与新版的运行时标识完全分开。
- README 增加旧版卸载 / 新版安装的迁移说明；GitHub 仓库更名为 `chendaxian78/dsh-prompt-forge-plus`。

## 0.5.0

- 优化稿末尾由宿主统一追加 `## 执行约定`：轻量版用于普通任务，严格版用于代码修改、删除、发布、付款、权限变更、生产数据。
- 严格版增加影响范围 / 不可逆动作 / 回滚与验证，高风险动作需明确确认；代码类任务要求附实际测试结果。
- 长度预算预留尾段，截断时保留执行约定；提示条详情显示本次档位。
- 新增 `test/guard.test.mjs`，覆盖分级、幂等、严格确认与截断保尾段。

## 0.4.2

- 修正桌面端安装入口：明确用 Desktop 菜单 **Manage dsh Command…** 安装 CLI；Plugins 页支持本地**目录**（不支持 tgz），tgz 走 `dsh plugin --profile desktop add`。
- 文档与包内 README 同步到 0.4.2；代码与 0.4.1 相同。

## 0.4.1

- 适配 DSH Desktop：安装说明分 Web / Desktop，桌面端使用 `--profile desktop`，新增 `scripts/install-desktop.sh`。
- Host 回环校验增加 socket 兜底：兼容 Electron 将 `dsh-app://app` 请求转发到 Host 时改写 Host 头，同时仍拒绝公网来源。
- 桌面端接口保持相对路径，不依赖 Web 的 3080 端口；Desktop Host 随机端口下可直接工作。
- 新增桌面回环单测。真实 Windows / macOS Electron 客户端仍待实机验收。

## 0.4.0

- 接入会话上下文：宿主读取实时 Session 的最近消息，解析“这个 / 继续 / 上面”等指代。
- 接入项目上下文：读取工作目录、包名、顶层文件、AGENTS.md / README 摘录。
- 接入会话当前模型：从 `ctx.modelDirectories` 读取 provider / model / reasoningEffort，校验可用后同款调用；不可用才回退并标注。
- 优化稿新增首段“我的理解”，写清意图、用途、已确认事实与假设。
- 短稿字数下限从 320 提到 460；提示条详情展示上下文与模型对齐状态。

## 0.3.0

- 取消独立还原按钮：长按上滑打开“单独提要求”，长按下滑还原。
- 保留 Shift+点击 / Alt+点击的桌面端等效操作。

## 0.2.0

- 从“面板确认”改为点击直接写回输入框；再点换一版。
- 删除采纳与撤销面板，提示条改为右上角固定卡片。

## 0.1.0

- 首个可用版本：输入框右侧 ✨、九槽位补全、规则 lint、模型改写、自动检查。
