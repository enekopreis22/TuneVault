/* TuneVault — self-hosted family music server (v1.0: accounts, 2FA, admin panel, updater)
 * Node >= 18.17. Run:  node server.js
 */
import express from 'express';
import multer from 'multer';
import QRCode from 'qrcode';
import { parseFile, selectCover } from 'music-metadata';
import fs from 'fs';
import path from 'path';
import os from 'os';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { createStore } from './lib/store.js';
import { createMailer } from './lib/mailer.js';
import { createUpdater, isNewer } from './lib/updater.js';
import {
  randomId, randomToken, sha256, safeEqual, hashPassword, verifyPassword, passwordProblem,
  sixDigits, makeRecoveryCodes, normalizeRecovery, newTotpSecret, verifyTotp, otpauthUrl, limiter,
} from './lib/security.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/* ---------- config (.env) ---------- */
function loadEnv() {
  const p = path.join(__dirname, '.env');
  if (!fs.existsSync(p)) return;
  for (const line of fs.readFileSync(p, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}
loadEnv();
const env = process.env;

const PORT = parseInt(env.PORT || '3000', 10);
const GENIUS_TOKEN = env.GENIUS_TOKEN || '';
const APP_URL = (env.APP_URL || '').replace(/\/+$/, '');
const DATA_DIR = path.resolve(__dirname, env.DATA_DIR || 'data');
const MUSIC_DIR = path.join(DATA_DIR, 'music');
const COVER_DIR = path.join(DATA_DIR, 'covers');
const TMP_DIR = path.join(DATA_DIR, 'tmp');
const DB_FILE = path.join(DATA_DIR, 'library.json');
const SETUP_FILE = path.join(DATA_DIR, 'setup-code.txt');
for (const d of [DATA_DIR, MUSIC_DIR, COVER_DIR, TMP_DIR]) fs.mkdirSync(d, { recursive: true });

const { db, save } = createStore(DB_FILE);
const mailer = createMailer(env);
const updater = createUpdater({
  appDir: __dirname, dataDir: DATA_DIR,
  repo: env.GITHUB_REPO || 'enekopreis22/TuneVault', token: env.GITHUB_TOKEN || '', apiBase: env.GITHUB_API || undefined,
  onLog: (entry) => { db.updateLog.unshift(entry); db.updateLog.length = Math.min(db.updateLog.length, 30); save(true); },
});
const VERSION = updater.currentVersion();
if (db.lastVersion && db.lastVersion !== VERSION
  && !db.updateLog.some((e) => e.from === db.lastVersion && e.to === VERSION && Date.now() - e.at < 3600e3)) {
  db.updateLog.unshift({ at: Date.now(), from: db.lastVersion, to: VERSION }); // updated by hand (git pull etc.)
}
db.lastVersion = VERSION; save();

/* first-run setup key: the old household PASSWORD if there was one, else a printed code */
let setupCode = null;
function needsSetup() { return !db.users.some((u) => u.role === 'admin' && !u.disabled); }
if (needsSetup() && !env.PASSWORD) {
  setupCode = fs.existsSync(SETUP_FILE) ? fs.readFileSync(SETUP_FILE, 'utf8').trim() : crypto.randomInt(10 ** 7, 10 ** 8).toString();
  fs.writeFileSync(SETUP_FILE, setupCode + '\n');
}

/* ---------- helpers ---------- */
const COLORS = ['#ff2d55', '#5e5ce6', '#30d158', '#ff9f0a', '#64d2ff', '#bf5af2', '#ff6482', '#ffd60a', '#0ac2b8', '#ff8f4d'];
const CREDIT_ROLES = ['Featured artist', 'Songwriter', 'Lyricist', 'Composer', 'Producer', 'Co-producer', 'Mixing engineer', 'Mastering engineer', 'Engineer', 'Arranger', 'Remixer', 'Performer', 'Other'];
const song = (sid) => db.songs.find((s) => s.id === sid);
const userById = (uid) => db.users.find((u) => u.id === uid);
const userByEmail = (e) => db.users.find((u) => u.email === String(e || '').trim().toLowerCase());
const validEmail = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(e || '').trim()) && String(e).length <= 200;
const cleanName = (n) => String(n || '').replace(/\s+/g, ' ').trim().slice(0, 40);
const sanitizeColor = (v) => (/^#[0-9a-fA-F]{6}$/.test(String(v || '')) ? String(v) : null);
const sanitizeEmoji = (v) => [...String(v || '').trim()].slice(0, 4).join('');
const activeAdmins = () => db.users.filter((u) => u.role === 'admin' && !u.disabled);
const maskEmail = (e) => { const [a, d] = String(e).split('@'); return `${a.slice(0, 2)}${'•'.repeat(Math.max(1, a.length - 2))}@${d}`; };

function pubUser(u, full = false) {
  if (!u) return null;
  const out = { id: u.id, name: u.name, color: u.color, emoji: u.emoji || '', role: u.role };
  if (full) {
    Object.assign(out, {
      email: u.email, emailVerified: !!u.emailVerified, twofa: u.twofa?.method || 'none',
      disabled: !!u.disabled, createdAt: u.createdAt, lastLoginAt: u.lastLoginAt || null,
      recoveryLeft: (u.recovery || []).length,
    });
  }
  return out;
}

async function createUser({ email, name, password, role = 'user', claimProfileId = null, emailVerified = false, mustVerify = false }) {
  const legacy = claimProfileId ? db.legacyProfiles.find((p) => p.id === claimProfileId) : null;
  const u = {
    id: legacy ? legacy.id : randomId(),
    email: String(email).trim().toLowerCase(),
    name: cleanName(name) || legacy?.name || 'Listener',
    color: legacy?.color || COLORS[db.users.length % COLORS.length],
    emoji: legacy?.emoji || '',
    role, pass: await hashPassword(password),
    emailVerified, mustVerify,
    twofa: { method: 'none' }, recovery: [],
    disabled: false, createdAt: Date.now(), lastLoginAt: null,
  };
  if (legacy) db.legacyProfiles = db.legacyProfiles.filter((p) => p.id !== legacy.id);
  db.users.push(u);
  db.plays[u.id] = db.plays[u.id] || {};
  db.recents[u.id] = db.recents[u.id] || [];
  save();
  return u;
}

/* ---------- one-time tokens (invites, resets, verification, pending logins) ---------- */
function purgeTokens() {
  const now = Date.now();
  const before = db.tokens.length;
  db.tokens = db.tokens.filter((t) => t.expires > now);
  if (db.tokens.length !== before) save();
}
function makeToken(type, fields, ttlMs) {
  purgeTokens();
  const tok = randomToken();
  db.tokens.push({ id: randomId(6), type, hash: sha256(tok), createdAt: Date.now(), expires: Date.now() + ttlMs, ...fields });
  save();
  return tok;
}
function findToken(types, tok) {
  purgeTokens();
  if (!tok) return null;
  const h = sha256(tok);
  types = [].concat(types);
  return db.tokens.find((t) => types.includes(t.type) && t.hash === h) || null;
}
function dropToken(t) { db.tokens = db.tokens.filter((x) => x !== t); save(); }

/* ---------- app ---------- */
const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(express.json({ limit: '2mb' }));
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'same-origin');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  next();
});
const baseUrl = (req) => APP_URL || `${req.protocol}://${req.get('host')}`;

/* cookies + sessions */
function getCookies(req) {
  const out = {};
  (req.headers.cookie || '').split(';').forEach((c) => {
    const i = c.indexOf('=');
    if (i > -1) out[c.slice(0, i).trim()] = decodeURIComponent(c.slice(i + 1).trim());
  });
  return out;
}
const SESSION_AGE = 1000 * 60 * 60 * 24 * 180;
function startSession(req, res, u) {
  const tok = randomToken();
  db.sessions[sha256(tok)] = {
    userId: u.id, createdAt: Date.now(), lastSeen: Date.now(),
    ua: String(req.headers['user-agent'] || '').slice(0, 160), ip: req.ip,
  };
  u.lastLoginAt = Date.now();
  save();
  const secure = req.secure ? '; Secure' : '';
  res.setHeader('Set-Cookie', `tv_session=${tok}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_AGE / 1000}${secure}`);
}
function sessionOf(req) {
  const tok = getCookies(req).tv_session;
  if (!tok) return null;
  const key = sha256(tok);
  const s = db.sessions[key];
  if (!s) return null;
  if (Date.now() - s.createdAt > SESSION_AGE) { delete db.sessions[key]; save(); return null; }
  return { key, s };
}
function killSessions(userId, exceptKey = null) {
  for (const [k, s] of Object.entries(db.sessions)) if (s.userId === userId && k !== exceptKey) delete db.sessions[k];
  save();
}
function loadUser(req, res, next) {
  const ses = sessionOf(req);
  if (ses) {
    const u = userById(ses.s.userId);
    if (u && !u.disabled) {
      req.user = u; req.sessionKey = ses.key;
      if (Date.now() - ses.s.lastSeen > 5 * 60 * 1000) { ses.s.lastSeen = Date.now(); save(); }
    } else { delete db.sessions[ses.key]; save(); }
  }
  next();
}
app.use(loadUser);
const requireUser = (req, res, next) => (req.user ? next() : res.status(401).json({ error: 'unauthorized' }));
const requireAdmin = (req, res, next) => {
  if (!req.user) return res.status(401).json({ error: 'unauthorized' });
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admins only' });
  next();
};
const canUpload = (u) => !!u && (u.role === 'admin' || db.settings.uploadRole === 'everyone');

/* rate limits */
const ipLimit = limiter({ max: 30, windowMs: 15 * 60 * 1000 });
const acctLimit = limiter({ max: 10, windowMs: 15 * 60 * 1000 });
const mailLimit = limiter({ max: 6, windowMs: 60 * 60 * 1000 });
function tooFast(req, res, extraKey) {
  if (ipLimit.hit('ip:' + req.ip) || (extraKey && acctLimit.hit(extraKey))) {
    res.status(429).json({ error: 'Too many attempts. Try again in 15 minutes.' });
    return true;
  }
  return false;
}

/* email helpers — never fail the request because mail failed, but report it */
async function sendMail(opts) {
  try { await mailer.send({ siteName: db.settings.siteName, ...opts }); return true; }
  catch (e) { console.error('[mail]', e.message); return false; }
}
const sendVerify = (req, u, tok, email = u.email) => sendMail({
  to: email, subject: `Confirm your email for ${db.settings.siteName}`,
  heading: 'Confirm your email', intro: `Hi ${u.name}, tap the button to confirm this address for your ${db.settings.siteName} account.`,
  button: { label: 'Confirm email', url: `${baseUrl(req)}/#/verify/${tok}` },
});

/* ======================================================================
 * AUTH
 * ==================================================================== */
app.get('/api/auth/state', (req, res) => {
  const setup = needsSetup();
  res.json({
    needsSetup: setup,
    setupKeyKind: env.PASSWORD ? 'password' : 'code',
    legacyProfiles: setup ? db.legacyProfiles.map((p) => ({ id: p.id, name: p.name, color: p.color, emoji: p.emoji })) : [],
    smtp: mailer.configured,
    allowSignup: !!db.settings.allowSignup,
    siteName: db.settings.siteName,
    signedIn: !!req.user,
  });
});

app.post('/api/auth/setup', async (req, res) => {
  if (!needsSetup()) return res.status(409).json({ error: 'Setup is already complete' });
  if (tooFast(req, res)) return;
  const { key, name, email, password, claimProfileId } = req.body || {};
  const expected = env.PASSWORD || setupCode;
  if (!expected || !safeEqual(String(key || ''), expected)) return res.status(401).json({ error: env.PASSWORD ? 'Wrong old password' : 'Wrong setup code' });
  if (!cleanName(name)) return res.status(400).json({ error: 'Enter your name' });
  if (!validEmail(email)) return res.status(400).json({ error: 'Enter a valid email address' });
  const pp = passwordProblem(password); if (pp) return res.status(400).json({ error: pp });
  if (userByEmail(email)) return res.status(409).json({ error: 'That email is already used' });
  const u = await createUser({ email, name, password, role: 'admin', claimProfileId });
  try { fs.unlinkSync(SETUP_FILE); } catch {}
  setupCode = null;
  if (mailer.configured) sendVerify(req, u, makeToken('verify', { userId: u.id }, 7 * 864e5));
  startSession(req, res, u);
  res.json({ user: pubUser(u, true) });
});

app.post('/api/auth/login', async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  if (tooFast(req, res, 'acct:' + email)) return;
  const u = userByEmail(email);
  const ok = u ? await verifyPassword(req.body?.password, u.pass) : (await verifyPassword('x', { salt: 'aa', hash: 'bb' }), false);
  if (!ok) return res.status(401).json({ error: 'Wrong email or password' });
  if (u.disabled) return res.status(403).json({ error: 'This account has been disabled. Ask an admin.' });
  if (u.mustVerify && !u.emailVerified && mailer.configured) {
    return res.status(403).json({ error: 'Please confirm your email first — check your inbox.', needsVerification: true });
  }
  acctLimit.reset('acct:' + email);
  const method = u.twofa?.method || 'none';
  if (method === 'none') { startSession(req, res, u); return res.json({ user: pubUser(u, true) }); }

  const fields = { userId: u.id, attempts: 0, method };
  let mailed = null;
  if (method === 'email') {
    const code = sixDigits();
    fields.codeHash = sha256(code); fields.lastSent = Date.now();
    mailed = await sendMail({
      to: u.email, subject: `Your ${db.settings.siteName} sign-in code: ${code}`,
      heading: 'Your sign-in code', intro: 'Enter this code to finish signing in. It expires in 10 minutes.', code,
      footer: "If you didn't try to sign in, someone knows your password — change it right away.",
    });
  }
  const pending = makeToken('login', fields, 10 * 60 * 1000);
  res.json({ twofa: method, pending, emailHint: method === 'email' ? maskEmail(u.email) : null, mailFailed: mailed === false });
});

app.post('/api/auth/2fa', async (req, res) => {
  if (tooFast(req, res)) return;
  const t = findToken('login', req.body?.pending);
  if (!t) return res.status(410).json({ error: 'This sign-in has expired. Start again.', expired: true });
  const u = userById(t.userId);
  if (!u || u.disabled) { dropToken(t); return res.status(410).json({ error: 'Account unavailable', expired: true }); }
  const raw = String(req.body?.code || '').trim();
  let ok = false;

  const rec = normalizeRecovery(raw);
  if (rec.length === 8 && /[a-z]/.test(rec)) {
    const i = (u.recovery || []).findIndex((h) => safeEqual(h, sha256(rec)));
    if (i > -1) { u.recovery.splice(i, 1); ok = true; }
  } else if (t.method === 'email') {
    ok = safeEqual(sha256(raw.replace(/\D/g, '')), t.codeHash);
  } else if (t.method === 'totp') {
    const step = verifyTotp(u.twofa.secret, raw, u.twofa.lastStep ?? -1);
    if (step > -1) { u.twofa.lastStep = step; ok = true; }
  }
  if (!ok) {
    t.attempts = (t.attempts || 0) + 1;
    if (t.attempts >= 5) { dropToken(t); return res.status(410).json({ error: 'Too many wrong codes. Sign in again.', expired: true }); }
    save();
    return res.status(401).json({ error: 'That code is not right', left: 5 - t.attempts });
  }
  dropToken(t);
  startSession(req, res, u);
  res.json({ user: pubUser(u, true), recoveryLeft: u.recovery.length });
});

app.post('/api/auth/2fa/resend', async (req, res) => {
  const t = findToken('login', req.body?.pending);
  if (!t || t.method !== 'email') return res.status(410).json({ error: 'This sign-in has expired', expired: true });
  if (Date.now() - (t.lastSent || 0) < 30000) return res.status(429).json({ error: 'Wait a few seconds before asking for another code' });
  const u = userById(t.userId);
  const code = sixDigits();
  t.codeHash = sha256(code); t.lastSent = Date.now(); t.attempts = 0; save();
  const ok = await sendMail({ to: u.email, subject: `Your ${db.settings.siteName} sign-in code: ${code}`, heading: 'Your sign-in code', intro: 'Enter this code to finish signing in. It expires in 10 minutes.', code });
  ok ? res.json({ ok: true }) : res.status(502).json({ error: 'Could not send the email' });
});

app.post('/api/auth/logout', (req, res) => {
  const ses = sessionOf(req);
  if (ses) { delete db.sessions[ses.key]; save(); }
  res.setHeader('Set-Cookie', 'tv_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0');
  res.json({ ok: true });
});

app.post('/api/auth/forgot', async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  if (tooFast(req, res) || mailLimit.hit('forgot:' + email)) return res.headersSent || res.status(429).json({ error: 'Too many requests' });
  const u = userByEmail(email);
  if (u && !u.disabled && mailer.configured) {
    const tok = makeToken('reset', { userId: u.id }, 60 * 60 * 1000);
    sendMail({
      to: u.email, subject: `Reset your ${db.settings.siteName} password`, heading: 'Reset your password',
      intro: 'Tap the button to choose a new password. The link works for one hour.',
      button: { label: 'Choose a new password', url: `${baseUrl(req)}/#/reset/${tok}` },
    });
  }
  res.json({ ok: true, smtp: mailer.configured });
});

app.get('/api/auth/token/:kind/:token', (req, res) => {
  const kind = req.params.kind;
  if (!['invite', 'reset'].includes(kind)) return res.status(404).json({ error: 'not found' });
  const t = findToken(kind, req.params.token);
  if (!t) return res.status(410).json({ error: kind === 'invite' ? 'This invite has expired or was already used' : 'This reset link has expired or was already used' });
  const u = t.userId ? userById(t.userId) : null;
  const legacy = t.claimProfileId ? db.legacyProfiles.find((p) => p.id === t.claimProfileId) : null;
  res.json({ email: t.email || u?.email || '', name: legacy?.name || u?.name || '', smtp: mailer.configured });
});

app.post('/api/auth/reset', async (req, res) => {
  if (tooFast(req, res)) return;
  const t = findToken('reset', req.body?.token);
  if (!t) return res.status(410).json({ error: 'This reset link has expired or was already used' });
  const pp = passwordProblem(req.body?.password); if (pp) return res.status(400).json({ error: pp });
  const u = userById(t.userId);
  if (!u) { dropToken(t); return res.status(410).json({ error: 'Account not found' }); }
  u.pass = await hashPassword(req.body.password);
  u.emailVerified = true;
  dropToken(t);
  killSessions(u.id);
  res.json({ ok: true });
});

app.post('/api/auth/invite/accept', async (req, res) => {
  if (tooFast(req, res)) return;
  const t = findToken('invite', req.body?.token);
  if (!t) return res.status(410).json({ error: 'This invite has expired or was already used' });
  if (userByEmail(t.email)) { dropToken(t); return res.status(409).json({ error: 'An account with this email already exists — sign in instead' }); }
  const pp = passwordProblem(req.body?.password); if (pp) return res.status(400).json({ error: pp });
  const u = await createUser({ email: t.email, name: req.body?.name, password: req.body.password, role: t.role === 'admin' ? 'admin' : 'user', claimProfileId: t.claimProfileId, emailVerified: true });
  dropToken(t);
  startSession(req, res, u);
  res.json({ user: pubUser(u, true) });
});

app.post('/api/auth/signup', async (req, res) => {
  if (!db.settings.allowSignup) return res.status(403).json({ error: 'Sign-up is invite-only on this server' });
  if (tooFast(req, res)) return;
  const { name, email, password } = req.body || {};
  if (!cleanName(name)) return res.status(400).json({ error: 'Enter your name' });
  if (!validEmail(email)) return res.status(400).json({ error: 'Enter a valid email address' });
  const pp = passwordProblem(password); if (pp) return res.status(400).json({ error: pp });
  if (userByEmail(email)) return res.status(409).json({ error: 'That email is already used' });
  const u = await createUser({ email, name, password, mustVerify: mailer.configured });
  if (mailer.configured) {
    await sendVerify(req, u, makeToken('verify', { userId: u.id }, 7 * 864e5));
    return res.json({ verifySent: true });
  }
  startSession(req, res, u);
  res.json({ user: pubUser(u, true) });
});

app.post('/api/auth/verify', (req, res) => {
  const t = findToken(['verify', 'email-change'], req.body?.token);
  if (!t) return res.status(410).json({ error: 'This link has expired or was already used' });
  const u = userById(t.userId);
  if (!u) { dropToken(t); return res.status(410).json({ error: 'Account not found' }); }
  if (t.type === 'email-change') {
    if (userByEmail(t.newEmail) && userByEmail(t.newEmail) !== u) { dropToken(t); return res.status(409).json({ error: 'That email is now used by another account' }); }
    u.email = t.newEmail;
  }
  u.emailVerified = true;
  dropToken(t);
  res.json({ ok: true, email: u.email, changed: t.type === 'email-change' });
});

app.post('/api/auth/verify/resend', async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  if (mailLimit.hit('verify:' + email)) return res.status(429).json({ error: 'Too many requests' });
  const u = userByEmail(email);
  if (u && !u.emailVerified && mailer.configured) sendVerify(req, u, makeToken('verify', { userId: u.id }, 7 * 864e5));
  res.json({ ok: true });
});

/* ======================================================================
 * ACCOUNT
 * ==================================================================== */
app.get('/api/me', requireUser, (req, res) => {
  res.json({
    user: pubUser(req.user, true), genius: !!GENIUS_TOKEN, smtp: mailer.configured,
    version: VERSION, siteName: db.settings.siteName, canUpload: canUpload(req.user),
  });
});

app.patch('/api/account', requireUser, (req, res) => {
  const u = req.user;
  if (req.body.name !== undefined) { const n = cleanName(req.body.name); if (!n) return res.status(400).json({ error: 'Name required' }); u.name = n; }
  const c = sanitizeColor(req.body.color); if (c) u.color = c;
  if (req.body.emoji !== undefined) u.emoji = sanitizeEmoji(req.body.emoji);
  save();
  res.json({ user: pubUser(u, true) });
});

app.post('/api/account/password', requireUser, async (req, res) => {
  if (tooFast(req, res, 'pw:' + req.user.id)) return;
  if (!(await verifyPassword(req.body?.current, req.user.pass))) return res.status(401).json({ error: 'Current password is wrong' });
  const pp = passwordProblem(req.body?.next); if (pp) return res.status(400).json({ error: pp });
  req.user.pass = await hashPassword(req.body.next);
  killSessions(req.user.id, req.sessionKey);
  res.json({ ok: true });
});

app.post('/api/account/email', requireUser, async (req, res) => {
  if (tooFast(req, res, 'pw:' + req.user.id)) return;
  if (!mailer.configured) return res.status(400).json({ error: 'Email is not set up on this server — ask an admin' });
  if (!(await verifyPassword(req.body?.password, req.user.pass))) return res.status(401).json({ error: 'Password is wrong' });
  const email = String(req.body?.email || '').trim().toLowerCase();
  if (!validEmail(email)) return res.status(400).json({ error: 'Enter a valid email address' });
  if (userByEmail(email)) return res.status(409).json({ error: 'That email is already used' });
  const tok = makeToken('email-change', { userId: req.user.id, newEmail: email }, 24 * 3600 * 1000);
  const ok = await sendVerify(req, req.user, tok, email);
  ok ? res.json({ ok: true }) : res.status(502).json({ error: 'Could not send the confirmation email' });
});

app.post('/api/account/verify/resend', requireUser, async (req, res) => {
  if (req.user.emailVerified) return res.json({ ok: true, already: true });
  if (!mailer.configured) return res.status(400).json({ error: 'Email is not set up on this server' });
  if (mailLimit.hit('verify:' + req.user.id)) return res.status(429).json({ error: 'Too many requests' });
  const ok = await sendVerify(req, req.user, makeToken('verify', { userId: req.user.id }, 7 * 864e5));
  ok ? res.json({ ok: true }) : res.status(502).json({ error: 'Could not send the email' });
});

app.get('/api/account/security', requireUser, (req, res) => {
  const u = req.user;
  const sessions = Object.entries(db.sessions)
    .filter(([, s]) => s.userId === u.id)
    .map(([k, s]) => ({ id: k.slice(0, 16), ua: s.ua, ip: s.ip, lastSeen: s.lastSeen, createdAt: s.createdAt, current: k === req.sessionKey }))
    .sort((a, b) => b.lastSeen - a.lastSeen);
  res.json({ twofa: u.twofa?.method || 'none', recoveryLeft: (u.recovery || []).length, sessions, smtp: mailer.configured });
});

app.delete('/api/account/sessions/:id', requireUser, (req, res) => {
  const key = Object.keys(db.sessions).find((k) => k.startsWith(req.params.id) && db.sessions[k].userId === req.user.id);
  if (!key) return res.status(404).json({ error: 'not found' });
  delete db.sessions[key]; save();
  res.json({ ok: true });
});
app.post('/api/account/sessions/revoke-others', requireUser, (req, res) => { killSessions(req.user.id, req.sessionKey); res.json({ ok: true }); });

async function needPassword(req, res) {
  if (tooFast(req, res, 'pw:' + req.user.id)) return false;
  if (!(await verifyPassword(req.body?.password, req.user.pass))) { res.status(401).json({ error: 'Password is wrong' }); return false; }
  return true;
}
function freshRecovery(u) {
  const codes = makeRecoveryCodes();
  u.recovery = codes.map((c) => sha256(normalizeRecovery(c)));
  return codes;
}

app.post('/api/account/2fa/email/start', requireUser, async (req, res) => {
  if (!mailer.configured) return res.status(400).json({ error: 'Email is not set up on this server — use an authenticator app instead' });
  if (!(await needPassword(req, res))) return;
  db.tokens = db.tokens.filter((t) => !(t.type === 'enable-email' && t.userId === req.user.id));
  const code = sixDigits();
  makeToken('enable-email', { userId: req.user.id, codeHash: sha256(code), attempts: 0 }, 15 * 60 * 1000);
  const ok = await sendMail({ to: req.user.email, subject: `Confirm two-step sign-in (${code})`, heading: 'Turn on email codes', intro: 'Enter this code in TuneVault to switch on two-step sign-in with email codes.', code });
  ok ? res.json({ ok: true, emailHint: maskEmail(req.user.email) }) : res.status(502).json({ error: 'Could not send the email — check the SMTP settings' });
});
app.post('/api/account/2fa/email/confirm', requireUser, (req, res) => {
  const t = db.tokens.find((x) => x.type === 'enable-email' && x.userId === req.user.id && x.expires > Date.now());
  if (!t) return res.status(410).json({ error: 'The code expired — start again' });
  if (!safeEqual(sha256(String(req.body?.code || '').replace(/\D/g, '')), t.codeHash)) {
    t.attempts++; if (t.attempts >= 5) dropToken(t); else save();
    return res.status(401).json({ error: 'That code is not right' });
  }
  dropToken(t);
  req.user.twofa = { method: 'email' };
  const codes = freshRecovery(req.user);
  save();
  res.json({ ok: true, recoveryCodes: codes });
});

app.post('/api/account/2fa/totp/start', requireUser, async (req, res) => {
  if (!(await needPassword(req, res))) return;
  const secret = newTotpSecret();
  req.user.pendingTotp = { secret, at: Date.now() };
  save();
  const url = otpauthUrl(secret, req.user.email, db.settings.siteName);
  const qr = await QRCode.toDataURL(url, { margin: 1, width: 240, color: { dark: '#000000', light: '#ffffff' } });
  res.json({ secret, otpauth: url, qr });
});
app.post('/api/account/2fa/totp/confirm', requireUser, (req, res) => {
  const p = req.user.pendingTotp;
  if (!p || Date.now() - p.at > 30 * 60 * 1000) return res.status(410).json({ error: 'Setup expired — start again' });
  const step = verifyTotp(p.secret, req.body?.code, -1, 1);
  if (step < 0) return res.status(401).json({ error: 'That code is not right — check the time on your phone' });
  req.user.twofa = { method: 'totp', secret: p.secret, lastStep: step };
  delete req.user.pendingTotp;
  const codes = freshRecovery(req.user);
  save();
  res.json({ ok: true, recoveryCodes: codes });
});
app.post('/api/account/2fa/disable', requireUser, async (req, res) => {
  if (!(await needPassword(req, res))) return;
  req.user.twofa = { method: 'none' }; req.user.recovery = [];
  save();
  res.json({ ok: true });
});
app.post('/api/account/2fa/recovery', requireUser, async (req, res) => {
  if ((req.user.twofa?.method || 'none') === 'none') return res.status(400).json({ error: 'Two-step sign-in is off' });
  if (!(await needPassword(req, res))) return;
  const codes = freshRecovery(req.user); save();
  res.json({ recoveryCodes: codes });
});

/* ======================================================================
 * LIBRARY
 * ==================================================================== */
const publicSong = ({ lyrics, file, ...s }) => ({ ...s, hasLyrics: !!lyrics, cover: coverFor(s) });

app.get('/api/library', requireUser, (req, res) => {
  const uid = req.user.id;
  res.json({
    songs: db.songs.map(publicSong),
    playlists: db.playlists.filter((p) => p.ownerId === uid),
    plays: db.plays[uid] || {},
    recents: db.recents[uid] || [],
  });
});

/* ---------- upload ---------- */
const upload = multer({ dest: TMP_DIR, limits: { fileSize: 500 * 1024 * 1024, files: 300 } });
const coverUpload = multer({ dest: TMP_DIR, limits: { fileSize: 10 * 1024 * 1024, files: 1 } });
const AUDIO_EXT = new Set(['.mp3', '.m4a', '.aac', '.flac', '.ogg', '.opus', '.wav', '.wma', '.webm', '.aiff', '.mp4']);

function storeCover(data, format) {
  const hash = crypto.createHash('md5').update(data).digest('hex');
  const ext = /png/i.test(format || '') ? '.png' : /webp/i.test(format || '') ? '.webp' : '.jpg';
  const name = hash + ext;
  const p = path.join(COVER_DIR, name);
  if (!fs.existsSync(p)) fs.writeFileSync(p, data);
  return name;
}

function creditsFromTags(c) {
  const out = [];
  const add = (list, role) => (list || []).forEach((n) => String(n).split(/\s*[;/]\s*/).forEach((x) => { x = x.trim(); if (x) out.push({ name: x.slice(0, 80), role }); }));
  if (Array.isArray(c.artists) && c.artists.length > 1) add(c.artists.slice(1), 'Featured artist');
  add(c.writer, 'Songwriter'); add(c.composer, 'Composer'); add(c.lyricist, 'Lyricist');
  add(c.producer, 'Producer'); add(c.mixer, 'Mixing engineer'); add(c.engineer, 'Engineer');
  add(c.arranger, 'Arranger'); add(c.remixer, 'Remixer');
  const seen = new Set();
  return out.filter((x) => { const k = x.role + '|' + x.name.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 30);
}

app.post('/api/upload', requireUser, (req, res, next) => {
  if (!canUpload(req.user)) return res.status(403).json({ error: 'Only admins can upload on this server' });
  next();
}, upload.array('files'), async (req, res) => {
  const added = [], failed = [];
  for (const f of req.files || []) {
    const ext = path.extname(f.originalname || '').toLowerCase();
    try {
      if (!AUDIO_EXT.has(ext)) throw new Error('unsupported file type');
      const meta = await parseFile(f.path);
      const c = meta.common;
      const sid = randomId();
      const fileName = sid + ext;
      fs.renameSync(f.path, path.join(MUSIC_DIR, fileName));
      const pic = selectCover(c.picture);
      const cover = pic && pic.data && pic.data.length ? storeCover(pic.data, pic.format) : null;
      let lyrics = '';
      if (Array.isArray(c.lyrics) && c.lyrics.length) lyrics = c.lyrics.map((l) => (typeof l === 'string' ? l : l?.text || '')).join('\n').trim();
      const s = {
        id: sid,
        title: (c.title || path.basename(f.originalname, ext) || 'Unknown title').trim(),
        artist: (c.artist || 'Unknown artist').trim(),
        album: (c.album || '').trim(),
        albumArtist: (c.albumartist || c.artist || 'Unknown artist').trim(),
        track: c.track?.no || 0, disc: c.disk?.no || 0, year: c.year || null,
        genre: (c.genre && c.genre[0]) || '',
        duration: Math.round(meta.format.duration || 0),
        file: fileName, cover, lyrics,
        credits: creditsFromTags(c),
        uploadedBy: req.user.id, addedAt: Date.now(),
      };
      db.songs.push(s);
      added.push({ id: s.id, title: s.title, artist: s.artist });
    } catch (e) {
      failed.push({ name: f.originalname, error: e.message });
      try { fs.unlinkSync(f.path); } catch {}
    }
  }
  save();
  res.json({ added, failed });
});

/* ---------- stream / cover / download ---------- */
app.get('/api/stream/:id', requireUser, (req, res) => {
  const s = song(req.params.id);
  if (!s) return res.status(404).end();
  res.sendFile(s.file, { root: MUSIC_DIR, acceptRanges: true, cacheControl: false }, (err) => {
    if (err && !res.headersSent) res.status(err.status || 500).end();
  });
});

function coverFor(s) {
  if (s.cover) return s.cover;
  const twin = db.songs.find((o) => o.cover && o.album && o.album === s.album && o.albumArtist === s.albumArtist);
  return twin ? twin.cover : null;
}
app.get('/api/cover/:id', requireUser, (req, res) => {
  const s = song(req.params.id);
  const c = s && coverFor(s);
  if (!c) return res.status(404).end();
  res.setHeader('Cache-Control', 'private, max-age=2592000');
  res.sendFile(c, { root: COVER_DIR }, (err) => { if (err && !res.headersSent) res.status(404).end(); });
});

const safeName = (t) => t.replace(/[\\/:*?"<>|]+/g, '_').slice(0, 120);
app.get('/api/download/:id', requireUser, (req, res) => {
  const s = song(req.params.id);
  if (!s) return res.status(404).end();
  res.download(path.join(MUSIC_DIR, s.file), safeName(`${s.artist} - ${s.title}`) + path.extname(s.file));
});

/* ---------- edit songs: lyrics for everyone, details + credits for admins ---------- */
const ADMIN_FIELDS = ['title', 'artist', 'album', 'albumArtist', 'genre'];
app.patch('/api/songs/:id', requireUser, (req, res) => {
  const s = song(req.params.id);
  if (!s) return res.status(404).json({ error: 'not found' });
  const b = req.body || {};
  const wantsAdmin = ADMIN_FIELDS.some((k) => b[k] !== undefined) || ['year', 'track', 'disc', 'credits'].some((k) => b[k] !== undefined);
  if (wantsAdmin && req.user.role !== 'admin') return res.status(403).json({ error: 'Only admins can edit song details and credits' });
  for (const k of ADMIN_FIELDS) if (typeof b[k] === 'string') s[k] = b[k].trim().slice(0, 200);
  if (!s.title) s.title = 'Unknown title';
  if (!s.artist) s.artist = 'Unknown artist';
  if (b.year !== undefined) s.year = parseInt(b.year, 10) || null;
  if (b.track !== undefined) s.track = parseInt(b.track, 10) || 0;
  if (b.disc !== undefined) s.disc = parseInt(b.disc, 10) || 0;
  if (Array.isArray(b.credits)) {
    s.credits = b.credits
      .map((c) => ({ name: String(c?.name || '').trim().slice(0, 80), role: CREDIT_ROLES.includes(c?.role) ? c.role : 'Other' }))
      .filter((c) => c.name).slice(0, 30);
  }
  if (typeof b.lyrics === 'string') s.lyrics = b.lyrics.slice(0, 50000);
  s.updatedAt = Date.now();
  save();
  res.json(publicSong(s));
});

app.post('/api/songs/:id/cover', requireAdmin, coverUpload.single('cover'), (req, res) => {
  const s = song(req.params.id);
  const f = req.file;
  const cleanup = () => { if (f) try { fs.unlinkSync(f.path); } catch {} };
  if (!s) { cleanup(); return res.status(404).json({ error: 'not found' }); }
  if (!f || !/^image\/(jpeg|png|webp)$/.test(f.mimetype)) { cleanup(); return res.status(400).json({ error: 'Choose a JPG, PNG or WebP image' }); }
  const name = storeCover(fs.readFileSync(f.path), f.mimetype);
  cleanup();
  const targets = req.body.applyToAlbum === '1' && s.album
    ? db.songs.filter((o) => o.album === s.album && o.albumArtist === s.albumArtist) : [s];
  for (const t of targets) { t.cover = name; t.updatedAt = Date.now(); }
  save();
  res.json({ cover: name, updated: targets.length });
});

app.delete('/api/songs/:id', requireUser, (req, res) => {
  const i = db.songs.findIndex((s) => s.id === req.params.id);
  if (i === -1) return res.status(404).json({ error: 'not found' });
  const s0 = db.songs[i];
  if (req.user.role !== 'admin' && s0.uploadedBy !== req.user.id) return res.status(403).json({ error: 'Only admins or the person who uploaded it can delete this song' });
  const [s] = db.songs.splice(i, 1);
  try { fs.unlinkSync(path.join(MUSIC_DIR, s.file)); } catch {}
  if (s.cover && !db.songs.some((o) => o.cover === s.cover)) { try { fs.unlinkSync(path.join(COVER_DIR, s.cover)); } catch {} }
  for (const p of db.playlists) p.songIds = p.songIds.filter((x) => x !== s.id);
  for (const uid in db.plays) delete db.plays[uid][s.id];
  for (const uid in db.recents) db.recents[uid] = db.recents[uid].filter((x) => x !== s.id);
  save();
  res.json({ ok: true });
});

/* ---------- playlists (owned by the signed-in user) ---------- */
const ownedPlaylist = (req) => db.playlists.find((x) => x.id === req.params.id && x.ownerId === req.user.id);

app.post('/api/playlists', requireUser, (req, res) => {
  const ids = Array.isArray(req.body?.songIds) ? req.body.songIds.filter((x) => song(x)).slice(0, 2000) : [];
  const p = { id: randomId(), ownerId: req.user.id, name: String(req.body?.name || 'New playlist').trim().slice(0, 100) || 'New playlist', songIds: ids, createdAt: Date.now() };
  db.playlists.push(p); save();
  res.json(p);
});
app.put('/api/playlists/:id', requireUser, (req, res) => {
  const p = ownedPlaylist(req);
  if (!p) return res.status(404).json({ error: 'not found' });
  if (typeof req.body.name === 'string' && req.body.name.trim()) p.name = req.body.name.trim().slice(0, 100);
  if (Array.isArray(req.body.songIds)) p.songIds = req.body.songIds.filter((x) => song(x));
  save();
  res.json(p);
});
app.delete('/api/playlists/:id', requireUser, (req, res) => {
  const before = db.playlists.length;
  db.playlists = db.playlists.filter((x) => !(x.id === req.params.id && x.ownerId === req.user.id));
  if (db.playlists.length === before) return res.status(404).json({ error: 'not found' });
  save();
  res.json({ ok: true });
});
app.post('/api/playlists/:id/songs', requireUser, (req, res) => {
  const p = ownedPlaylist(req);
  if (!p) return res.status(404).json({ error: 'not found' });
  const sid = req.body?.songId;
  if (!song(sid)) return res.status(400).json({ error: 'bad song id' });
  if (!p.songIds.includes(sid)) p.songIds.push(sid);
  save();
  res.json(p);
});
app.delete('/api/playlists/:id/songs/:songId', requireUser, (req, res) => {
  const p = ownedPlaylist(req);
  if (!p) return res.status(404).json({ error: 'not found' });
  p.songIds = p.songIds.filter((x) => x !== req.params.songId);
  save();
  res.json(p);
});

/* ---------- play counts + recently played ---------- */
app.post('/api/played/:id', requireUser, (req, res) => {
  const uid = req.user.id, sid = req.params.id;
  if (song(sid)) {
    (db.plays[uid] = db.plays[uid] || {})[sid] = (db.plays[uid][sid] || 0) + 1;
    const r = (db.recents[uid] = (db.recents[uid] || []).filter((x) => x !== sid));
    r.unshift(sid);
    if (r.length > 200) r.length = 200;
    save();
  }
  res.json({ ok: true });
});

/* ---------- lyrics (+ optional Genius lookup) ---------- */
app.get('/api/lyrics/:id', requireUser, async (req, res) => {
  const s = song(req.params.id);
  if (!s) return res.status(404).json({ error: 'not found' });
  const out = { lyrics: s.lyrics || '', genius: null };
  if (GENIUS_TOKEN) {
    try {
      const q = encodeURIComponent(`${s.artist} ${s.title}`.trim());
      const r = await fetch(`https://api.genius.com/search?q=${q}`, { headers: { Authorization: `Bearer ${GENIUS_TOKEN}` }, signal: AbortSignal.timeout(6000) });
      if (r.ok) {
        const hit = (await r.json())?.response?.hits?.find((h) => h.type === 'song')?.result;
        if (hit) out.genius = { title: hit.full_title, url: hit.url, thumb: hit.song_art_image_thumbnail_url || null };
      }
    } catch { /* Genius unreachable — embedded lyrics still returned */ }
  }
  res.json(out);
});

/* ======================================================================
 * ADMIN
 * ==================================================================== */
function dirSize(dir) {
  let n = 0;
  for (const f of fs.readdirSync(dir)) { try { n += fs.statSync(path.join(dir, f)).size; } catch {} }
  return n;
}
app.get('/api/admin/overview', requireAdmin, (req, res) => {
  let free = null, total = null;
  try { const st = fs.statfsSync(DATA_DIR); free = st.bavail * st.bsize; total = st.blocks * st.bsize; } catch {}
  const albums = new Set(db.songs.filter((s) => s.album).map((s) => s.albumArtist + '\u0001' + s.album));
  const artists = new Set(db.songs.map((s) => s.artist));
  const plays = Object.values(db.plays).reduce((t, m) => t + Object.values(m).reduce((a, b) => a + b, 0), 0);
  const week = Date.now() - 7 * 864e5;
  res.json({
    version: VERSION, node: process.version, uptime: process.uptime(), platform: `${os.type()} ${os.release()}`,
    supervised: updater.isSupervised(),
    counts: {
      users: db.users.length, admins: activeAdmins().length, songs: db.songs.length, albums: albums.size, artists: artists.size,
      playlists: db.playlists.length, plays, activeWeek: db.users.filter((u) => (u.lastLoginAt || 0) > week || Object.values(db.sessions).some((s) => s.userId === u.id && s.lastSeen > week)).length,
      legacyProfiles: db.legacyProfiles.length, addedWeek: db.songs.filter((s) => (s.addedAt || 0) > week).length,
    },
    storage: { music: dirSize(MUSIC_DIR), covers: dirSize(COVER_DIR), free, total },
    smtp: { configured: mailer.configured, describe: mailer.describe },
    genius: !!GENIUS_TOKEN, appUrl: APP_URL || null,
    settings: db.settings,
    updateLog: db.updateLog.slice(0, 10),
  });
});

app.get('/api/admin/users', requireAdmin, (req, res) => {
  purgeTokens();
  const sessionsBy = {};
  for (const s of Object.values(db.sessions)) {
    const e = (sessionsBy[s.userId] = sessionsBy[s.userId] || { n: 0, last: 0 });
    e.n++; e.last = Math.max(e.last, s.lastSeen);
  }
  res.json({
    users: db.users.map((u) => ({
      ...pubUser(u, true),
      sessions: sessionsBy[u.id]?.n || 0, lastSeen: sessionsBy[u.id]?.last || u.lastLoginAt || null,
      plays: Object.values(db.plays[u.id] || {}).reduce((a, b) => a + b, 0),
      uploads: db.songs.filter((s) => s.uploadedBy === u.id).length,
      playlists: db.playlists.filter((p) => p.ownerId === u.id).length,
    })),
    invites: db.tokens.filter((t) => t.type === 'invite').map((t) => ({
      id: t.id, email: t.email, role: t.role, expires: t.expires, createdAt: t.createdAt,
      profile: t.claimProfileId ? db.legacyProfiles.find((p) => p.id === t.claimProfileId)?.name || null : null,
    })),
    legacyProfiles: db.legacyProfiles.map((p) => ({
      ...p, playlists: db.playlists.filter((x) => x.ownerId === p.id).length,
      plays: Object.values(db.plays[p.id] || {}).reduce((a, b) => a + b, 0),
    })),
    smtp: mailer.configured,
  });
});

app.post('/api/admin/invite', requireAdmin, async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  if (!validEmail(email)) return res.status(400).json({ error: 'Enter a valid email address' });
  if (userByEmail(email)) return res.status(409).json({ error: 'There is already an account with this email' });
  const claim = req.body?.claimProfileId && db.legacyProfiles.some((p) => p.id === req.body.claimProfileId) ? req.body.claimProfileId : null;
  db.tokens = db.tokens.filter((t) => !(t.type === 'invite' && t.email === email));
  const tok = makeToken('invite', { email, role: req.body?.role === 'admin' ? 'admin' : 'user', claimProfileId: claim, invitedBy: req.user.id }, 7 * 864e5);
  const link = `${baseUrl(req)}/#/invite/${tok}`;
  let emailed = false;
  if (mailer.configured) {
    emailed = await sendMail({
      to: email, subject: `${req.user.name} invited you to ${db.settings.siteName}`,
      heading: "You're invited", intro: `${req.user.name} invited you to listen on ${db.settings.siteName}, your family's private music library. Tap the button to create your account — the invite works for 7 days.`,
      button: { label: 'Create my account', url: link },
    });
  }
  res.json({ link, emailed });
});
app.delete('/api/admin/invites/:id', requireAdmin, (req, res) => {
  db.tokens = db.tokens.filter((t) => !(t.type === 'invite' && t.id === req.params.id));
  save();
  res.json({ ok: true });
});

function targetUser(req, res) {
  const u = userById(req.params.id);
  if (!u) { res.status(404).json({ error: 'User not found' }); return null; }
  return u;
}
app.patch('/api/admin/users/:id', requireAdmin, (req, res) => {
  const u = targetUser(req, res); if (!u) return;
  const b = req.body || {};
  const losesAdmin = (b.role && b.role !== 'admin' && u.role === 'admin') || (b.disabled === true && u.role === 'admin' && !u.disabled);
  if (losesAdmin && activeAdmins().length <= 1) return res.status(400).json({ error: 'There must always be at least one admin' });
  if (b.disabled === true && u.id === req.user.id) return res.status(400).json({ error: "You can't disable your own account" });
  if (b.role === 'admin' || b.role === 'user') u.role = b.role;
  if (typeof b.disabled === 'boolean') { u.disabled = b.disabled; if (b.disabled) killSessions(u.id); }
  if (b.name !== undefined && cleanName(b.name)) u.name = cleanName(b.name);
  if (b.emailVerified === true) u.emailVerified = true;
  save();
  res.json({ user: pubUser(u, true) });
});
app.post('/api/admin/users/:id/reset-2fa', requireAdmin, (req, res) => {
  const u = targetUser(req, res); if (!u) return;
  u.twofa = { method: 'none' }; u.recovery = []; save();
  res.json({ ok: true });
});
app.post('/api/admin/users/:id/password-reset', requireAdmin, async (req, res) => {
  const u = targetUser(req, res); if (!u) return;
  db.tokens = db.tokens.filter((t) => !(t.type === 'reset' && t.userId === u.id));
  const tok = makeToken('reset', { userId: u.id }, 24 * 3600 * 1000);
  const link = `${baseUrl(req)}/#/reset/${tok}`;
  const emailed = mailer.configured && await sendMail({
    to: u.email, subject: `Reset your ${db.settings.siteName} password`, heading: 'Reset your password',
    intro: `An admin started a password reset for you. Tap the button to choose a new password — the link works for 24 hours.`,
    button: { label: 'Choose a new password', url: link },
  });
  res.json({ link, emailed: !!emailed });
});
app.post('/api/admin/users/:id/signout', requireAdmin, (req, res) => {
  const u = targetUser(req, res); if (!u) return;
  killSessions(u.id, u.id === req.user.id ? req.sessionKey : null);
  res.json({ ok: true });
});
app.delete('/api/admin/users/:id', requireAdmin, (req, res) => {
  const u = targetUser(req, res); if (!u) return;
  if (u.id === req.user.id) return res.status(400).json({ error: "You can't delete your own account here" });
  if (u.role === 'admin' && activeAdmins().length <= 1) return res.status(400).json({ error: 'There must always be at least one admin' });
  db.users = db.users.filter((x) => x !== u);
  db.playlists = db.playlists.filter((p) => p.ownerId !== u.id);
  delete db.plays[u.id]; delete db.recents[u.id];
  killSessions(u.id);
  db.tokens = db.tokens.filter((t) => t.userId !== u.id);
  save();
  res.json({ ok: true });
});
app.delete('/api/admin/legacy/:id', requireAdmin, (req, res) => {
  const p = db.legacyProfiles.find((x) => x.id === req.params.id);
  if (!p) return res.status(404).json({ error: 'not found' });
  db.legacyProfiles = db.legacyProfiles.filter((x) => x !== p);
  db.playlists = db.playlists.filter((x) => x.ownerId !== p.id);
  delete db.plays[p.id]; delete db.recents[p.id];
  save();
  res.json({ ok: true });
});

app.patch('/api/admin/settings', requireAdmin, (req, res) => {
  const b = req.body || {};
  if (typeof b.allowSignup === 'boolean') db.settings.allowSignup = b.allowSignup;
  if (['everyone', 'admins'].includes(b.uploadRole)) db.settings.uploadRole = b.uploadRole;
  if (typeof b.siteName === 'string' && b.siteName.trim()) db.settings.siteName = b.siteName.trim().slice(0, 40);
  save();
  res.json({ settings: db.settings });
});

app.post('/api/admin/test-email', requireAdmin, async (req, res) => {
  if (!mailer.configured) return res.status(400).json({ error: 'SMTP is not configured in .env' });
  try {
    await mailer.verify();
    await mailer.send({ to: req.user.email, subject: `${db.settings.siteName} test email`, heading: 'Email works', intro: 'If you can read this, TuneVault can send verification codes, invites and password resets.', siteName: db.settings.siteName });
    res.json({ ok: true, to: req.user.email });
  } catch (e) { res.status(502).json({ error: e.message }); }
});

/* ---------- updates ---------- */
app.get('/api/admin/update', requireAdmin, async (req, res) => {
  try {
    const info = await updater.check(req.query.force === '1');
    res.json({ ...info, updateAvailable: !!info.latest && isNewer(info.latest, info.current), supervised: updater.isSupervised(), status: updater.status });
  } catch (e) {
    res.status(502).json({ error: e.message, current: VERSION, status: updater.status });
  }
});
app.post('/api/admin/update', requireAdmin, async (req, res) => {
  try { res.json(await updater.apply()); } catch (e) { res.status(400).json({ error: e.message }); }
});
app.get('/api/admin/update/status', requireAdmin, (req, res) => res.json({ ...updater.status, version: VERSION }));

/* ---------- static frontend ---------- */
app.use('/api', (req, res) => res.status(404).json({ error: 'not found' }));
app.use(express.static(path.join(__dirname, 'public'), {
  setHeaders(res, p) { if (/\.(js|css|html)$/.test(p) || p.endsWith('manifest.json')) res.setHeader('Cache-Control', 'no-cache'); },
}));
app.get(/^\/(?!api\/).*/, (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));

/* ---------- go ---------- */
app.listen(PORT, '0.0.0.0', () => {
  let lan = null;
  for (const list of Object.values(os.networkInterfaces())) for (const n of list || []) if (n.family === 'IPv4' && !n.internal) lan = lan || n.address;
  console.log(`\n  TuneVault ${VERSION} is running`);
  console.log('  ────────────────────────────────────────');
  console.log(`  This computer:   http://localhost:${PORT}`);
  if (lan) console.log(`  Network:         http://${lan}:${PORT}`);
  if (APP_URL) console.log(`  Public URL:      ${APP_URL}`);
  console.log(`  Library folder:  ${DATA_DIR}`);
  console.log(`  Email (SMTP):    ${mailer.describe}`);
  console.log(`  Genius lookup:   ${GENIUS_TOKEN ? 'enabled' : 'off'}`);
  console.log(`  Accounts:        ${db.users.length} user(s)${db.legacyProfiles.length ? `, ${db.legacyProfiles.length} old profile(s) waiting to be assigned` : ''}`);
  if (needsSetup()) {
    console.log('\n  ▶ First-time setup: open TuneVault in your browser and create the admin account.');
    console.log(env.PASSWORD ? '    You will be asked for your old TuneVault password (PASSWORD in .env) to prove it is you.'
      : `    Setup code: ${setupCode}   (also saved in ${SETUP_FILE})`);
  }
  console.log('');
});
