// metrics.mjs —— 抓取自己文章的真实热度数据，追加到 memory/history.jsonl
// 用法: node metrics.mjs [articleId ...]   不传则读 state 中今日已发布文章
// 数据源：文章页 JSON-LD（阅读/点赞/收藏）+ 列表页，不用猜测。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { connect, loadConfig, result, sleep } from './cdp.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SKILL = path.dirname(HERE);
const cfg = loadConfig(SKILL);
const memDir = cfg.paths.memory_dir || path.join(SKILL, 'memory');
const historyPath = path.join(memDir, 'history.jsonl');
const stateDir = path.join(cfg.paths.data_dir, 'state');
let ids = process.argv.slice(2).filter(a => /^\d+$/.test(a));
if (!ids.length) {
  const f = path.join(stateDir, `${new Date().toISOString().slice(0, 10)}.log`);
  if (fs.existsSync(f)) ids = fs.readFileSync(f, 'utf8').split('\n').filter(l => l.includes('|published|')).map(l => l.match(/id=(\d+)/)?.[1]).filter(Boolean);
}

(async () => {
  if (!ids.length) { result('RESULT=METRICS FAIL=no_article_ids'); process.exit(0); }
  const c = await connect();
  let n = 0;
  try {
    for (const id of ids) {
      await c.nav(`https://blog.csdn.net/${cfg.profile.username}/article/details/${id}`);
      await sleep(2500);
      const raw = await c.ev(`(async () => {
        try {
          const r = await fetch(location.href, {credentials:'include'});
          const h = await r.text();
          const m = h.match(/文章浏览阅读([\\d,.]+)(?:万)?次[，,]?点赞([\\d,.]+)?[，,]?收藏([\\d,.]+)?/);
          const views = m ? m[1] : (h.match(/"viewCount"\\s*:\\s*(\\d+)/)?.[1] || null);
          const likes = m ? m[2] : (h.match(/"likeCount"\\s*:\\s*(\\d+)/)?.[1] || null);
          const favs = m ? m[3] : (h.match(/"collectCount"\\s*:\\s*(\\d+)/)?.[1] || null);
          return JSON.stringify({views: views?Number(String(views).replace(/,/g,'')):0, likes: likes?Number(String(likes).replace(/,/g,'')):0, favs: favs?Number(String(favs).replace(/,/g,'')):0});
        } catch(e) { return 'ERR:'+e.message; }
      })()`);
      let metrics;
      try { metrics = JSON.parse(raw); } catch { metrics = { views: 0, likes: 0, favs: 0, error: String(raw).slice(0, 60) }; }
      const briefPath = path.join(memDir, `brief-${new Date().toISOString().slice(0,10)}.json`);
      let brief = {};
      if (fs.existsSync(briefPath)) brief = JSON.parse(fs.readFileSync(briefPath, 'utf8'));
      fs.mkdirSync(memDir, { recursive: true });
      fs.appendFileSync(historyPath, JSON.stringify({
        id, date: new Date().toISOString().slice(0, 10), topic: brief.topic || '', title_pattern: brief.title_pattern || '',
        tags: brief.tags || [], hour: new Date().getHours(), metrics, captured_at: new Date().toISOString()
      }) + '\n');
      n++;
      await sleep(1500);
    }
    result(`RESULT=METRICS n=${n} path=${historyPath}`);
  } finally { c.close(); }
})().catch(e => { result('RESULT=METRICS FAIL=' + e.message); process.exit(0); });
