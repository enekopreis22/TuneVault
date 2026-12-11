/* TuneVault — core: icons, helpers, API, state, library model, downloads, shared components.
 * Plain scripts (no build step). Files load in order and share top-level names. */
'use strict';

/* ---------- icons ---------- */
const IC = {
  home:    { s: ['M3 10.5 12 3l9 7.5', 'M5 9.7V21h14V9.7', 'M10 21v-6h4v6'] },
  explore: { s: ['M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z', 'M14.8 9.2l-1.6 4-4 1.6 1.6-4z'] },
  library: { s: ['M4 5v14', 'M8 5v14'], f: ['M12 6.6 20 12l-8 5.4z'] },
  search:  { s: ['M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14z', 'M20 20l-3.9-3.9'] },
  upload:  { s: ['M12 16V4', 'M7 9l5-5 5 5', 'M4 20h16'] },
  logout:  { s: ['M12 21H5V3h7', 'M16 16l4-4-4-4', 'M20 12H9'] },
  back:    { s: ['M15 19l-7-7 7-7'] },
  close:   { s: ['M6 6l12 12', 'M18 6 6 18'] },
  play:    { f: ['M8 5v14l11-7z'] },
  pause:   { f: ['M7 5h4v14H7z', 'M13 5h4v14h-4z'] },
  next:    { f: ['M6 18l8.5-6L6 6z', 'M16 6h2v12h-2z'] },
  prev:    { f: ['M18 6l-8.5 6L18 18z', 'M6 6h2v12H6z'] },
  shuffle: { s: ['M4 7h4l8 10h4', 'M4 17h4l2.3-2.9', 'M13.7 9.9 16 7h4', 'M18 4l3 3-3 3', 'M18 14l3 3-3 3'] },
  repeat:  { s: ['M17 2l3 3-3 3', 'M20 5H7a4 4 0 0 0-4 4v2', 'M7 22l-3-3 3-3', 'M4 19h13a4 4 0 0 0 4-4v-2'] },
  repeat1: { s: ['M17 2l3 3-3 3', 'M20 5H7a4 4 0 0 0-4 4v2', 'M7 22l-3-3 3-3', 'M4 19h13a4 4 0 0 0 4-4v-2', 'M11.2 10.6l1.6-1.1v5'] },
  more:    { f: ['M12 4a1.7 1.7 0 1 0 0 3.4A1.7 1.7 0 0 0 12 4z', 'M12 10.3a1.7 1.7 0 1 0 0 3.4 1.7 1.7 0 0 0 0-3.4z', 'M12 16.6a1.7 1.7 0 1 0 0 3.4 1.7 1.7 0 0 0 0-3.4z'] },
  download:{ s: ['M12 3v12', 'M7 10l5 5 5-5', 'M4 21h16'] },
  check:   { s: ['M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z', 'M8 12.4l2.7 2.7 5.3-5.6'] },
  tick:    { s: ['M5 12.5l4.5 4.5L19 7.5'] },
  trash:   { s: ['M4 7h16', 'M9 7V4h6v3', 'M6.5 7l1 14h9l1-14', 'M10 11v6', 'M14 11v6'] },
  edit:    { s: ['M4 20h4L20 8l-4-4L4 16v4z', 'M13.5 6.5l4 4'] },
  plus:    { s: ['M12 5v14', 'M5 12h14'] },
  pladd:   { s: ['M3 6h13', 'M3 10h13', 'M3 14h8', 'M18 12v6', 'M15 15h6'] },
  qnext:   { s: ['M3 6h13', 'M3 10h13', 'M3 14h7'], f: ['M15 12.4l5.5 3.3-5.5 3.3z'] },
  note:    { s: ['M9 18V6l10-2.2V15', 'M6.5 20.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z', 'M16.5 17.2a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z'] },
  person:  { s: ['M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8z', 'M4 21c.5-4 3.7-6.3 8-6.3s7.5 2.3 8 6.3'] },
  disc:    { s: ['M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z', 'M12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z'] },
  album:   { s: ['M4 4h16v16H4z', 'M12 9a3.2 3.2 0 1 0 0 6.4A3.2 3.2 0 0 0 12 9z'] },
  lock:    { s: ['M6 10h12v10H6z', 'M8.5 10V7a3.5 3.5 0 0 1 7 0v3'] },
  shield:  { s: ['M12 3l8 3v6c0 4.6-3.3 8.3-8 9-4.7-.7-8-4.4-8-9V6z', 'M8.5 12l2.5 2.5 4.5-5'] },
  people:  { s: ['M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', 'M2.5 20c.4-3.3 3-5 6.5-5s6.1 1.7 6.5 5', 'M16 5.2a3 3 0 0 1 0 5.8', 'M18.5 14.4c2 .6 3.2 1.9 3.5 4.1'] },
  chdown:  { s: ['M6 9l6 6 6-6'] },
  up:      { s: ['M12 19V5', 'M6 11l6-6 6 6'] },
  down:    { s: ['M12 5v14', 'M6 13l6 6 6-6'] },
  credits: { s: ['M5 4h14v16H5z', 'M8.5 8.5h7', 'M8.5 12h7', 'M8.5 15.5h4'] },
  mix:     { s: ['M4 6h10', 'M4 12h7', 'M4 18h9', 'M17 18V7l4-1.5'], f: ['M15.2 19.7a2 2 0 1 0 0-.01z'] },
  cog:     { s: ['M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z', 'M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z'] },
  user:    { s: ['M12 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8z', 'M5 21v-1a7 7 0 0 1 14 0v1'] },
  mail:    { s: ['M3 6h18v12H3z', 'M3 7l9 6 9-6'] },
  phone:   { s: ['M7 3h10v18H7z', 'M11 18h2'] },
  key:     { s: ['M14.5 4a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11z', 'M10.6 13.4 3 21', 'M5.5 18.5 7.5 20.5', 'M7.5 16.5 9 18'] },
  refresh: { s: ['M20 11a8 8 0 0 0-14.7-4.3L3 9', 'M3 4v5h5', 'M4 13a8 8 0 0 0 14.7 4.3L21 15', 'M21 20v-5h-5'] },
  chart:   { s: ['M4 20V10', 'M10 20V4', 'M16 20v-7', 'M22 20H2'] },
  copy:    { s: ['M8 8h12v12H8z', 'M16 8V4H4v12h4'] },
  image:   { s: ['M3 5h18v14H3z', 'M8 10.5a1.5 1.5 0 1 0 0-.01', 'M21 16l-5.5-5.5L5 19'] },
  devices: { s: ['M3 5h14v10H3z', 'M1 19h18', 'M19 9h4v10h-4z'] },
  star:    { s: ['M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z'] },
  sparkle: { s: ['M12 3v4', 'M12 17v4', 'M3 12h4', 'M17 12h4', 'M6 6l2.5 2.5', 'M15.5 15.5 18 18', 'M18 6l-2.5 2.5', 'M8.5 15.5 6 18'] },
};
function icon(name, cls) {
  const d = IC[name] || IC.note;
  const strokes = (d.s || []).map((p) => `<path d="${p}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>`).join('');
  const fills = (d.f || []).map((p) => `<path d="${p}" fill="currentColor"/>`).join('');
  return `<svg viewBox="0 0 24 24" aria-hidden="true"${cls ? ` class="${cls}"` : ''}>${strokes}${fills}</svg>`;
}

/* ---------- helpers ---------- */
const $ = (sel, el = document) => el.querySelector(sel);
const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtT = (sec) => { sec = Math.max(0, Math.round(sec || 0)); return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`; };
const fmtLong = (sec) => { const m = Math.round((sec || 0) / 60); return m >= 60 ? `${Math.floor(m / 60)} hr ${m % 60} min` : `${m} min`; };
const fmtBytes = (n) => { if (n == null) return '—'; const u = ['B', 'KB', 'MB', 'GB', 'TB']; let i = 0; while (n >= 1024 && i < 4) { n /= 1024; i++; } return `${n.toFixed(n < 10 && i ? 1 : 0)} ${u[i]}`; };
const fmtAgo = (t) => {
  if (!t) return 'never';
  const s = (Date.now() - t) / 1000;
  if (s < 90) return 'just now';
  if (s < 3600) return `${Math.round(s / 60)} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} h ago`;
  if (s < 86400 * 30) return `${Math.round(s / 86400)} days ago`;
  return new Date(t).toLocaleDateString();
};
const shuffled = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
const enc = encodeURIComponent;
function hashStr(s) { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }

/* cover URL carries the cover's hash so edited covers bypass caches */
function cov(id) {
  const s = state.byId[id];
  return `/api/cover/${id}${s && s.cover ? `?c=${s.cover.slice(0, 10)}` : ''}`;
}

/* ---------- API ---------- */
class ApiError extends Error { constructor(msg, status, data) { super(msg); this.status = status; this.data = data; } }
async function api(path, opts = {}) {
  const isForm = opts.body instanceof FormData;
  let r;
  try {
    r = await fetch(path, {
      credentials: 'same-origin',
      headers: opts.body && !isForm ? { 'Content-Type': 'application/json' } : undefined,
      ...opts,
      body: opts.body && !isForm ? JSON.stringify(opts.body) : opts.body,
    });
  } catch { throw new ApiError('No connection to the server', 0); }
  let data = null;
  try { data = await r.json(); } catch {}
  if (r.status === 401 && !opts.quiet401 && !state.offline && state.user) { Auth.sessionLost(); throw new ApiError('Signed out', 401, data); }
  if (!r.ok) throw new ApiError((data && data.error) || r.statusText || 'Request failed', r.status, data);
  return data;
}

/* ---------- state ---------- */
const state = {
  user: null, me: null, songs: [], playlists: [], plays: {}, recents: [], byId: {},
  albums: new Map(), artists: new Map(), genres: new Map(), creators: new Map(),
  q: '', libTab: 'playlists', songSort: 'recent', homeChip: 'all',
  ctx: {}, offline: false, genius: false, npTab: 'queue', adminTab: 'overview',
};
const isAdmin = () => state.user?.role === 'admin';

const AVATAR_COLORS = ['#ff2d55', '#5e5ce6', '#30d158', '#ff9f0a', '#64d2ff', '#bf5af2', '#ff6482', '#ffd60a', '#0ac2b8', '#ff8f4d'];
const AVATAR_EMOJI = ['🎧', '🎸', '🎹', '🎤', '🥁', '🎺', '🎻', '🐱', '🐶', '🦊', '🐼', '🦄', '⭐', '🔥', '🌈', '👑', '🚀', '🌙', '☕', '🍕'];
function avatarLabel(p) { return p.emoji ? p.emoji : (p.name || '?').trim().slice(0, 1).toUpperCase(); }
function avatarHtml(p, size) {
  return `<span class="avatar${size ? ' ' + size : ''}" style="background:${esc(p.color || '#5e5ce6')}">${esc(avatarLabel(p))}</span>`;
}

/* tile colors for genres, mixes and creators (stable per name) */
const TILE_COLORS = ['#e13300', '#1e3264', '#8d67ab', '#e8115b', '#148a08', '#bc5900', '#509bf5', '#27856a', '#477d95', '#af2896', '#0d73ec', '#7358ff', '#e91429', '#8c1932', '#ba5d07', '#503750', '#006450', '#dc148c'];
const colorFor = (name) => TILE_COLORS[hashStr(String(name).toLowerCase()) % TILE_COLORS.length];

function splitGenres(g) {
  const out = [];
  for (const part of String(g || '').split(/\s*[;,/|]\s*/)) {
    const t = part.trim();
    if (t && !out.some((x) => x.toLowerCase() === t.toLowerCase())) out.push(t);
  }
  return out;
}
const decadeOf = (s) => (s.year ? Math.floor(s.year / 10) * 10 : null);
const albumKey = (s) => enc(`${s.albumArtist}\u0001${s.album}`);
const albumOf = (s) => (s.album ? albumKey(s) : null);

function deriveLibrary() {
  state.byId = {}; state.albums = new Map(); state.artists = new Map(); state.genres = new Map(); state.creators = new Map();
  const genreKey = new Map();
  for (const s of state.songs) {
    state.byId[s.id] = s;
    s._genres = [];
    for (const g of splitGenres(s.genre)) {
      const k = g.toLowerCase();
      if (!genreKey.has(k)) { genreKey.set(k, g); state.genres.set(g, { name: g, songs: [], color: colorFor(g) }); }
      const name = genreKey.get(k);
      state.genres.get(name).songs.push(s);
      s._genres.push(name);
    }
    if (s.album) {
      const key = albumKey(s);
      if (!state.albums.has(key)) state.albums.set(key, { key, title: s.album, artist: s.albumArtist, year: s.year, songs: [] });
      const al = state.albums.get(key);
      al.songs.push(s);
      if (!al.year && s.year) al.year = s.year;
    }
    for (const name of [s.artist, s.albumArtist === s.artist ? null : s.albumArtist]) {
      if (!name) continue;
      if (!state.artists.has(name)) state.artists.set(name, { name, songs: [], albums: new Set() });
      const ar = state.artists.get(name);
      if (!ar.songs.includes(s)) ar.songs.push(s);
      if (s.album) ar.albums.add(albumKey(s));
    }
    for (const c of s.credits || []) {
      if (!state.creators.has(c.name)) state.creators.set(c.name, { name: c.name, credits: [], roles: new Map() });
      const cr = state.creators.get(c.name);
      cr.credits.push({ song: s, role: c.role });
      cr.roles.set(c.role, (cr.roles.get(c.role) || 0) + 1);
    }
  }
  for (const al of state.albums.values()) {
    al.songs.sort((a, b) => (a.disc || 0) - (b.disc || 0) || (a.track || 0) - (b.track || 0) || a.title.localeCompare(b.title));
    al.dur = al.songs.reduce((t, s) => t + (s.duration || 0), 0);
  }
  Mix.invalidate();
}

/* ---------- IndexedDB (offline metadata for downloads) ---------- */
const idb = {
  db: null,
  open() {
    return new Promise((res, rej) => {
      const r = indexedDB.open('tunevault', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('songs', { keyPath: 'id' });
      r.onsuccess = () => { idb.db = r.result; res(); };
      r.onerror = () => rej(r.error);
    });
  },
  req(q) { return new Promise((res, rej) => { q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); }); },
  store(mode) { return idb.db.transaction('songs', mode).objectStore('songs'); },
  put(s) { return idb.req(idb.store('readwrite').put(s)); },
  del(id) { return idb.req(idb.store('readwrite').delete(id)); },
  all() { return idb.req(idb.store('readonly').getAll()); },
};

/* ---------- downloads (offline, like Spotify / YT Music) ---------- */
const AC = 'tv-audio-v1', CC = 'tv-covers-v2';
const DL = {
  set: new Set(),
  async init() {
    if (!('caches' in window)) return;
    try { await idb.open(); } catch {}
    try {
      for (const req of await (await caches.open(AC)).keys()) {
        const m = new URL(req.url).pathname.match(/^\/api\/stream\/(.+)$/);
        if (m) DL.set.add(m[1]);
      }
    } catch {}
  },
  async add(s) {
    if (DL.set.has(s.id)) return;
    if (!('caches' in window)) throw new Error('Downloads need HTTPS');
    const r = await fetch(`/api/stream/${s.id}`, { credentials: 'same-origin' });
    if (!r.ok) throw new Error('download failed');
    const body = await r.blob();
    await (await caches.open(AC)).put(`/api/stream/${s.id}`, new Response(body, { status: 200, headers: { 'Content-Type': r.headers.get('Content-Type') || 'audio/mpeg', 'Content-Length': String(body.size) } }));
    try { const cr = await fetch(cov(s.id), { credentials: 'same-origin' }); if (cr.ok) await (await caches.open(CC)).put(cov(s.id), cr); } catch {}
    const meta = { ...s }; delete meta._genres;
    try { meta.lyricsText = (await api(`/api/lyrics/${s.id}`)).lyrics || ''; } catch {}
    try { await idb.put(meta); } catch {}
    DL.set.add(s.id);
  },
  async remove(id) {
    try { await (await caches.open(AC)).delete(`/api/stream/${id}`); } catch {}
    try { await idb.del(id); } catch {}
    DL.set.delete(id);
  },
  async many(ids) {
    const missing = ids.filter((i) => !DL.set.has(i));
    if (!missing.length) {
      const t = toast('Removing downloads…', true);
      for (const id of ids) await DL.remove(id);
      t.remove(); toast('Downloads removed');
    } else {
      const t = toast(`Downloading 0 / ${missing.length}…`, true);
      let done = 0, fail = 0;
      for (const id of missing) {
        try { await DL.add(state.byId[id]); } catch { fail++; }
        done++; t.textContent = `Downloading ${done} / ${missing.length}…`;
      }
      t.remove(); toast(fail ? `Downloaded with ${fail} error(s)` : 'Downloaded for offline use');
    }
    renderRoute(); NP.updateButtons();
  },
};

/* ---------- toasts ---------- */
function toast(msg, sticky = false) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  $('#toasts').appendChild(el);
  if (!sticky) setTimeout(() => el.remove(), 2800);
  return el;
}

/* ---------- shared components ---------- */
function phIcon(kind) { return `<span class="ph">${icon(kind === 'artist' || kind === 'creator' ? 'person' : kind === 'album' ? 'disc' : 'note')}</span>`; }
function artImg(sid, kind) { return `${phIcon(kind)}${sid ? `<img loading="lazy" src="${cov(sid)}" alt="" onerror="this.remove()">` : ''}`; }
function initialArt(name) {
  return `<span class="initial-art" style="--c:${colorFor(name)}">${esc(String(name).trim().slice(0, 1).toUpperCase())}</span>`;
}

function songRow(s, ctxId, i, opts = {}) {
  const dl = DL.set.has(s.id);
  const sub = opts.sub !== undefined ? opts.sub : `${esc(s.artist)}${s.album ? ' • ' + esc(s.album) : ''}`;
  return `<div class="row" data-sid="${s.id}" data-ctx="${ctxId}" data-i="${i}" role="button" tabindex="0">
    ${opts.num ? `<div class="row-num">${opts.num}</div>` : `<div class="row-art">${artImg(s.id)}</div>`}
    <div class="row-main"><div class="row-title">${esc(s.title)}</div><div class="row-sub">${sub}</div></div>
    <div class="row-dur"><span class="row-dl" data-dlmark="${s.id}" ${dl ? '' : 'hidden'}>${icon('check')}</span><span class="dur-num">${fmtT(s.duration)}</span></div>
    <button class="icon-btn" data-menu-song="${s.id}" data-mctx="${opts.mctx || ''}" title="More" aria-label="More options">${icon('more')}</button>
  </div>`;
}

/* o: {go?, playCtx?, playI?, art (song id), kind, title, sub, round, mix, color, initial} */
function card(o) {
  const attrs = [
    o.go ? `data-go="${esc(o.go)}"` : '',
    o.playCtx !== undefined ? `data-playctx="${o.playCtx}" data-playi="${o.playI || 0}"` : '',
    o.shuffle ? 'data-playshuffle="1"' : '',
  ].join(' ');
  let art;
  if (o.mix) art = mixArt(o.mix);
  else if (o.initial) art = initialArt(o.title);
  else art = artImg(o.art, o.kind);
  return `<div class="card${o.round ? ' round' : ''}${o.mix ? ' mixcard' : ''}" ${attrs} role="button" tabindex="0">
    <div class="card-art">${art}
      ${o.playCtx !== undefined ? `<span class="card-play" data-cardplay aria-label="Play">${icon('play')}</span>` : ''}
    </div>
    <div class="card-title">${esc(o.title)}</div>
    ${o.sub ? `<div class="card-sub">${esc(o.sub)}</div>` : ''}
  </div>`;
}

/* generated cover for mixes: color wash + up to 4 covers + label */
function mixArt(m) {
  const covers = (m.coverIds || []).slice(0, 4);
  const grid = covers.length >= 4
    ? `<span class="mix-grid">${covers.map((id) => `<img loading="lazy" src="${cov(id)}" alt="" onerror="this.style.visibility='hidden'">`).join('')}</span>`
    : covers[0] ? `<img class="mix-one" loading="lazy" src="${cov(covers[0])}" alt="" onerror="this.remove()">` : '';
  return `<span class="mix-art" style="--c:${m.color}">${grid}<span class="mix-wash"></span>
    <span class="mix-label"><span class="mix-kicker">${esc(m.kicker || 'Mix')}</span><span class="mix-name">${esc(m.short || m.title)}</span></span></span>`;
}

function shelf(title, inner, opts = {}) {
  if (!inner) return '';
  return `<section class="section"${opts.id ? ` data-shelf="${opts.id}"` : ''}>
    <div class="section-head">
      <div>${opts.eyebrow ? `<div class="section-eyebrow">${esc(opts.eyebrow)}</div>` : ''}<h2 class="section-title">${esc(title)}</h2></div>
      ${opts.more ? `<a class="section-more" href="${opts.more}">Show all</a>` : ''}
    </div>
    <div class="${opts.grid ? 'gridwrap' : 'shelf'}">${inner}</div>
  </section>`;
}

function paintStaticIcons() { $$('[data-icon]').forEach((el) => { el.innerHTML = icon(el.dataset.icon); }); }
function setCtx(id, ids) { state.ctx[id] = ids; return id; }
const ctxIds = (id) => state.ctx[id] || [];
function plCover(p) { const s = p.songIds.map((id) => state.byId[id]).find(Boolean); return s ? s.id : null; }

/* ---------- sheet + modal ---------- */
function closeSheet() { $('#sheet').classList.add('hidden'); $('#overlay').classList.add('hidden'); $$('.menu-open').forEach((e) => e.classList.remove('menu-open')); }
function sheetItem(ic, label, act, cls = '') { return `<button class="sheet-item ${cls}" ${act}>${icon(ic)}<span>${label}</span></button>`; }
function showSheet(html, anchor) {
  const sheet = $('#sheet');
  sheet.innerHTML = html;
  $('#overlay').classList.remove('hidden');
  sheet.classList.remove('hidden');
  sheet.style.cssText = '';
  if (innerWidth >= 881 && anchor) {
    const r = anchor.getBoundingClientRect();
    const sh = sheet.getBoundingClientRect();
    let top = r.bottom + 6, left = Math.min(r.left, innerWidth - sh.width - 12);
    if (top + sh.height > innerHeight - 12) top = Math.max(12, r.top - sh.height - 6);
    sheet.style.cssText = `top:${top}px;left:${Math.max(12, left)}px;bottom:auto;right:auto;`;
  }
}
function openModal(html, cls = '') {
  $('#modal').innerHTML = `<div class="modal-card ${cls}" role="dialog" aria-modal="true">${html}</div>`;
  $('#modal').classList.remove('hidden');
  const first = $('#modal input:not([type=hidden]):not([readonly]), #modal textarea, #modal select');
  if (first && innerWidth > 880) setTimeout(() => first.focus(), 40);
}
function closeModal() { $('#modal').classList.add('hidden'); $('#modal').innerHTML = ''; $('#modal').onclick = null; }
function confirmBox(title, text, okLabel = 'Confirm', danger = false) {
  return new Promise((resolve) => {
    openModal(`<h3>${esc(title)}</h3><p class="modal-text">${esc(text)}</p>
      <div class="modal-actions"><button class="btn-ghost" data-cb="0">Cancel</button>
      <button class="btn-primary${danger ? ' danger' : ''}" data-cb="1">${esc(okLabel)}</button></div>`);
    $('#modal').onclick = (e) => {
      const b = e.target.closest('[data-cb]');
      if (b || e.target.id === 'modal') { $('#modal').onclick = null; closeModal(); resolve(!!b && b.dataset.cb === '1'); }
    };
  });
}
async function copyText(t) {
  try { await navigator.clipboard.writeText(t); toast('Copied'); }
  catch { const ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); toast('Copied'); } catch { toast('Copy failed'); } ta.remove(); }
}
