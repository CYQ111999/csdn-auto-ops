#!/bin/bash
# 启动常驻 Chrome（前台阻塞，CDP 9222）。路径从 config.local.json 读取。
set -e
SKILL="$(cd "$(dirname "$0")/.." && pwd)"
CFG="$SKILL/config.local.json"
if [ ! -f "$CFG" ]; then echo "[ERROR] 先运行 onboard.mjs 生成 config.local.json"; exit 1; fi
CHROME=$(node -e "console.log(JSON.parse(require('fs').readFileSync('$CFG','utf8')).paths.chrome_path)")
PROFILE=$(node -e "console.log(JSON.parse(require('fs').readFileSync('$CFG','utf8')).paths.user_data_dir)")
echo "[INFO] 启动 Chrome CDP 9222，首次请扫码登录 CSDN"
"$CHROME" --remote-debugging-port=9222 --remote-allow-origins=* --no-sandbox \
  --no-first-run --no-default-browser-check --user-data-dir="$PROFILE" \
  --disable-blink-features=AutomationControlled --no-proxy-server \
  "https://mp.csdn.net/mp_blog/manage/article"
