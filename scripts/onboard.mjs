// onboard.mjs —— 首轮对话配置写入。6 个问题由 Agent 按 references/onboarding.md 问完后调用。
// 用法: node onboard.mjs --profile '<json string>'
// 只写 config.local.json，不打开浏览器、不发任何网络请求。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { result } from './cdp.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SKILL = path.dirname(HERE);
const i = process.argv.indexOf('--profile');
if (i < 0) { result('RESULT=ONBOARD FAIL=missing_profile'); process.exit(0); }
let p;
try { p = JSON.parse(process.argv[i + 1]); } catch { result('RESULT=ONBOARD FAIL=bad_json'); process.exit(0); }

const required = ['username', 'niche', 'columns', 'data_dir', 'chrome_path', 'user_data_dir'];
const missing = required.filter(k => !p[k] || (Array.isArray(p[k]) && !p[k].length));
if (missing.length) { result('RESULT=ONBOARD FAIL=missing:' + missing.join(',')); process.exit(0); }

const cfg = {
  profile: {
    onboarded: true,
    username: String(p.username),
    nickname: p.nickname || p.username,
    niche: p.niche,
    columns: p.columns,
    tags: p.tags || [],
    publish_time: p.publish_time || '20:00',
    daily_quota: Number(p.daily_quota || 1),
    dm_daily_limit: Number(p.dm_daily_limit || 5),
    style: p.style || '技术实战 + 踩坑复盘，口语化，给可运行代码',
    voice: p.voice || '咱/你 对话感，禁止 AI 腔'
  },
  links: (p.links || []).filter(u => /^https:\/\/blog\.csdn\.net\//.test(u)),
  paths: {
    data_dir: p.data_dir,
    chrome_path: p.chrome_path,
    user_data_dir: p.user_data_dir
  },
  _note: '本文件为账号私有配置，已 gitignore，绝不提交到公开仓库。'
};
const out = path.join(SKILL, 'config.local.json');
fs.writeFileSync(out, JSON.stringify(cfg, null, 2));
result(`RESULT=ONBOARD ok=1 path=${out} links=${cfg.links.length}`);
