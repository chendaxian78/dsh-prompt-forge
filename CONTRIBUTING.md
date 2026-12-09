# Contributing

## 开发

```bash
git clone https://github.com/chendaxian78/dsh-prompt-forge-plus.git
cd dsh-prompt-forge-plus
npm test
```

测试不依赖真实模型：规则、上下文采集和路由选择都有单测。要跑端到端，需要本机 DSH 0.2.x + Node ≥ 24.9，并在 `~/.dsh/profiles/web` 安装本包。

## 改动约定

- 一个 PR 只做一件事；分支用 `feat/<简述>`、`fix/<简述>`、`docs/<简述>`。
- 提交信息用 Conventional Commits：`feat: ...` / `fix: ...` / `docs: ...`。
- 先跑 `npm test`，再提交；不要提交 `*.tgz`、`node_modules`、`.opensource`。
- 交互改动必须回答两个问题：现有手势为什么不够用？为什么不能靠再加一个按钮解决？
- 不新增虚构事实：项目路径、版本、性能数字必须有实际依据。

## 报告问题

请附：DSH 版本、操作系统、输入草稿、提示条详情截图、复现步骤。安全或隐私问题不要开公开 Issue，请走 GitHub 的私密安全报告入口。
