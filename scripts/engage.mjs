// engage.mjs —— 自动互动：自己点赞收藏 + 三连私信回链（合并原两个脚本，供自主循环调用）
// 用法: node engage.mjs [--yes] [--limit N]
// 合规：只操作自己文章；私信只回站内链接；24h 陌生人上限；命中风控立刻停。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { connect, loadConfig, result, sleep, waitFor } from './cdp.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SKILL = path.dirname(HERE);
const cfg = loadConfig(SKILL);
const YES = process.argv.includes('--yes');
const li = process.argv.indexOf('--limit');
const LIMIT = li >= 0 ? Number(process.argv[li + 1]) : (cfg.profile.dm_daily_limit || 5);
const KEYWORDS = ['三连', '点赞', '收藏', '评论了', '求链接', '链接', '源码', '资料'];
const BLOCK_HINTS = ['发送失败', '频繁', '稍后再试', '拒收', '无法发送', '敏感', '限制', '验证', '陌生人'];
const TEMPLATES = [
  u => `你好，看到你三连了，谢谢支持！这篇的详细版本和配套代码在这里：${u}\n先收藏，遇到问题评论区问我。`,
  u => `感谢点赞收藏！同主题我整理了完整版，含踩坑记录：${u}\n按里面顺序看会更顺，有疑问随时说。`,
  u => `谢谢关注～ 你问的这块我写过一篇更完整的：${u}\n建议先收藏，下次线上遇到直接翻。`
];
const statePath = path.join(cfg.paths.data_dir, 'state', 'dm-replied.json');
function loadState() { try { return JSON.parse(fs.readFileSync(statePath, 'utf8')); } catch { return { replied: {} }; } }
function saveState(s) { fs.mkdirSync(path.dirname(statePath), { recursive: true }); fs.writeFileSync(statePath, JSON.stringify(s, null, 2)); }
function todayIds() {
  const f = path.join(cfg.paths.data_dir, 'state', `${new Date().toISOString().slice(0, 10)}.log`);
  if (!fs.existsSync(f)) return [];
  return fs.readFileSync(f, 'utf8').split('\n').filter(l => l.includes('|published|')).map(l => l.match(/id=(\d+)/)?.[1]).filter(Boolean);
}

(async () => {
  const ids = todayIds();
  const st = loadState();
  const now = Date.now();
  for (const k of Object.keys(st.replied)) if (now - st.replied[k].ts > 86400000) delete st.replied[k];
  const cap = Math.max(0, Math.min(LIMIT, (cfg.profile.dm_daily_limit || 5) - Object.keys(st.replied).length));
  const links = cfg.links || [];
  if (!YES) { result(`RESULT=DRY_RUN action=engage like_ids=${ids.length} dm_quota=${cap}`); process.exit(0); }
  const c = await connect();
  let liked = 0, faved = 0, dm = 0;
  try {
    for (const id of ids) {
      await c.nav(`https://blog.csdn.net/${cfg.profile.username}/article/details/${id}`);
      const ready = await waitFor(c.ev, "(() => !!(document.querySelector('#is-like-img-new')||document.querySelector('#is-like-imgactive-new')))()", { timeout: 45000 });
      if (!ready) continue;
      const r = await c.ev(`(() => {
        const la=document.querySelector('#is-like-imgactive-new'), fa=document.querySelector('#is-collection-imgactive');
        if(!(la&&la.offsetParent!==null)){const b=document.querySelector('#is-like-img-new'); if(b)b.click();}
        if(!(fa&&fa.offsetParent!==null)){const b=document.querySelector('#blog_detail_zk_collection'); if(b)b.click();}
        return 'OK';
      })()`);
      if (r === 'OK') { liked++; faved++; }
      await sleep(3500);
    }
    if (cap > 0 && links.length) {
      await c.nav('https://im.csdn.net/');
      await sleep(3500);
      const raw = await c.ev(`(async () => { try { const r=await fetch('https://msg.csdn.net/v1/im/query/historySession3?page=1&pageSize=40',{credentials:'include'}); const j=await r.json(); return JSON.stringify(j.data||j.result||[]); } catch(e){ return 'ERR:'+e.message; } })()`);
      let list = [];
      try { list = JSON.parse(raw); } catch { list = []; }
      const targets = list.filter(s => {
        const user = s.username || s.userId || s.friendUsername || s.fromUsername;
        const text = String(s.content || s.lastMsgContent || s.message || '');
        return user && !st.replied[user] && KEYWORDS.some(k => text.includes(k));
      }).slice(0, cap);
      for (let i = 0; i < targets.length; i++) {
        const t = targets[i];
        const user = t.username || t.userId || t.friendUsername || t.fromUsername;
        const text = TEMPLATES[i % 3](links[i % links.length]);
        await c.nav(`https://im.csdn.net/chat/${user}`);
        await c.ev(`(() => { const b=document.querySelector('textarea#messageText'); if(!b)return false; b.value=${JSON.stringify(text)}; b.dispatchEvent(new Event('input',{bubbles:true})); const btn=document.querySelector('div.send button')||document.querySelector('button.send'); if(btn)btn.click(); return true; })()`);
        await sleep(5000);
        const sent = await c.ev(`document.body.innerText.includes(${JSON.stringify(text.slice(0, 12))}) ? 'SENT' : 'UNKNOWN'`);
        if (sent === 'SENT') { st.replied[user] = { ts: now }; dm++; }
        else { const body = await c.ev('document.body.innerText.slice(-300)'); if (BLOCK_HINTS.some(h => String(body).includes(h))) break; }
        await sleep(5000 + Math.floor(Math.random() * 7000));
      }
      saveState(st);
    }
    result(`RESULT=ENGAGE articles=${ids.length} liked=${liked} dm=${dm}`);
  } finally { c.close(); }
})().catch(e => { result('RESULT=ENGAGE FAIL=' + e.message); process.exit(0); });
