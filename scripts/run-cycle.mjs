// run-cycle.mjs —— 自主经营循环总入口（用户配置一次后，agent 每天自动跑）
// 用法: node run-cycle.mjs prepare | execute | status
//   prepare: 自动登录 → brain 生成今日 brief → 输出待写草稿路径（此步由 agent 写文）
//   execute: publish → engage → metrics → learn → promote → 写日报
// 设计：agent 用 WorkBuddy automation 每天定时调本脚本；人不再参与任何步骤。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { loadConfig, result } from './cdp.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SKILL = path.dirname(HERE);
const cfg = loadConfig(SKILL);
const phase = process.argv[2] || 'status';
const date = new Date().toISOString().slice(0, 10);
const memDir = cfg.paths.memory_dir || path.join(SKILL, 'memory');
const draftsDir = cfg.paths.drafts_dir || path.join(cfg.paths.data_dir, 'drafts');
const briefPath = path.join(memDir, `brief-${date}.json`);
const draftPath = path.join(draftsDir, `${date}.md`);

function run(script, args = []) {
  const r = spawnSync(process.execPath, [path.join(HERE, script), ...args], { encoding: 'utf8', cwd: SKILL });
  const lines = (r.stdout || '').trim().split('\n').filter(Boolean);
  return lines.at(-1) || `RESULT=${script} FAIL=no_output`;
}

if (phase === 'prepare') {
  const auth = run('auth.mjs', ['--yes']);
  if (!auth.includes('ok=1')) { result('RESULT=CYCLE FAIL=auth ' + auth); process.exit(0); }
  const brain = run('brain.mjs', [date]);
  fs.mkdirSync(draftsDir, { recursive: true });
  result(`${brain} draft=${draftPath} auth=${auth}`);
} else if (phase === 'execute') {
  if (!fs.existsSync(draftPath)) { result('RESULT=CYCLE FAIL=no_draft ' + draftPath); process.exit(0); }
  const steps = [
    ['publish.mjs', [draftPath, '--yes']],
    ['engage.mjs', ['--yes']],
    ['metrics.mjs', []],
    ['learn.mjs', []],
    ['promote.mjs', ['--yes']]
  ];
  const out = [];
  for (const [s, a] of steps) {
    const line = run(s, a);
    out.push(`${s}=${line.replace(/^RESULT=/, '')}`);
    if (/FAIL=/.test(line) && !/promote.mjs=/.test(`${s}=${line}`)) { /* 单步失败不中断后续，写进日报 */ }
  }
  const report = path.join(cfg.paths.data_dir, 'state', `${date}.report`);
  fs.mkdirSync(path.dirname(report), { recursive: true });
  fs.writeFileSync(report, out.join('\n') + '\n');
  result(`RESULT=CYCLE ok=1 steps=${out.length} report=${report}`);
} else {
  result(`RESULT=CYCLE status brief=${fs.existsSync(briefPath) ? 1 : 0} draft=${fs.existsSync(draftPath) ? 1 : 0} date=${date}`);
}
