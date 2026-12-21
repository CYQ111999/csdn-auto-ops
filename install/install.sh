#!/bin/bash
# 一键安装 csdn-auto-ops skill（Git Bash / macOS / Linux）
set -e
SRC="$(cd "$(dirname "$0")/.." && pwd)"
DEST="${HOME}/.workbuddy/skills/csdn-auto-ops"
mkdir -p "$DEST"
cp -r "$SRC"/. "$DEST"/
rm -f "$DEST/config.local.json"   # 不覆盖目标账号已有配置
echo "[OK] Skill installed: $DEST"
echo "[NEXT] 在 WorkBuddy 中说：用 csdn-auto-ops 帮我打理 CSDN 账号"
echo "[NEXT] 先启动常驻 Chrome 并扫码登录 CSDN"
