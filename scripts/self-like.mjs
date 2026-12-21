// self-like.mjs —— 给自己的文章点赞 + 收藏（原作者账号未实现的功能之一）
// 用法: node self-like.mjs <articleId|latest> [--yes]
//   latest = 从 config 的 data_dir/state 里读今天最新发布的文章 id
// 不加 --yes → dry-run，只打印将要操作的 URL，不点击。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { connect, waitFor, loadConfig, result, sleep } from './cdp.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SKILL = path.dirname(HERE);
const arg = process.argv[2] || 'latest';
const YES = process.argv.includes('--yes');

function latestId(cfg) {
  const st = path.join(cfg.paths.data_dir, 'state');
  if (!fs.existsSync(st)) return null;
  const today = new Date().toISOString().slice(0, 10);
  const f = path.join(st, `${today}.log`);
  if (!fs.existsSync(f)) return null;
  const lines = fs.readFileSync(f, 'utf8').split('\n').filter(l => l.includes('|published|'));
  const m = lines.at(-1)?.match(/id=(\d+)/);
  return m ? m[1] : null;
}

(async () => {
  const cfg = loadConfig(SKILL);
  const aid = arg === 'latest' ? latestId(cfg) : arg;
  if (!aid) { result('RESULT=SELF_LIKE FAIL=no_article_id'); process.exit(0); }
  const url = `https://blog.csdn.net/${cfg.profile.username}/article/details/${aid}`;
  if (!YES) { result(`RESULT=DRY_RUN action=self_like url=${url} (add --yes to execute)`); process.exit(0); }

  const c = await connect();
  try {
    await c.nav(url);
    const ready = await waitFor(c.ev,
      "(() => !!(document.querySelector('#is-like-img-new')||document.querySelector('#is-like-imgactive-new')))()",
      { timeout: 60000 });
    if (!ready) { result('RESULT=SELF_LIKE FAIL=article_page_blocked'); process.exit(0); }

    const like = await c.ev(`(() => {
      const a=document.querySelector('#is-like-imgactive-new');
      if(a && a.offsetParent!==null) return 'ALREADY';
      const b=document.querySelector('#is-like-img-new');
      if(!b) return 'NO_BTN';
      b.click(); return 'CLICKED';
    })()`);
    await sleep(5000);
    const likeOn = await c.ev("(() => {const a=document.querySelector('#is-like-imgactive-new');return (a&&a.offsetParent!==null)?'ON':'OFF';})()");

    // 自收藏可能被平台禁止：只试一次，无效即记录，不重试
    const fav = await c.ev(`(() => {
      const a=document.querySelector('#is-collection-imgactive');
      if(a && a.offsetParent!==null) return 'ALREADY';
      const b=document.querySelector('#blog_detail_zk_collection');
      if(!b) return 'NO_BTN';
      b.click(); return 'CLICKED';
    })()`);
    await sleep(4000);
    const favOn = await c.ev("(() => {const a=document.querySelector('#is-collection-imgactive');return (a&&a.offsetParent!==null)?'ON':'OFF';})()");

    result(`RESULT=SELF_LIKE aid=${aid} like=${likeOn} fav=${favOn} like_click=${like} fav_click=${fav}`);
  } finally { c.close(); }
})().catch(e => { result('RESULT=SELF_LIKE FAIL=' + e.message); process.exit(0); });
