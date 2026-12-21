# 一键安装 csdn-auto-ops skill 到 WorkBuddy 用户级 skills 目录
$ErrorActionPreference = "Stop"
$src = Split-Path -Parent $PSScriptRoot
$dest = Join-Path $env:USERPROFILE ".workbuddy\skills\csdn-auto-ops"
New-Item -ItemType Directory -Force -Path $dest | Out-Null
Copy-Item -Path (Join-Path $src "*") -Destination $dest -Recurse -Force
# 排除安装脚本自身与 git 元数据（可选）
Write-Host "[OK] Skill installed: $dest"
Write-Host "[NEXT] 在 WorkBuddy 中说：用 csdn-auto-ops 帮我打理 CSDN 账号"
Write-Host "[NEXT] 先双击 scripts/start-chrome.bat 并扫码登录 CSDN"
