// doctor.mjs —— 环境自检：CDP 端口 / 登录态 / 配置完整性
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { connect, loadConfig, result } from './cdp.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const SKILL = path.dirname(HERE);
(async () => {
  let cfg;
  try { cfg = loadConfig(SKILL); } catch (e) { result('RESULT=DOCTOR FAIL=' + e.message); process.exit(0); }
  try {
    const c = await connect();
    await c.nav('https://mp.csdn.net/mp_blog/manage/article');
    await c.sleep(5000);
    const state = await c.ev(`(() => {
      const u = location.href;
      const logged = !u.includes('passport.csdn.net') && !u.includes('login');
      return JSON.stringify({logged, url:u.slice(0,90), title:document.title.slice(0,50)});
    })()`);
    c.close();
    const s = JSON.parse(state);
    result(`RESULT=DOCTOR ok=${s.logged ? 1 : 0} url=${s.url} title=${s.title}`);
  } catch (e) { result('RESULT=DOCTOR FAIL=' + e.message); process.exit(0); }
})();
