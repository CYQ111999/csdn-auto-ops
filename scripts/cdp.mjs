// cdp.mjs —— 零依赖 Chrome CDP 客户端（Node 22+ 全局 fetch/WebSocket）
// 只输出末行 RESULT=...，调试信息走 stderr，避免污染 Agent 上下文。
import fs from 'node:fs';
import path from 'node:path';
export const PORT = Number(process.env.CDP_PORT || 9222);
const BASE = `http://127.0.0.1:${PORT}`;
export const sleep = ms => new Promise(r => setTimeout(r, ms));
const log = (...a) => console.error('[cdp]', ...a);

export async function connect() {
  let tabs;
  try {
    tabs = await (await fetch(BASE + '/json')).json();
  } catch (e) {
    throw new Error(`CDP_UNREACHABLE port=${PORT} (${e.message})`);
  }
  const page = tabs.find(t => t.type === 'page') || tabs[0];
  if (!page) throw new Error('NO_PAGE_TARGET');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  let id = 0;
  const pending = new Map();
  ws.addEventListener('message', ev => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) {
      const p = pending.get(m.id); pending.delete(m.id);
      m.error ? p.reject(new Error(m.error.message)) : p.resolve(m.result);
    }
  });
  await new Promise((res, rej) => {
    ws.addEventListener('open', res, { once: true });
    ws.addEventListener('error', rej, { once: true });
  });
  const send = (method, params = {}) => new Promise((res, rej) => {
    const i = ++id; pending.set(i, { resolve: res, reject: rej });
    ws.send(JSON.stringify({ id: i, method, params }));
  });
  await send('Runtime.enable');
  await send('Page.enable');
  const ev = async expr => {
    const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error('EVAL_' + (r.exceptionDetails.text || 'ERROR'));
    return r.result.value;
  };
  const nav = async url => { await send('Page.navigate', { url }); };
  const close = () => ws.close();
  return { send, ev, nav, close, sleep, log };
}

// 轮询等待，condition 为 JS 表达式字符串，返回 true 即就绪
export async function waitFor(ev, expr, { timeout = 90000, interval = 2000 } = {}) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) {
    const v = await ev(expr);
    if (v === true || v === 'READY') return true;
    await sleep(interval);
  }
  return false;
}

// 读配置（一次），不存在则报错引导 onboarding
export function loadConfig(skillDir) {
  const p = path.join(skillDir, 'config.local.json');
  if (!fs.existsSync(p)) throw new Error('NO_CONFIG run onboard.mjs first');
  const cfg = JSON.parse(fs.readFileSync(p, 'utf8'));
  if (!cfg.profile || cfg.profile.onboarded !== true) throw new Error('NOT_ONBOARDED');
  return cfg;
}

export const result = (s) => console.log(s);
