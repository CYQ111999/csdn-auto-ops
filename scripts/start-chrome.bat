@echo off
REM 启动常驻 Chrome（前台阻塞，CDP 9222）。首次运行后在弹出的窗口扫码登录 CSDN。
REM 路径从 config.local.json 读取；未配置则用下面的默认值，请自行修改。
setlocal
set CHROME=D:\chrome-win64\chrome.exe
set PROFILE=D:\csdn-auto-ops\browser-profile\csdn
if not exist "%CHROME%" (
  echo [ERROR] 找不到 Chrome: %CHROME%
  echo 请编辑本文件顶部的 CHROME / PROFILE 路径，或在 config.local.json 配置后由脚本读取。
  pause
  exit /b 1
)
echo [INFO] 启动 Chrome，CDP 端口 9222，profile=%PROFILE%
echo [INFO] 首次请在窗口里扫码登录 CSDN，登录后保持窗口打开。
"%CHROME%" --remote-debugging-port=9222 --remote-allow-origins=* --no-sandbox ^
  --no-first-run --no-default-browser-check --user-data-dir="%PROFILE%" ^
  --disable-blink-features=AutomationControlled --no-proxy-server ^
  "https://mp.csdn.net/mp_blog/manage/article"
