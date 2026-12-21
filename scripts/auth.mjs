// auth.mjs —— 自动登录与会话保活：用户给一次账号密码，之后 agent 自己维持登录
// 用法: node auth.mjs [--yes]
// 流程：检测登录态 → 未登录从 vault 解密账号密码 → 自动填表 → 校验 → 更新 session.json
// 密码只从加密 vault 读取，绝不进 stdout / RESULT / 日志。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { connect, loadConfig, result, sleep, waitFor } from './cdp.mjs';
import { readCredentials } from './vault.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SKILL = path.dirname(HERE);
const cfg = loadConfig(SKILL);
const YES = process.argv.includes('--yes');
const sessionFile = path.join(cfg.paths.data_dir, 'state', 'session.json');

const LOGGED_IN = `(() => {
  const u = ${JSON.stringify(cfg.profile.username)};
  return document.body && document.body.innerText.includes(u) ? true : false;
})()`;

(async () => {
  const c = await connect();
  try {
    await c.nav('https://mp.csdn.net/mp_blog/manage/article');
    await sleep(3500);
    if (await c.ev(LOGGED_IN)) {
      fs.mkdirSync(path.dirname(sessionFile), { recursive: true });
      fs.writeFileSync(sessionFile, JSON.stringify({ ok: true, at: new Date().toISOString(), mode: 'cookie' }));
      result('RESULT=AUTH ok=1 mode=cookie');
      process.exit(0);
    }
    const cred = readCredentials();
    if (!cred) { result('RESULT=AUTH FAIL=no_credentials run: node vault.mjs set --user X --pass Y'); process.exit(0); }
    if (!YES) { result('RESULT=DRY_RUN action=password_login user=' + cred.username + ' (add --yes)'); process.exit(0); }

    // CSDN 通行证登录页；选择器随改版需校准一次（见 references/selectors.md）
    await c.nav('https://passport.csdn.net/login?codePublicAuth=true&from=http%3A%2F%2Fmp.csdn.net%2F');
    const ready = await waitFor(c.ev, "(() => !!(document.querySelector('input[name=username], input#username, input[placeholder*=手机], input[placeholder*=邮箱])))()", { timeout: 30000 });
    if (!ready) { result('RESULT=AUTH FAIL=login_form_not_found'); process.exit(0); }
    const filled = await c.ev(`(() => {
      const u = document.querySelector('input[name=username], input#username, input[placeholder*=手机], input[placeholder*=邮箱]');
      const p = document.querySelector('input[type=password], input[name=password], input#password');
      if (!u || !p) return 'NO_INPUT';
      const set = (el, v) => { el.value = v; el.dispatchEvent(new Event('input',{bubbles:true})); el.dispatchEvent(new Event('change',{bubbles:true})); };
      set(u, ${JSON.stringify(cred.username)}); set(p, ${JSON.stringify(cred.password)});
      const btn = document.querySelector('button[type=submit], .login-btn, #loginButton, button.login');
      if (btn) { btn.click(); return 'CLICKED'; }
      p.focus(); return 'NEED_ENTER';
    })()`);
    if (filled === 'NEED_ENTER') await c.ev(`(() => { const p=document.querySelector('input[type=password]'); if(p){p.focus();return true;} return false; })()`);
    if (filled === 'NO_INPUT') { result('RESULT=AUTH FAIL=inputs_not_found'); process.exit(0); }
    await sleep(5000);
    const ok = await waitFor(c.ev, LOGGED_IN, { timeout: 45000, interval: 2500 });
    if (!ok) {
      const body = await c.ev('document.body.innerText.slice(-400)');
      if (/验证|滑块|安全/.test(body)) { result('RESULT=AUTH FAIL=captcha_requires_human'); process.exit(0); }
      result('RESULT=AUTH FAIL=login_verify_failed'); process.exit(0);
    }
    fs.mkdirSync(path.dirname(sessionFile), { recursive: true });
    fs.writeFileSync(sessionFile, JSON.stringify({ ok: true, at: new Date().toISOString(), mode: 'password' }));
    result('RESULT=AUTH ok=1 mode=password');
  } finally { c.close(); }
})().catch(e => { result('RESULT=AUTH FAIL=' + e.message); process.exit(0); });
