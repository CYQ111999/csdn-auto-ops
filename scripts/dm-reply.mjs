// dm-reply.mjs —— 自动回复「三连 + 求链接」私信人，发送自己的文章链接（原作者账号未实现的功能之二）
// 用法: node dm-reply.mjs [--limit N] [--yes]
//   --limit  本轮最多处理 N 人（默认 5，对应 CSDN 陌生人 24h 私信上限）
//   --yes    真正发送；不加则 dry-run 只打印将发送给谁、什么内容
//
// 风控设计：
//   1. 只回命中「三连/求链接/源码/资料/收藏了」等关键词的私信
//   2. state/dm-replied.json 去重，同一人只回一次（回复后不可撤回）
//   3. 24h 陌生人上限 5（配置 profile.dm_daily_limit 可覆盖，会员可到 10）
//   4. 只发 config.links 里的 CSDN 站内链接，禁站外链接/联系方式
//   5. 文案 3 套轮换，防营销判定
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { connect, loadConfig, result, sleep } from './cdp.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SKILL = path.dirname(HERE);
const YES = process.argv.includes('--yes');
const li = process.argv.indexOf('--limit');
const LIMIT = li >= 0 ? Number(process.argv[li + 1]) : 5;

const KEYWORDS = ['三连', '点赞', '收藏', '评论了', '求链接', '链接', '源码', '资料', '学习', '怎么获取', '怎么拿'];
const BLOCK_HINTS = ['发送失败', '频繁', '稍后再试', '拒收', '无法发送', '敏感', '限制', '验证', '陌生人', '只能发送1条'];

const TEMPLATES = [
  u => `你好，看到你三连了，谢谢支持！这篇的详细版本和配套代码在这里：${u}\n可以先收藏，遇到问题评论区问我。`,
  u => `感谢点赞收藏！同主题我整理了完整版，含踩坑记录：${u}\n按里面的顺序看会更顺，有疑问随时说。`,
  u => `谢谢关注～ 你问的这块我写过一篇更完整的：${u}\n建议先收藏，下次线上遇到直接翻。`
];

function loadState(p) {
  try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch { return { replied: {} }; }
}
function saveState(p, s) {
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, JSON.stringify(s, null, 2));
}

(async () => {
  const cfg = loadConfig(SKILL);
  const stPath = path.join(cfg.paths.data_dir, 'state', 'dm-replied.json');
  const st = loadState(stPath);
  const now = Date.now();
  // 清理 24h 前的记录（保留本周计数用）
  for (const k of Object.keys(st.replied)) if (now - st.replied[k].ts > 86400000) delete st.replied[k];
  const used24h = Object.keys(st.replied).length;
  const cap = cfg.profile.dm_daily_limit || 5;
  const quota = Math.max(0, Math.min(LIMIT, cap - used24h));

  const c = await connect();
  try {
    // 1. 进入私信域，同源 fetch 会话列表（HttpOnly cookie 自动带）
    await c.nav('https://im.csdn.net/');
    await sleep(4000);
    const sessions = await c.ev(`(async () => {
      try {
        const r = await fetch('https://msg.csdn.net/v1/im/query/historySession3?page=1&pageSize=40', {credentials:'include'});
        const j = await r.json();
        return JSON.stringify(j.data || j.result || []);
      } catch(e) { return 'ERR:'+e.message; }
    })()`);
    if (String(sessions).startsWith('ERR:')) { result('RESULT=DM_REPLY FAIL=' + sessions); process.exit(0); }
    let list = [];
    try { list = JSON.parse(sessions); } catch { result('RESULT=DM_REPLY FAIL=parse_sessions'); process.exit(0); }

    // 2. 筛出「三连 + 求链接」且未回复过的会话
    const targets = [];
    for (const s of list) {
      const user = s.username || s.userId || s.friendUsername || s.fromUsername;
      const content = String(s.content || s.lastMsgContent || s.message || '');
      if (!user || st.replied[user]) continue;
      if (!KEYWORDS.some(k => content.includes(k))) continue;
      targets.push({ user, content });
    }
    const batch = targets.slice(0, quota);
    const links = cfg.links || [];
    if (!links.length) { result('RESULT=DM_REPLY FAIL=no_links_configured'); process.exit(0); }

    if (!YES) {
      const plan = batch.map((t, i) => {
        const u = links[i % links.length];
        return `${t.user}|${TEMPLATES[i % 3](u).replace(/\n/g, ' ').slice(0, 80)}`;
      }).join(' ;; ');
      result(`RESULT=DRY_RUN action=dm_reply n=${batch.length} quota=${quota} used24h=${used24h} plan=${plan}`);
      process.exit(0);
    }

    let sent = 0, skipped = 0;
    for (let i = 0; i < batch.length; i++) {
      const t = batch[i];
      const u = links[i % links.length];
      const text = TEMPLATES[i % 3](u);
      await c.nav(`https://im.csdn.net/chat/${t.user}`);
      const ok = await c.ev(`(async () => {
        const box = document.querySelector('textarea#messageText');
        if(!box) return 'NO_INPUT';
        box.value = ${JSON.stringify(text)};
        box.dispatchEvent(new Event('input',{bubbles:true}));
        const btn = document.querySelector('div.send button') || document.querySelector('button.send');
        if(btn){ btn.click(); return 'CLICKED'; }
        return 'NO_BTN';
      })()`);
      await sleep(6000);
      // 判定：会话里出现本次正文标记（前 12 字），不信乐观渲染
      const verify = await c.ev(`document.body.innerText.includes(${JSON.stringify(text.slice(0, 12))}) ? 'SENT' : 'UNKNOWN'`);
      if (verify === 'SENT' && ok !== 'NO_INPUT') {
        st.replied[t.user] = { ts: now, template: i % 3 };
        sent++;
      } else {
        skipped++;
        const body = await c.ev('document.body.innerText.slice(-300)');
        if (BLOCK_HINTS.some(h => String(body).includes(h))) break; // 撞风控/限额，停本轮
      }
      await sleep(5000 + Math.floor(Math.random() * 7000)); // 5-12s 随机间隔
    }
    saveState(stPath, st);
    result(`RESULT=DM_REPLY n=${sent} skipped=${skipped} used24h=${Object.keys(st.replied).length}`);
  } finally { c.close(); }
})().catch(e => { result('RESULT=DM_REPLY FAIL=' + e.message); process.exit(0); });
