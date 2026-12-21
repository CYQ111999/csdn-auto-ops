// vault.mjs —— 凭据加密存储（零第三方依赖，AES-256-GCM）
// 设计：密码只用于首次登录；登录后靠浏览器 profile 会话。
//       密钥文件与密文都在 private/ 且 gitignore；密码永不进 stdout / RESULT / Agent 上下文。
// 用法: node vault.mjs set --user <账号> --pass <密码> | status | forget
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SKILL = path.dirname(HERE);
const PRIVATE = path.join(SKILL, 'private');
const KEY_FILE = path.join(PRIVATE, '.key');
const VAULT_FILE = path.join(PRIVATE, 'vault.bin');

function key() {
  if (process.env.CSDN_VAULT_KEY) return Buffer.from(process.env.CSDN_VAULT_KEY, 'base64');
  if (fs.existsSync(KEY_FILE)) return fs.readFileSync(KEY_FILE);
  const k = crypto.randomBytes(32);
  fs.mkdirSync(PRIVATE, { recursive: true });
  fs.writeFileSync(KEY_FILE, k, { mode: 0o600 });
  return k;
}
export function writeCredentials(cred) {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', key(), iv);
  const enc = Buffer.concat([c.update(JSON.stringify(cred), 'utf8'), c.final()]);
  const out = Buffer.concat([iv, c.getAuthTag(), enc]).toString('base64');
  fs.mkdirSync(PRIVATE, { recursive: true });
  fs.writeFileSync(VAULT_FILE, out, { mode: 0o600 });
}
export function readCredentials() {
  if (!fs.existsSync(VAULT_FILE)) return null;
  try {
    const b = Buffer.from(fs.readFileSync(VAULT_FILE, 'utf8').trim(), 'base64');
    const d = crypto.createDecipheriv('aes-256-gcm', key(), b.subarray(0, 12));
    d.setAuthTag(b.subarray(12, 28));
    return JSON.parse(Buffer.concat([d.update(b.subarray(28)), d.final()]).toString('utf8'));
  } catch { return null; }
}
export function hasCredentials() { return fs.existsSync(VAULT_FILE) && !!readCredentials(); }
export function forgetCredentials() {
  for (const f of [VAULT_FILE, KEY_FILE]) if (fs.existsSync(f)) fs.unlinkSync(f);
}

// CLI
const cmd = process.argv[2];
if (cmd === 'set') {
  const u = process.argv[process.argv.indexOf('--user') + 1];
  const p = process.argv[process.argv.indexOf('--pass') + 1];
  if (!u || !p) { console.log('RESULT=VAULT FAIL=missing_user_or_pass'); process.exit(0); }
  writeCredentials({ username: u, password: p, updated_at: new Date().toISOString() });
  console.log('RESULT=VAULT ok=1 stored=1 note=password_never_logged');
} else if (cmd === 'status') {
  const c = readCredentials();
  console.log(`RESULT=VAULT ok=1 has=${c ? 1 : 0} updated_at=${c?.updated_at || '-'}`);
} else if (cmd === 'forget') {
  forgetCredentials();
  console.log('RESULT=VAULT ok=1 forgot=1');
}
