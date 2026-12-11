/* Passwords, tokens, one-time codes and TOTP (RFC 6238) — no extra dependencies. */
import crypto from 'crypto';
import { promisify } from 'util';

const scrypt = promisify(crypto.scrypt);
const SCRYPT = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };

export const randomId = (bytes = 8) => crypto.randomBytes(bytes).toString('hex');
export const randomToken = () => crypto.randomBytes(32).toString('base64url');
export const sha256 = (s) => crypto.createHash('sha256').update(String(s)).digest('hex');

export function safeEqual(a, b) {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

/* ---------- passwords ---------- */
export async function hashPassword(pw) {
  const salt = crypto.randomBytes(16).toString('hex');
  const key = await scrypt(String(pw), salt, 64, SCRYPT);
  return { salt, hash: key.toString('hex') };
}
export async function verifyPassword(pw, stored) {
  if (!stored || !stored.salt || !stored.hash) return false;
  const key = await scrypt(String(pw), stored.salt, 64, SCRYPT);
  return safeEqual(key.toString('hex'), stored.hash);
}
export function passwordProblem(pw) {
  pw = String(pw || '');
  if (pw.length < 8) return 'Password must be at least 8 characters';
  if (pw.length > 200) return 'Password is too long';
  return null;
}

/* ---------- 6-digit codes (email 2FA) ---------- */
export const sixDigits = () => String(crypto.randomInt(0, 1000000)).padStart(6, '0');

/* recovery codes: xxxx-xxxx, shown once, stored hashed */
export function makeRecoveryCodes(n = 8) {
  const alphabet = 'abcdefghjkmnpqrstuvwxyz23456789';
  const one = () => Array.from({ length: 8 }, () => alphabet[crypto.randomInt(alphabet.length)]).join('');
  return Array.from({ length: n }, () => { const c = one(); return `${c.slice(0, 4)}-${c.slice(4)}`; });
}
export const normalizeRecovery = (c) => String(c || '').toLowerCase().replace(/[^a-z0-9]/g, '');

/* ---------- TOTP ---------- */
const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
export function base32Encode(buf) {
  let bits = 0, value = 0, out = '';
  for (const byte of buf) {
    value = (value << 8) | byte; bits += 8;
    while (bits >= 5) { out += B32[(value >>> (bits - 5)) & 31]; bits -= 5; }
  }
  if (bits > 0) out += B32[(value << (5 - bits)) & 31];
  return out;
}
export function base32Decode(str) {
  const clean = String(str).toUpperCase().replace(/[^A-Z2-7]/g, '');
  let bits = 0, value = 0; const out = [];
  for (const ch of clean) {
    value = (value << 5) | B32.indexOf(ch); bits += 5;
    if (bits >= 8) { out.push((value >>> (bits - 8)) & 255); bits -= 8; }
  }
  return Buffer.from(out);
}
export const newTotpSecret = () => base32Encode(crypto.randomBytes(20));

function hotp(secret, counter) {
  const buf = Buffer.alloc(8);
  buf.writeBigUInt64BE(BigInt(counter));
  const mac = crypto.createHmac('sha1', base32Decode(secret)).update(buf).digest();
  const off = mac[mac.length - 1] & 15;
  const bin = ((mac[off] & 0x7f) << 24) | (mac[off + 1] << 16) | (mac[off + 2] << 8) | mac[off + 3];
  return String(bin % 1000000).padStart(6, '0');
}
export const totpNow = (secret, t = Date.now()) => hotp(secret, Math.floor(t / 30000));

/* returns the matched time-step (for replay protection) or -1 */
export function verifyTotp(secret, code, lastStep = -1, window = 1) {
  code = String(code || '').replace(/\D/g, '');
  if (code.length !== 6 || !secret) return -1;
  const step = Math.floor(Date.now() / 30000);
  for (let w = -window; w <= window; w++) {
    const s = step + w;
    if (s <= lastStep) continue;
    if (safeEqual(hotp(secret, s), code)) return s;
  }
  return -1;
}
export function otpauthUrl(secret, account, issuer = 'TuneVault') {
  const label = encodeURIComponent(`${issuer}:${account}`);
  return `otpauth://totp/${label}?secret=${secret}&issuer=${encodeURIComponent(issuer)}&algorithm=SHA1&digits=6&period=30`;
}

/* ---------- simple in-memory rate limiter ---------- */
export function limiter({ max, windowMs }) {
  const hits = new Map();
  return {
    hit(key) {
      const now = Date.now();
      const h = hits.get(key);
      if (!h || now - h.t > windowMs) { hits.set(key, { n: 1, t: now }); return false; }
      h.n++;
      return h.n > max;
    },
    blocked(key) {
      const h = hits.get(key);
      return !!h && Date.now() - h.t <= windowMs && h.n >= max;
    },
    reset(key) { hits.delete(key); },
  };
}
