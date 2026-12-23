// start-chrome.mjs —— 跨平台启动常驻 Chrome（CDP 9222），路径读取 config.local.json
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SKILL = path.dirname(HERE);
const cfgPath = path.join(SKILL, 'config.local.json');

let paths = { chrome_path: '', user_data_dir: '' };
if (fs.existsSync(cfgPath)) {
  try { paths = JSON.parse(fs.readFileSync(cfgPath, 'utf8')).paths || paths; } catch {}
}
const chrome = paths.chrome_path || process.env.CHROME_PATH || '';
const profile = paths.user_data_dir || process.env.CSDN_PROFILE_DIR || path.join(SKILL, 'browser-profile');

if (!chrome || !fs.existsSync(chrome)) {
  console.error('[ERROR] 未找到 Chrome：请在 config.local.json 的 paths.chrome_path 或环境变量 CHROME_PATH 填写可执行文件路径');
  process.exit(1);
}

const args = [
  '--remote-debugging-port=9222',
  '--remote-allow-origins=*',
  '--no-sandbox',
  '--no-first-run',
  '--no-default-browser-check',
  `--user-data-dir=${profile}`,
  '--disable-blink-features=AutomationControlled',
  '--no-proxy-server',
  'https://mp.csdn.net/mp_blog/manage/article',
];

console.log(`[INFO] 启动 Chrome，CDP 端口 9222，profile=${profile}`);
console.log('[INFO] 首次请在窗口里扫码登录 CSDN，登录后保持窗口打开。');
const child = spawn(chrome, args, { stdio: 'inherit' });
child.on('exit', (code) => process.exit(code ?? 0));
