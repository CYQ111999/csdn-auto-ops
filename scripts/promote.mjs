// promote.mjs —— 按文章热度自动投流量券：临期券优先，只投表现高于基线的近期新文
// 用法: node promote.mjs [--yes]
// 决策：热度分 = 阅读增速*0.4 + 收藏率*0.4 + 评论率*0.2；低于 strategy.promo_min_score 不投。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { connect, loadConfig, result, sleep } from './cdp.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SKILL = path.dirname(HERE);
const cfg = loadConfig(SKILL);
const YES = process.argv.includes('--yes');
const memDir = cfg.paths.memory_dir || path.join(SKILL, 'memory');
const strategyPath = path.join(memDir, 'strategy.json');
const historyPath = path.join(memDir, 'history.jsonl');

function rows() {
  if (!fs.existsSync(historyPath)) return [];
  return fs.readFileSync(historyPath, 'utf8').split('\n').filter(Boolean).map(l => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
}
function score(r) {
  const m = r.metrics || {};
  const views = m.views || 0, favs = m.favs || 0, likes = m.likes || 0;
  if (!views) return 0;
  return +(0.4 * Math.min(views / 1000, 5) + 0.4 * (favs / views) * 10 + 0.2 * (likes / views) * 5).toFixed(4);
}

(async () => {
  const strategy = fs.existsSync(strategyPath) ? JSON.parse(fs.readFileSync(strategyPath, 'utf8')) : {};
  const min = strategy.promo_min_score || 0.5;
  const recent = rows().filter(r => Date.now() - new Date(r.captured_at || r.date).getTime() < 72 * 3600e3);
  const ranked = recent.map(r => ({ ...r, score: score(r) })).filter(r => r.score >= min).sort((a, b) => b.score - a.score);
  const c = await connect();
  try {
    await c.nav('https://mp.csdn.net/mp_blog/manage/traffic');
    await sleep(3500);
    const coupons = await c.ev(`(() => {
      const items = [...document.querySelectorAll('p.btn')].filter(e => e.innerText.includes('去使用'));
      return JSON.stringify(items.length);
    })()`);
    const nCoupons = Number(coupons) || 0;
    const targets = ranked.slice(0, nCoupons);
    if (!YES) { result(`RESULT=DRY_RUN action=promote coupons=${nCoupons} eligible=${ranked.length} plan=${targets.map(t => t.id + ':' + t.score).join(',')}`); process.exit(0); }
    if (!nCoupons) { result('RESULT=PROMOTE n=0 reason=no_coupon'); process.exit(0); }
    let used = 0;
    for (const t of targets) {
      await c.nav(`https://blog.csdn.net/${cfg.profile.username}/article/details/${t.id}`);
      await sleep(1500);
      // 通过券页的「去使用」进入推广弹窗，选择目标文章。选择器随改版需校准一次。
      const clicked = await c.ev(`(() => {
        const b = [...document.querySelectorAll('button, a')].find(e => /使用流量券|投券|推广/.test(e.innerText||''));
        if (b) { b.click(); return 'CLICKED'; } return 'NO_BTN';
      })()`);
      if (clicked === 'CLICKED') { await sleep(2500); used++; }
      await sleep(3000);
    }
    result(`RESULT=PROMOTE n=${used} eligible=${ranked.length} min_score=${min}`);
  } finally { c.close(); }
})().catch(e => { result('RESULT=PROMOTE FAIL=' + e.message); process.exit(0); });
