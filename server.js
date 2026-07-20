/* TuneVault — self-hosted personal music server
 * One codebase: password-protected web app + installable PWA ("app") for Android/iOS.
 * Node >= 18. Run:  node server.js
 */
import express from 'express';
import multer from 'multer';
import { parseFile, selectCover } from 'music-metadata';
import fs from 'fs';
import path from 'path';
import os from 'os';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/* ---------- config (.env) ---------- */
function loadEnv() {
  const p = path.join(__dirname, '.env');
  if (!fs.existsSync(p)) return;
  for (const line of fs.readFileSync(p, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (m && !(m[1] in process.env)) {
      process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
    }
  }
}
loadEnv();

const PORT = parseInt(process.env.PORT || '3000', 10);
const PASSWORD = process.env.PASSWORD || '';
const GENIUS_TOKEN = process.env.GENIUS_TOKEN || '';
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const MUSIC_DIR = path.join(DATA_DIR, 'music');
const COVER_DIR = path.join(DATA_DIR, 'covers');
const TMP_DIR = path.join(DATA_DIR, 'tmp');
const DB_FILE = path.join(DATA_DIR, 'library.json');

if (!PASSWORD) {
  console.error('\n  No password set. Create a file named ".env" next to server.js containing:\n\n      PASSWORD=your-secret-password\n');
  process.exit(1);
}
for (const d of [DATA_DIR, MUSIC_DIR, COVER_DIR, TMP_DIR]) fs.mkdirSync(d, { recursive: true });

/* ---------- tiny JSON database ---------- */
const db = { songs: [], profiles: [], playlists: [], plays: {}, recents: {}, sessions: {} };
try {
  if (fs.existsSync(DB_FILE)) Object.assign(db, JSON.parse(fs.readFileSync(DB_FILE, 'utf8')));
} catch (e) { console.error('Could not read library.json:', e.message); }

/* profile colors used for auto-assigned defaults */
const PROFILE_COLORS = ['#ff2d55', '#5e5ce6', '#30d158', '#ff9f0a', '#64d2ff', '#bf5af2', '#ff6482', '#ffd60a', '#0ac2b8', '#ff8f4d'];
const pickColor = (i) => PROFILE_COLORS[i % PROFILE_COLORS.length];
const hashPin = (pin, salt) => crypto.createHash('sha256').update(salt + ':' + pin).digest('hex');
function setPin(p, pin) { p.pinSalt = crypto.randomBytes(6).toString('hex'); p.pinHash = hashPin(pin, p.pinSalt); }
function verifyPin(p, pin) {
  if (!p.pinHash) return true;
  const a = Buffer.from(hashPin(String(pin), p.pinSalt)), b = Buffer.from(p.pinHash);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
const pubProfile = (p) => ({ id: p.id, name: p.name, color: p.color, emoji: p.emoji || '', hasPin: !!p.pinHash });

/* migrate an old single-user library into the profile model (runs once) */
function migrateProfiles() {
  if (!Array.isArray(db.profiles)) db.profiles = [];
  if (!db.recents || typeof db.recents !== 'object' || Array.isArray(db.recents)) db.recents = {};
  if (!db.plays || typeof db.plays !== 'object' || Array.isArray(db.plays)) db.plays = {};

  const playsValues = Object.values(db.plays);
  const playsIsFlat = playsValues.length > 0 && playsValues.every((v) => typeof v === 'number');
  const orphanPlaylists = db.playlists.filter((p) => !p.profileId);

  if (!db.profiles.length) {
    const def = { id: id(), name: 'Me', color: pickColor(0), emoji: '🎧', pinSalt: null, pinHash: null, createdAt: Date.now() };
    db.profiles.push(def);
    for (const p of orphanPlaylists) p.profileId = def.id;
    db.plays = playsIsFlat ? { [def.id]: db.plays } : { [def.id]: {} };
  } else {
    const home = db.profiles[0].id;
    for (const p of orphanPlaylists) p.profileId = home;
    if (playsIsFlat) db.plays = { [home]: db.plays };
  }
  for (const pr of db.profiles) {
    if (!db.plays[pr.id]) db.plays[pr.id] = {};
    if (!Array.isArray(db.recents[pr.id])) db.recents[pr.id] = [];
  }
  save(true);
}

let saveTimer = null;
function save(now = false) {
  if (saveTimer) clearTimeout(saveTimer);
  const write = () => {
    saveTimer = null;
    const tmp = DB_FILE + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(db, null, 1));
    fs.renameSync(tmp, DB_FILE);
  };
  if (now) write(); else saveTimer = setTimeout(write, 400);
}

const id = (n = 8) => crypto.randomBytes(n).toString('hex');
const song = (sid) => db.songs.find((s) => s.id === sid);

migrateProfiles(); // now that id() and save() exist

/* ---------- app ---------- */
const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '2mb' }));

/* cookies */
function getCookies(req) {
  const out = {};
  (req.headers.cookie || '').split(';').forEach((c) => {
    const i = c.indexOf('=');
    if (i > -1) out[c.slice(0, i).trim()] = decodeURIComponent(c.slice(i + 1).trim());
  });
  return out;
}
const SESSION_AGE = 1000 * 60 * 60 * 24 * 180; // 180 days
function authed(req) {
  const t = getCookies(req).tv_session;
  if (!t || !db.sessions[t]) return false;
  if (Date.now() - db.sessions[t] > SESSION_AGE) { delete db.sessions[t]; save(); return false; }
  return true;
}
function requireAuth(req, res, next) {
  if (authed(req)) return next();
  res.status(401).json({ error: 'unauthorized' });
}

/* which family member is this request acting as */
function currentProfile(req) {
  if (!authed(req)) return null;
  const pid = getCookies(req).tv_profile;
  return db.profiles.find((p) => p.id === pid) || null;
}
function setProfileCookie(req, res, pid) {
  const secure = req.secure ? '; Secure' : '';
  res.setHeader('Set-Cookie', `tv_profile=${pid}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_AGE / 1000}${secure}`);
}
function clearProfileCookie(res) {
  res.setHeader('Set-Cookie', 'tv_profile=; Path=/; HttpOnly; Max-Age=0');
}
/* household must be unlocked AND a profile chosen */
function requireProfile(req, res, next) {
  if (!authed(req)) return res.status(401).json({ error: 'unauthorized' });
  const p = currentProfile(req);
  if (!p) return res.status(428).json({ error: 'no profile selected' });
  req.profile = p;
  next();
}

/* login rate limiting */
const attempts = new Map();
function tooMany(ip) {
  const a = attempts.get(ip);
  if (!a) return false;
  if (Date.now() - a.ts > 15 * 60 * 1000) { attempts.delete(ip); return false; }
  return a.n >= 10;
}

app.post('/api/login', (req, res) => {
  const ip = req.ip || 'x';
  if (tooMany(ip)) return res.status(429).json({ error: 'Too many attempts. Try again in 15 minutes.' });
  const given = String(req.body?.password || '');
  const a = Buffer.from(given), b = Buffer.from(PASSWORD);
  const ok = a.length === b.length && crypto.timingSafeEqual(a, b);
  if (!ok) {
    const cur = attempts.get(ip) || { n: 0, ts: Date.now() };
    cur.n++; cur.ts = Date.now(); attempts.set(ip, cur);
    return res.status(401).json({ error: 'Wrong password' });
  }
  attempts.delete(ip);
  const token = id(24);
  db.sessions[token] = Date.now(); save();
  const secure = req.secure ? '; Secure' : '';
  res.setHeader('Set-Cookie', `tv_session=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_AGE / 1000}${secure}`);
  res.json({ ok: true });
});

app.post('/api/logout', (req, res) => {
  const t = getCookies(req).tv_session;
  if (t) { delete db.sessions[t]; save(); }
  res.setHeader('Set-Cookie', 'tv_session=; Path=/; HttpOnly; Max-Age=0');
  res.json({ ok: true });
});

app.get('/api/me', (req, res) => {
  if (!authed(req)) return res.status(401).json({ error: 'unauthorized' });
  const p = currentProfile(req);
  res.json({ ok: true, genius: !!GENIUS_TOKEN, profile: p ? pubProfile(p) : null });
});

/* ---------- profiles (household-gated) ---------- */
app.get('/api/profiles', requireAuth, (req, res) => {
  res.json({ profiles: db.profiles.map(pubProfile) });
});

function sanitizeEmoji(v) {
  const s = String(v || '').trim();
  // keep it short; a single emoji/grapheme is ~1-4 code points
  return [...s].slice(0, 4).join('');
}
function sanitizeColor(v) {
  return /^#[0-9a-fA-F]{6}$/.test(String(v || '')) ? String(v) : null;
}

app.post('/api/profiles', requireAuth, (req, res) => {
  const name = String(req.body?.name || '').trim().slice(0, 40);
  if (!name) return res.status(400).json({ error: 'Name required' });
  if (db.profiles.length >= 12) return res.status(400).json({ error: 'Profile limit reached (12)' });
  const p = {
    id: id(), name,
    color: sanitizeColor(req.body?.color) || pickColor(db.profiles.length),
    emoji: sanitizeEmoji(req.body?.emoji), pinSalt: null, pinHash: null, createdAt: Date.now(),
  };
  const pin = String(req.body?.pin || '');
  if (pin) { if (!/^\d{4,8}$/.test(pin)) return res.status(400).json({ error: 'PIN must be 4–8 digits' }); setPin(p, pin); }
  db.profiles.push(p);
  db.plays[p.id] = {}; db.recents[p.id] = [];
  save();
  res.json(pubProfile(p));
});

app.patch('/api/profiles/:id', requireAuth, (req, res) => {
  const p = db.profiles.find((x) => x.id === req.params.id);
  if (!p) return res.status(404).json({ error: 'not found' });
  if (typeof req.body.name === 'string' && req.body.name.trim()) p.name = req.body.name.trim().slice(0, 40);
  const col = sanitizeColor(req.body.color); if (col) p.color = col;
  if (req.body.emoji !== undefined) p.emoji = sanitizeEmoji(req.body.emoji);
  if (req.body.pin !== undefined) {
    const pin = String(req.body.pin || '');
    if (!pin) { p.pinSalt = null; p.pinHash = null; }            // clear PIN
    else if (/^\d{4,8}$/.test(pin)) setPin(p, pin);
    else return res.status(400).json({ error: 'PIN must be 4–8 digits' });
  }
  save();
  res.json(pubProfile(p));
});

app.delete('/api/profiles/:id', requireAuth, (req, res) => {
  if (db.profiles.length <= 1) return res.status(400).json({ error: 'At least one profile is required' });
  const i = db.profiles.findIndex((x) => x.id === req.params.id);
  if (i === -1) return res.status(404).json({ error: 'not found' });
  const [p] = db.profiles.splice(i, 1);
  db.playlists = db.playlists.filter((pl) => pl.profileId !== p.id);
  delete db.plays[p.id]; delete db.recents[p.id];
  if (getCookies(req).tv_profile === p.id) clearProfileCookie(res);
  save();
  res.json({ ok: true });
});

app.post('/api/profiles/:id/select', requireAuth, (req, res) => {
  const p = db.profiles.find((x) => x.id === req.params.id);
  if (!p) return res.status(404).json({ error: 'not found' });
  if (p.pinHash && !verifyPin(p, String(req.body?.pin || ''))) return res.status(401).json({ error: 'Wrong PIN' });
  setProfileCookie(req, res, p.id);
  res.json(pubProfile(p));
});

app.post('/api/profile/exit', requireAuth, (req, res) => {
  clearProfileCookie(res);
  res.json({ ok: true });
});

/* ---------- library (scoped to the active profile) ---------- */
app.get('/api/library', requireProfile, (req, res) => {
  const pid = req.profile.id;
  res.json({
    songs: db.songs.map(({ lyrics, ...s }) => ({ ...s, hasLyrics: !!lyrics })),
    playlists: db.playlists.filter((p) => p.profileId === pid),
    plays: db.plays[pid] || {},
    recents: db.recents[pid] || [],
    profile: pubProfile(req.profile),
  });
});

/* ---------- upload ---------- */
const upload = multer({
  dest: TMP_DIR,
  limits: { fileSize: 500 * 1024 * 1024, files: 300 },
});
const AUDIO_EXT = new Set(['.mp3', '.m4a', '.aac', '.flac', '.ogg', '.opus', '.wav', '.wma', '.webm', '.aiff', '.mp4']);

app.post('/api/upload', requireAuth, upload.array('files'), async (req, res) => {
  const added = [], failed = [];
  for (const f of req.files || []) {
    const ext = path.extname(f.originalname || '').toLowerCase();
    try {
      if (!AUDIO_EXT.has(ext)) throw new Error('unsupported file type');
      const meta = await parseFile(f.path);
      const c = meta.common;
      const sid = id();
      const fileName = sid + ext;
      fs.renameSync(f.path, path.join(MUSIC_DIR, fileName));

      /* cover art */
      let cover = null;
      const pic = selectCover(c.picture);
      if (pic && pic.data && pic.data.length) {
        const hash = crypto.createHash('md5').update(pic.data).digest('hex');
        const cext = /png/i.test(pic.format || '') ? '.png' : '.jpg';
        cover = hash + cext;
        const cpath = path.join(COVER_DIR, cover);
        if (!fs.existsSync(cpath)) fs.writeFileSync(cpath, pic.data);
      }

      let lyrics = '';
      if (Array.isArray(c.lyrics) && c.lyrics.length) {
        lyrics = c.lyrics.map((l) => (typeof l === 'string' ? l : l?.text || '')).join('\n').trim();
      }

      const s = {
        id: sid,
        title: (c.title || path.basename(f.originalname, ext) || 'Unknown title').trim(),
        artist: (c.artist || 'Unknown artist').trim(),
        album: (c.album || '').trim(),
        albumArtist: (c.albumartist || c.artist || 'Unknown artist').trim(),
        track: c.track?.no || 0,
        disc: c.disk?.no || 0,
        year: c.year || null,
        genre: (c.genre && c.genre[0]) || '',
        duration: Math.round(meta.format.duration || 0),
        file: fileName,
        cover,
        lyrics,
        addedAt: Date.now(),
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
app.get('/api/stream/:id', requireAuth, (req, res) => {
  const s = song(req.params.id);
  if (!s) return res.status(404).end();
  res.sendFile(s.file, { root: MUSIC_DIR, acceptRanges: true, cacheControl: false }, (err) => {
    if (err && !res.headersSent) res.status(err.status || 500).end();
  });
});

function coverFor(s) {
  if (s.cover) return s.cover;
  const twin = db.songs.find(
    (o) => o.cover && o.album && o.album === s.album && o.albumArtist === s.albumArtist
  );
  return twin ? twin.cover : null;
}

app.get('/api/cover/:id', requireAuth, (req, res) => {
  const s = song(req.params.id);
  const c = s && coverFor(s);
  if (!c) return res.status(404).end();
  res.setHeader('Cache-Control', 'public, max-age=604800');
  res.sendFile(c, { root: COVER_DIR }, (err) => { if (err && !res.headersSent) res.status(404).end(); });
});

const safeName = (t) => t.replace(/[\\/:*?"<>|]+/g, '_').slice(0, 120);

app.get('/api/download/:id', requireAuth, (req, res) => {
  const s = song(req.params.id);
  if (!s) return res.status(404).end();
  const ext = path.extname(s.file);
  res.download(path.join(MUSIC_DIR, s.file), safeName(`${s.artist} - ${s.title}`) + ext);
});

/* ---------- edit / delete songs ---------- */
app.patch('/api/songs/:id', requireAuth, (req, res) => {
  const s = song(req.params.id);
  if (!s) return res.status(404).json({ error: 'not found' });
  for (const k of ['title', 'artist', 'album', 'albumArtist', 'genre', 'lyrics']) {
    if (typeof req.body[k] === 'string') s[k] = req.body[k].trim();
  }
  if (req.body.year !== undefined) s.year = parseInt(req.body.year, 10) || null;
  if (req.body.track !== undefined) s.track = parseInt(req.body.track, 10) || 0;
  save();
  const { lyrics, ...rest } = s;
  res.json({ ...rest, hasLyrics: !!lyrics });
});

app.delete('/api/songs/:id', requireAuth, (req, res) => {
  const i = db.songs.findIndex((s) => s.id === req.params.id);
  if (i === -1) return res.status(404).json({ error: 'not found' });
  const [s] = db.songs.splice(i, 1);
  try { fs.unlinkSync(path.join(MUSIC_DIR, s.file)); } catch {}
  if (s.cover && !db.songs.some((o) => o.cover === s.cover)) {
    try { fs.unlinkSync(path.join(COVER_DIR, s.cover)); } catch {}
  }
  for (const p of db.playlists) p.songIds = p.songIds.filter((x) => x !== s.id);
  for (const pid in db.plays) delete db.plays[pid][s.id];
  for (const pid in db.recents) db.recents[pid] = db.recents[pid].filter((x) => x !== s.id);
  save();
  res.json({ ok: true });
});

/* ---------- playlists (owned by the active profile) ---------- */
const ownedPlaylist = (req) => db.playlists.find((x) => x.id === req.params.id && x.profileId === req.profile.id);

app.post('/api/playlists', requireProfile, (req, res) => {
  const p = { id: id(), profileId: req.profile.id, name: String(req.body?.name || 'New playlist').trim() || 'New playlist', songIds: [], createdAt: Date.now() };
  db.playlists.push(p); save();
  res.json(p);
});

app.put('/api/playlists/:id', requireProfile, (req, res) => {
  const p = ownedPlaylist(req);
  if (!p) return res.status(404).json({ error: 'not found' });
  if (typeof req.body.name === 'string' && req.body.name.trim()) p.name = req.body.name.trim();
  if (Array.isArray(req.body.songIds)) p.songIds = req.body.songIds.filter((x) => song(x));
  save();
  res.json(p);
});

app.delete('/api/playlists/:id', requireProfile, (req, res) => {
  const before = db.playlists.length;
  db.playlists = db.playlists.filter((x) => !(x.id === req.params.id && x.profileId === req.profile.id));
  if (db.playlists.length === before) return res.status(404).json({ error: 'not found' });
  save();
  res.json({ ok: true });
});

app.post('/api/playlists/:id/songs', requireProfile, (req, res) => {
  const p = ownedPlaylist(req);
  if (!p) return res.status(404).json({ error: 'not found' });
  const sid = req.body?.songId;
  if (!song(sid)) return res.status(400).json({ error: 'bad song id' });
  if (!p.songIds.includes(sid)) p.songIds.push(sid);
  save();
  res.json(p);
});

app.delete('/api/playlists/:id/songs/:songId', requireProfile, (req, res) => {
  const p = ownedPlaylist(req);
  if (!p) return res.status(404).json({ error: 'not found' });
  p.songIds = p.songIds.filter((x) => x !== req.params.songId);
  save();
  res.json(p);
});

/* ---------- play counts + recently played (per profile) ---------- */
app.post('/api/played/:id', requireProfile, (req, res) => {
  const pid = req.profile.id, sid = req.params.id;
  if (song(sid)) {
    (db.plays[pid] = db.plays[pid] || {})[sid] = (db.plays[pid][sid] || 0) + 1;
    const r = (db.recents[pid] = (db.recents[pid] || []).filter((x) => x !== sid));
    r.unshift(sid);
    if (r.length > 100) r.length = 100;
    save();
  }
  res.json({ ok: true });
});

/* ---------- lyrics (+ optional Genius lookup) ---------- */
app.get('/api/lyrics/:id', requireAuth, async (req, res) => {
  const s = song(req.params.id);
  if (!s) return res.status(404).json({ error: 'not found' });
  const out = { lyrics: s.lyrics || '', genius: null };
  if (GENIUS_TOKEN) {
    try {
      const q = encodeURIComponent(`${s.artist} ${s.title}`.trim());
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 6000);
      const r = await fetch(`https://api.genius.com/search?q=${q}`, {
        headers: { Authorization: `Bearer ${GENIUS_TOKEN}` },
        signal: ctrl.signal,
      });
      clearTimeout(t);
      if (r.ok) {
        const j = await r.json();
        const hit = j?.response?.hits?.find((h) => h.type === 'song')?.result;
        if (hit) {
          out.genius = {
            title: hit.full_title,
            url: hit.url,
            thumb: hit.song_art_image_thumbnail_url || null,
          };
        }
      }
    } catch { /* offline or Genius unreachable — embedded lyrics still returned */ }
  }
  res.json(out);
});

/* ---------- static frontend ---------- */
app.use(express.static(path.join(__dirname, 'public'), {
  setHeaders(res, p) {
    if (p.endsWith('sw.js') || p.endsWith('index.html')) res.setHeader('Cache-Control', 'no-cache');
  },
}));
app.get(/^\/(?!api\/).*/, (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

/* ---------- go ---------- */
app.listen(PORT, '0.0.0.0', () => {
  const nets = os.networkInterfaces();
  let lan = null;
  for (const list of Object.values(nets)) {
    for (const n of list || []) if (n.family === 'IPv4' && !n.internal) lan = lan || n.address;
  }
  console.log(`\n  TuneVault is running`);
  console.log(`  ────────────────────────────────────────`);
  console.log(`  This computer:   http://localhost:${PORT}`);
  if (lan) console.log(`  Phone (same wifi): http://${lan}:${PORT}`);
  console.log(`  Library folder:  ${DATA_DIR}`);
  console.log(`  Genius lookup:   ${GENIUS_TOKEN ? 'enabled' : 'off (set GENIUS_TOKEN in .env to enable)'}\n`);
});
