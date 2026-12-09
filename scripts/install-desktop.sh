#!/usr/bin/env bash
# Install dsh-prompt-forge-plus into the DSH Desktop profile.
# Usage: ./scripts/install-desktop.sh [path-to-tgz]
set -euo pipefail

DSH_HOME="${DSH_HOME:-$HOME/.dsh}"
PROFILE="$DSH_HOME/profiles/desktop"

if [ ! -d "$PROFILE" ]; then
  echo "未找到 $PROFILE。请先启动一次 DSH Desktop，让它初始化 desktop profile，然后完全退出应用再运行本脚本。" >&2
  exit 1
fi

if ! command -v dsh >/dev/null 2>&1; then
  echo "未找到 dsh 命令。请使用 DSH Desktop 菜单里的 Manage dsh Command 安装 CLI；npm 全局安装的 dsh 不能修改 desktop profile。" >&2
  exit 1
fi

TGZ="${1:-}"
if [ -z "$TGZ" ]; then
  TGZ="$(cd "$(dirname "$0")/.." && pwd)/dsh-prompt-forge-plus-$(node -p "require('./package.json').version").tgz"
fi
if [ ! -f "$TGZ" ]; then
  echo "安装包不存在：$TGZ。先在插件目录执行 npm pack。" >&2
  exit 1
fi

echo "目标 profile: $PROFILE"
echo "安装包: $TGZ"
dsh plugin --profile desktop add "$TGZ"
echo "安装完成。完全退出并重新打开 DSH Desktop，输入框右侧应出现 ✨。"
