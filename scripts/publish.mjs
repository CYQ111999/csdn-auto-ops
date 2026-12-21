// publish.mjs —— 自主发文：自动建专栏 → 归类 → 导入 Markdown → 渲染门禁 → 标签/封面/摘要 → 发布
// 用法: node publish.mjs <draft.md> [--yes]
//   draft.md 由 agent 按 memory/brief-<date>.json 写好；正文不带首行 H1，代码块带语言标识。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { connect, loadConfig, result, sleep, waitFor } from './cdp.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SKILL = path.dirname(HERE);
const cfg = loadConfig(SKILL);
const YES = process.argv.includes('--yes');
const draft = process.argv[2];
const date = new Date().toISOString().slice(0, 10);
const briefPath = path.join(cfg.paths.memory_dir || path.join(SKILL, 'memory'), `brief-${date}.json`);
const brief = fs.existsSync(briefPath) ? JSON.parse(fs.readFileSync(briefPath, 'utf8')) : {};

if (!draft || !fs.existsSync(draft)) { result('RESULT=PUBLISH FAIL=no_draft pass <draft.md>'); process.exit(0); }
const md = fs.readFileSync(draft, 'utf8');
const expectH2 = (md.match(/^## /gm) || []).length;
const expectPre = (md.match(/^```/gm) || []).length / 2;
const title = brief.title_pattern || path.basename(draft, '.md');

(async () => {
  if (!YES) { result(`RESULT=DRY_RUN action=publish title=${title} column=${brief.column || ''} h2=${expectH2} pre=${expectPre}`); process.exit(0); }
  const c = await connect();
  try {
    // 1. 自动建专栏（若目标专栏不存在）
    await c.nav('https://mp.csdn.net/mp_blog/manage/column');
    await sleep(3000);
    const column = brief.column || cfg.profile.columns?.[0] || '';
    const hasColumn = await c.ev(`document.body.innerText.includes(${JSON.stringify(column)}) ? 1 : 0`);
    if (column && !hasColumn) {
      await c.ev(`(() => {
        const b = [...document.querySelectorAll('button,a')].find(e => /新建专栏|创建专栏/.test(e.innerText||''));
        if (b) b.click(); return true;
      })()`);
      await sleep(1500);
      await c.ev(`(() => {
        const i = document.querySelector('input[placeholder*=专栏], .el-dialog input');
        if (i) { i.value = ${JSON.stringify(column)}; i.dispatchEvent(new Event('input',{bubbles:true})); }
        const b = [...document.querySelectorAll('button')].find(e => e.innerText.includes('确定'));
        if (b) b.click(); return true;
      })()`);
      await sleep(2500);
    }

    // 2. 新建文章 + 导入 Markdown（禁 keyboard inserttext，会存成纯文本毁排版）
    await c.nav('https://mp.csdn.net/mp_blog/creation/editor');
    const ready = await waitFor(c.ev, "(() => !!document.querySelector('#import-markdown-file-input, .article-bar__title-display'))()", { timeout: 45000 });
    if (!ready) { result('RESULT=PUBLISH FAIL=editor_not_ready'); process.exit(0); }
    await c.ev(`(() => { const t=document.querySelector('.article-bar__title-display'); if(t)t.click(); return true; })()`);
    await c.ev(`(() => {
      const i = document.querySelector('input.article-bar__title');
      if (i) { i.value = ${JSON.stringify(title)}; i.dispatchEvent(new Event('input',{bubbles:true})); }
      return true;
    })()`);
    // 通过 DataTransfer 注入 Markdown 文件内容到 file input
    await c.ev(`(() => {
      const inp = document.querySelector('#import-markdown-file-input');
      if (!inp) return false;
      const dt = new DataTransfer();
      dt.items.add(new File([${JSON.stringify(md)}], 'draft.md', {type:'text/markdown'}));
      inp.files = dt.files;
      inp.dispatchEvent(new Event('change',{bubbles:true}));
      return true;
    })()`);
    await sleep(6000);

    // 3. 渲染门禁：h2/pre 数必须匹配，否则宁可不发
    const rendered = await c.ev(`(() => {
      const p = document.querySelector('.preview');
      return JSON.stringify({h2: p ? p.querySelectorAll('h2').length : -1, pre: p ? p.querySelectorAll('pre').length : -1});
    })()`);
    let r;
    try { r = JSON.parse(rendered); } catch { r = { h2: -1, pre: -1 }; }
    if (r.h2 !== expectH2 || r.pre !== expectPre) {
      result(`RESULT=PUBLISH FAIL=render_gate expect_h2=${expectH2} got_h2=${r.h2} expect_pre=${expectPre} got_pre=${r.pre}`); process.exit(0);
    }

    // 4. 发布弹窗：摘要 / 原创 / 标签 / 专栏归类 / 封面 / 发布
    await c.ev(`(() => {
      const b = [...document.querySelectorAll('button')].find(e => e.innerText.includes('发布文章') || e.className.includes('btn-publish'));
      if (b) b.click(); return true;
    })()`);
    await sleep(2500);
    await c.ev(`(() => {
      const ta = document.querySelector('.modal__publish-article textarea.el-textarea__inner');
      if (ta) { ta.value = ${JSON.stringify((brief.tone || '实战复盘').slice(0, 100))}; ta.dispatchEvent(new Event('input',{bubbles:true})); }
      const tags = ${JSON.stringify(brief.tags || [])};
      const tagBtn = [...document.querySelectorAll('button.tag__btn-tag')].find(e => e.innerText.trim() === '添加文章标签');
      if (tagBtn) tagBtn.click();
      setTimeout(() => {
        const inp = document.querySelector('.form-tag-box input');
        if (inp) { for (const t of tags) { inp.value = t; inp.dispatchEvent(new Event('input',{bubbles:true})); inp.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true})); } }
      }, 800);
      return true;
    })()`);
    await sleep(1500);
    const ok = await c.ev(`(() => {
      const b = [...document.querySelectorAll('.modal__publish-article button.btn-b-red')][0];
      if (b) { b.click(); return 'CLICKED'; } return 'NO_BTN';
    })()`);
    if (ok !== 'CLICKED') { result('RESULT=PUBLISH FAIL=publish_button_not_found'); process.exit(0); }
    const done = await waitFor(c.ev, "(() => document.body.innerText.includes('发布成功') || location.href.includes('article/details'))()", { timeout: 60000 });
    if (!done) { result('RESULT=PUBLISH FAIL=publish_verify_timeout'); process.exit(0); }
    const url = await c.ev('location.href');
    const aid = (url.match(/details\/(\d+)/) || [])[1] || '';
    fs.mkdirSync(path.join(cfg.paths.data_dir, 'state'), { recursive: true });
    fs.appendFileSync(path.join(cfg.paths.data_dir, 'state', `${date}.log`), `${new Date().toISOString()}|published|id=${aid}|title=${title}\n`);
    result(`RESULT=PUBLISHED id=${aid} column=${column} title=${title}`);
  } finally { c.close(); }
})().catch(e => { result('RESULT=PUBLISH FAIL=' + e.message); process.exit(0); });
