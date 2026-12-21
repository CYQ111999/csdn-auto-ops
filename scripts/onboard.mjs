// onboard.mjs —— 一次性配置：账号 + 创作方向 + 专栏映射 + 凭据 + 本机路径
// 用法: node onboard.mjs --profile '<json>'
// 写 config.local.json（gitignore）+ strategy.json 种子 + vault（加密）。之后再也不用问用户。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { writeCredentials } from './vault.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SKILL = path.dirname(HERE);
let raw = '';
const i = process.argv.indexOf('--profile');
if (i >= 0) raw = process.argv[i + 1];
if (!raw) { console.log('RESULT=ONBOARD FAIL=missing_profile'); process.exit(0); }
let p;
try { p = JSON.parse(raw); } catch { console.log('RESULT=ONBOARD FAIL=bad_json'); process.exit(0); }
if (!p.username || !p.niche) { console.log('RESULT=ONBOARD FAIL=username_and_niche_required'); process.exit(0); }

const cfg = {
  _warning: '私有配置，绝不提交。账号密码不存这里，存 private/vault.bin（加密）。',
  profile: {
    onboarded: true,
    username: p.username, nickname: p.nickname || p.username,
    niche: p.niche, audience: p.audience || '',
    columns: p.columns || [], topic_columns: p.topic_columns || {},
    tags: p.tags || [], style: p.style || '', voice: p.voice || '',
    publish_hour: p.publish_hour ?? 20, daily_quota: p.daily_quota ?? 1,
    dm_daily_limit: p.dm_daily_limit ?? 5
  },
  links: (p.links || []).filter(u => /^https:\/\/blog\.csdn\.net\//.test(u)),
  paths: {
    data_dir: p.data_dir || path.join(SKILL, 'data'),
    memory_dir: p.memory_dir || path.join(SKILL, 'memory'),
    drafts_dir: p.drafts_dir || path.join(SKILL, 'data', 'drafts'),
    chrome_path: p.chrome_path || '',
    user_data_dir: p.user_data_dir || ''
  }
};
fs.writeFileSync(path.join(SKILL, 'config.local.json'), JSON.stringify(cfg, null, 2));
const mem = cfg.paths.memory_dir;
fs.mkdirSync(mem, { recursive: true });
const strategyPath = path.join(mem, 'strategy.json');
if (!fs.existsSync(strategyPath)) {
  const topics = (Object.keys(cfg.profile.topic_columns || {}).length ? Object.keys(cfg.profile.topic_columns) : [p.niche]).map(name => ({ name, weight: 1, samples: 0 }));
  fs.writeFileSync(strategyPath, JSON.stringify({
    updated_at: new Date().toISOString(), samples: 0, baseline_fav_rate: 0.01,
    topics, title_patterns: [{ name: '实战复盘：从踩坑到落地', weight: 1, samples: 0 }],
    tags: (p.tags || []).map(name => ({ name, weight: 1, samples: 0 })),
    best_hour: cfg.profile.publish_hour, promo_min_score: 0.5
  }, null, 2));
}
if (p.password) writeCredentials({ username: p.username, password: p.password, updated_at: new Date().toISOString() });
console.log(`RESULT=ONBOARD ok=1 links=${cfg.links.length} credentials=${p.password ? 1 : 0} next=run-cycle.mjs prepare`);
