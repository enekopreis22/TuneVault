/* TuneVault frontend — single-file SPA (no build step) */
(() => {
'use strict';

/* ---------- icons (handcrafted, stroke style) ---------- */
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
  trash:   { s: ['M4 7h16', 'M9 7V4h6v3', 'M6.5 7l1 14h9l1-14', 'M10 11v6', 'M14 11v6'] },
  edit:    { s: ['M4 20h4L20 8l-4-4L4 16v4z', 'M13.5 6.5l4 4'] },
  plus:    { s: ['M12 5v14', 'M5 12h14'] },
  pladd:   { s: ['M3 6h13', 'M3 10h13', 'M3 14h8', 'M18 12v6', 'M15 15h6'] },
  qnext:   { s: ['M3 6h13', 'M3 10h13', 'M3 14h7'], f: ['M15 12.4l5.5 3.3-5.5 3.3z'] },
  note:    { s: ['M9 18V6l10-2.2V15', 'M6.5 20.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z', 'M16.5 17.2a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z'] },
  person:  { s: ['M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8z', 'M4 21c.5-4 3.7-6.3 8-6.3s7.5 2.3 8 6.3'] },
  disc:    { s: ['M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z', 'M12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z'] },
  open:    { s: ['M18 13v6H5V6h6', 'M14 3h7v7', 'M21 3l-9 9'] },
  chdown:  { s: ['M6 9l6 6 6-6'] },
  album:   { s: ['M4 4h16v16H4z', 'M12 9a3.2 3.2 0 1 0 0 6.4A3.2 3.2 0 0 0 12 9z'] },
  lock:    { s: ['M6 10h12v10H6z', 'M8.5 10V7a3.5 3.5 0 0 1 7 0v3'] },
  people:  { s: ['M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', 'M2.5 20c.4-3.3 3-5 6.5-5s6.1 1.7 6.5 5', 'M16 5.2a3 3 0 0 1 0 5.8', 'M18.5 14.4c2 .6 3.2 1.9 3.5 4.1'] },
  swap:    { s: ['M4 8h13', 'M14 5l3 3-3 3', 'M20 16H7', 'M10 13l-3 3 3 3'] },
  up:      { s: ['M12 19V5', 'M6 11l6-6 6 6'] },
  down:    { s: ['M12 5v14', 'M6 13l6 6 6-6'] },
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
const fmtT = (sec) => {
  sec = Math.max(0, Math.round(sec || 0));
  const m = Math.floor(sec / 60), s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
};
const fmtLong = (sec) => {
  const m = Math.round((sec || 0) / 60);
  return m >= 60 ? `${Math.floor(m / 60)} hr ${m % 60} min` : `${m} min`;
};
const shuffled = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const cov = (id) => `/api/cover/${id}`;
const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };

async function api(path, opts = {}) {
  const r = await fetch(path, {
    credentials: 'same-origin',
    headers: opts.body && !(opts.body instanceof FormData) ? { 'Content-Type': 'application/json' } : undefined,
    ...opts,
    body: opts.body && !(opts.body instanceof FormData) ? JSON.stringify(opts.body) : opts.body,
  });
  if (r.status === 401 && !state.offline) { showLogin(); throw new Error('unauthorized'); }
  if (r.status === 428 && !state.offline) { Profiles.showPicker(); throw new Error('no profile'); }
  if (!r.ok) {
    let msg = r.statusText;
    try { msg = (await r.json()).error || msg; } catch {}
    throw new Error(msg);
  }
  return r.json();
}

/* ---------- state ---------- */
const state = {
  songs: [], playlists: [], plays: {}, byId: {},
  albums: new Map(), artists: new Map(), genres: [],
  q: '', libTab: 'songs', exploreGenre: '', songSort: 'recent',
  ctx: {}, offline: false, genius: false, npTab: 'queue',
  profile: null, profiles: [], recents: [], managing: false,
};

/* colors + emoji offered when creating a family profile */
const AVATAR_COLORS = ['#ff2d55', '#5e5ce6', '#30d158', '#ff9f0a', '#64d2ff', '#bf5af2', '#ff6482', '#ffd60a', '#0ac2b8', '#ff8f4d'];
const AVATAR_EMOJI = ['🎧', '🎸', '🎹', '🎤', '🥁', '🎺', '🐱', '🐶', '🦊', '🐼', '🦄', '⭐', '🔥', '🌈', '👑', '🚀', '👨', '👩', '🧒', '👶'];
function avatarLabel(p) { return p.emoji ? p.emoji : (p.name || '?').trim().slice(0, 1).toUpperCase(); }
function avatarHtml(p, size) {
  const cls = size ? ` ${size}` : '';
  return `<span class="avatar${cls}" style="background:${esc(p.color || '#5e5ce6')}">${esc(avatarLabel(p))}</span>`;
}

function deriveLibrary() {
  state.byId = {}; state.albums = new Map(); state.artists = new Map();
  const genres = new Set();
  for (const s of state.songs) {
    state.byId[s.id] = s;
    if (s.genre) genres.add(s.genre);
    if (s.album) {
      const key = encodeURIComponent(`${s.albumArtist}\u0001${s.album}`);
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
      if (s.album) ar.albums.add(encodeURIComponent(`${s.albumArtist}\u0001${s.album}`));
    }
  }
  for (const al of state.albums.values()) {
    al.songs.sort((a, b) => (a.disc || 0) - (b.disc || 0) || (a.track || 0) - (b.track || 0) || a.title.localeCompare(b.title));
    al.dur = al.songs.reduce((t, s) => t + (s.duration || 0), 0);
  }
  state.genres = [...genres].sort((a, b) => a.localeCompare(b));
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

/* ---------- downloads (offline like Spotify / YT Music) ---------- */
const AC = 'tv-audio-v1', CC = 'tv-covers-v1';
const DL = {
  set: new Set(),
  async init() {
    try { await idb.open(); } catch {}
    try {
      const c = await caches.open(AC);
      for (const req of await c.keys()) {
        const m = new URL(req.url).pathname.match(/^\/api\/stream\/(.+)$/);
        if (m) DL.set.add(m[1]);
      }
    } catch {}
  },
  async add(s) {
    if (DL.set.has(s.id)) return;
    const r = await fetch(`/api/stream/${s.id}`, { credentials: 'same-origin' });
    if (!r.ok) throw new Error('download failed');
    await (await caches.open(AC)).put(`/api/stream/${s.id}`, r);
    try {
      const cr = await fetch(cov(s.id), { credentials: 'same-origin' });
      if (cr.ok) await (await caches.open(CC)).put(cov(s.id), cr);
    } catch {}
    const meta = { ...s };
    try { const j = await api(`/api/lyrics/${s.id}`); meta.lyricsText = j.lyrics || ''; } catch {}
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
    if (!missing.length) { // everything present -> remove
      const t = toast(`Removing downloads…`, true);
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

/* ---------- auth / boot ---------- */
function hideAllScreens() {
  $('#login').classList.add('hidden');
  $('#profiles').classList.add('hidden');
  $('#app').classList.add('hidden');
}
function showLogin() {
  hideAllScreens();
  $('#login').classList.remove('hidden');
  setTimeout(() => $('#loginPass').focus(), 50);
}

async function boot() {
  try {
    const r = await fetch('/api/me', { credentials: 'same-origin' });
    if (r.ok) {
      const j = await r.json();
      state.genius = !!j.genius;
      if (j.profile) { state.profile = j.profile; await enter(); }
      else { await Profiles.showPicker(); }
    } else {
      showLogin();
    }
  } catch {
    await enterOffline();
  }
}

async function loadLibrary() {
  const j = await api('/api/library');
  state.songs = j.songs; state.playlists = j.playlists; state.plays = j.plays || {};
  state.recents = j.recents || [];
  if (j.profile) state.profile = j.profile;
  deriveLibrary();
  try {
    localStorage.setItem('tv_snapshot', JSON.stringify({
      profile: state.profile, playlists: j.playlists, plays: j.plays, recents: j.recents,
    }));
  } catch {}
}

function paintProfileButton() {
  const el = $('#tpAvatar');
  if (el && state.profile) {
    el.style.background = state.profile.color || '#5e5ce6';
    el.textContent = avatarLabel(state.profile);
    $('#profileBtn').title = state.profile.name;
  }
}

async function enter() {
  await DL.init();
  await loadLibrary();
  hideAllScreens();
  $('#app').classList.remove('hidden');
  paintProfileButton();
  if (!location.hash) location.hash = '#/home';
  renderRoute();
}

async function enterOffline() {
  state.offline = true;
  await DL.init();
  let metas = [];
  try { metas = await idb.all(); } catch {}
  state.songs = metas.filter((m) => DL.set.has(m.id));
  let snap = {};
  try { snap = JSON.parse(localStorage.getItem('tv_snapshot') || '{}'); } catch {}
  state.profile = snap.profile || { name: 'Offline', color: '#5e5ce6', emoji: '🎧' };
  state.plays = snap.plays || {};
  state.recents = (snap.recents || []).filter((id) => DL.set.has(id));
  state.playlists = (snap.playlists || [])
    .map((p) => ({ ...p, songIds: p.songIds.filter((id) => DL.set.has(id)) }))
    .filter((p) => p.songIds.length);
  deriveLibrary();
  hideAllScreens();
  $('#app').classList.remove('hidden');
  paintProfileButton();
  state.libTab = 'downloads';
  if (!location.hash || location.hash === '#/home') location.hash = '#/library';
  renderRoute();
  toast(state.songs.length ? 'Offline — your downloads are available' : 'Offline — no downloads on this device yet');
}

/* ---------- profiles ("Who's listening?" + management) ---------- */
const Profiles = {
  async load() {
    const j = await api('/api/profiles');
    state.profiles = j.profiles || [];
    return state.profiles;
  },
  async showPicker() {
    hideAllScreens();
    state.managing = false;
    try { await this.load(); } catch { showLogin(); return; }
    this.render();
    $('#profiles').classList.remove('hidden');
  },
  render() {
    $('#profilesTitle').textContent = state.managing ? 'Manage profiles' : "Who's listening?";
    $('#manageProfilesBtn').textContent = state.managing ? 'Done' : 'Manage profiles';
    $('#manageProfilesBtn').classList.toggle('done', state.managing);
    const tiles = state.profiles.map((p) => `
      <div class="profile-pick${state.managing ? ' managing' : ''}" data-profile="${p.id}">
        <div class="avatar-wrap">
          ${avatarHtml(p)}
          ${p.hasPin && !state.managing ? `<span class="pin-badge">${icon('lock')}</span>` : ''}
          <span class="edit-badge">${icon('edit')}</span>
        </div>
        <div class="p-name">${esc(p.name)}</div>
      </div>`).join('');
    const addTile = (!state.managing && state.profiles.length < 12) ? `
      <div class="profile-pick add" data-addprofile>
        <div class="avatar-wrap"><span class="avatar">${icon('plus')}</span></div>
        <div class="p-name">Add profile</div>
      </div>` : '';
    $('#profileGrid').innerHTML = tiles + addTile;
  },
  async pick(id) {
    const p = state.profiles.find((x) => x.id === id);
    if (!p) return;
    if (state.managing) { this.openEdit(p); return; }
    if (p.hasPin) { this.openPin(p); return; }
    await this.select(p.id);
  },
  async select(id, pin) {
    try {
      const r = await fetch(`/api/profiles/${id}/select`, {
        method: 'POST', credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(pin ? { pin } : {}),
      });
      if (r.status === 401) {
        // could be a wrong PIN (profile-level) or a lost household session
        let msg = 'Wrong PIN';
        try { msg = (await r.json()).error || msg; } catch {}
        if (/unauthorized/i.test(msg)) { showLogin(); return 'Session expired'; }
        return msg;
      }
      if (!r.ok) { let m = 'Could not select profile'; try { m = (await r.json()).error || m; } catch {} return m; }
      state.profile = await r.json();
      await enter();
      return true;
    } catch {
      return 'Network error';
    }
  },
  openPin(p) {
    $('#modal').innerHTML = `<div class="modal-card" style="max-width:340px">
      <div style="text-align:center">
        <div style="display:inline-block;width:64px">${avatarHtml(p, 'md')}</div>
        <h3 style="margin:12px 0 4px">${esc(p.name)}</h3>
        <p style="color:var(--text2);margin:0 0 8px;font-size:13.5px">Enter PIN</p>
      </div>
      <div class="pin-row" id="pinRow">
        ${[0, 1, 2, 3].map((i) => `<input class="pin-dot" data-pin="${i}" inputmode="numeric" maxlength="1" type="password">`).join('')}
      </div>
      <p class="login-err" id="pinErr" style="text-align:center;min-height:18px"></p>
      <div class="modal-actions"><button class="btn-ghost" data-close-modal>Cancel</button></div>
    </div>`;
    $('#modal').classList.remove('hidden');
    const dots = $$('#pinRow .pin-dot');
    dots[0].focus();
    const submit = async () => {
      const pin = dots.map((d) => d.value).join('');
      if (pin.length < 4) return;
      const err = await this.select(p.id, pin);
      if (err === true) { closeModal(); }
      else { $('#pinErr').textContent = err || 'Wrong PIN'; dots.forEach((d) => (d.value = '')); dots[0].focus(); }
    };
    dots.forEach((d, i) => {
      d.addEventListener('input', () => { if (d.value && i < 3) dots[i + 1].focus(); if (i === 3 && d.value) submit(); });
      d.addEventListener('keydown', (e) => { if (e.key === 'Backspace' && !d.value && i > 0) dots[i - 1].focus(); });
    });
  },
  openCreate() {
    this._openForm(null);
  },
  openEdit(p) {
    this._openForm(p);
  },
  _openForm(p) {
    const editing = !!p;
    const cur = p || { name: '', color: AVATAR_COLORS[state.profiles.length % AVATAR_COLORS.length], emoji: AVATAR_EMOJI[0] };
    const colorSwatches = AVATAR_COLORS.map((c) => `<span class="swatch${c === cur.color ? ' active' : ''}" data-color="${c}" style="background:${c}"></span>`).join('');
    const emojiBtns = AVATAR_EMOJI.map((e) => `<button type="button" class="emoji-btn${e === cur.emoji ? ' active' : ''}" data-emoji="${e}">${e}</button>`).join('');
    $('#modal').innerHTML = `<div class="modal-card">
      <h3>${editing ? 'Edit profile' : 'New profile'}</h3>
      <div class="avatar-preview"><span style="width:56px;display:inline-block"><span class="avatar md" id="prevAvatar" style="background:${cur.color}">${cur.emoji || 'A'}</span></span>
        <div style="color:var(--text2);font-size:13px">This is how ${editing ? esc(cur.name || 'the profile') : 'the profile'} will appear.</div></div>
      <label>Name</label><input type="text" id="pfName" maxlength="40" value="${esc(cur.name)}" placeholder="e.g. Mom, Leo, Guest">
      <label>Icon</label><div class="picker-row" id="emojiRow" style="max-height:112px;overflow:auto">
        <button type="button" class="emoji-btn${!cur.emoji ? ' active' : ''}" data-emoji="">Aa</button>${emojiBtns}</div>
      <label>Color</label><div class="picker-row" id="colorRow">${colorSwatches}</div>
      <label>PIN (optional — 4–8 digits)</label>
      <input type="text" id="pfPin" inputmode="numeric" maxlength="8" placeholder="${editing && cur.hasPin ? '•••• (leave blank to keep)' : 'No PIN'}" value="">
      ${editing && cur.hasPin ? `<label style="display:flex;align-items:center;gap:8px;margin-top:8px;cursor:pointer"><input type="checkbox" id="pfClearPin"> Remove PIN</label>` : ''}
      <div class="modal-actions">
        ${editing && state.profiles.length > 1 ? `<button class="btn-ghost" style="color:#ff6b81;margin-right:auto" data-delete-profile="${p.id}">Delete</button>` : ''}
        <button class="btn-ghost" data-close-modal>Cancel</button>
        <button class="btn-primary" style="width:auto;padding:9px 18px" data-save-profile="${editing ? p.id : ''}">${editing ? 'Save' : 'Create'}</button>
      </div>
    </div>`;
    $('#modal').classList.remove('hidden');
    if (!editing) setTimeout(() => $('#pfName').focus(), 40);
    const refreshPrev = () => {
      const em = $('#emojiRow .emoji-btn.active')?.dataset.emoji;
      const col = $('#colorRow .swatch.active')?.dataset.color || cur.color;
      const nm = $('#pfName').value.trim();
      const av = $('#prevAvatar');
      av.style.background = col;
      av.textContent = em || (nm ? nm.slice(0, 1).toUpperCase() : 'A');
    };
    $('#pfName').addEventListener('input', refreshPrev);
    $('#emojiRow').addEventListener('click', (e) => { const b = e.target.closest('[data-emoji]'); if (!b) return; $$('#emojiRow .emoji-btn').forEach((x) => x.classList.remove('active')); b.classList.add('active'); refreshPrev(); });
    $('#colorRow').addEventListener('click', (e) => { const s = e.target.closest('[data-color]'); if (!s) return; $$('#colorRow .swatch').forEach((x) => x.classList.remove('active')); s.classList.add('active'); refreshPrev(); });
  },
  async save(editId) {
    const name = $('#pfName').value.trim();
    if (!name) { $('#pfName').focus(); return; }
    const emoji = $('#emojiRow .emoji-btn.active')?.dataset.emoji || '';
    const color = $('#colorRow .swatch.active')?.dataset.color || AVATAR_COLORS[0];
    const pin = $('#pfPin').value.trim();
    const clearPin = $('#pfClearPin')?.checked;
    const body = { name, emoji, color };
    if (clearPin) body.pin = '';
    else if (pin) body.pin = pin;
    try {
      if (editId) await api(`/api/profiles/${editId}`, { method: 'PATCH', body });
      else await api('/api/profiles', { method: 'POST', body });
      await this.load();
      closeModal();
      this.render();
      // keep topbar avatar fresh if we edited the active profile
      if (editId && state.profile && state.profile.id === editId) {
        state.profile = state.profiles.find((p) => p.id === editId) || state.profile;
        paintProfileButton();
      }
    } catch (e) { toast(e.message); }
  },
  async remove(id) {
    if (!confirm('Delete this profile? Their playlists and history are removed. The music library is not affected.')) return;
    try {
      await api(`/api/profiles/${id}`, { method: 'DELETE' });
      await this.load();
      closeModal();
      this.render();
    } catch (e) { toast(e.message); }
  },
  async switchProfile() {
    closeSheet();
    if (state.offline) { toast('Profiles need a connection'); return; }
    try { await api('/api/profile/exit', { method: 'POST' }); } catch {}
    // stop playback when switching people
    try { audio.pause(); } catch {}
    await this.showPicker();
  },
};

$('#loginForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const err = $('#loginErr');
  err.textContent = '';
  try {
    await api('/api/login', { method: 'POST', body: { password: $('#loginPass').value } });
    $('#loginPass').value = '';
    await boot();
  } catch (ex) {
    err.textContent = ex.message === 'unauthorized' ? 'Wrong password' : ex.message;
  }
});

/* ---------- toasts ---------- */
function toast(msg, sticky = false) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  $('#toasts').appendChild(el);
  if (!sticky) setTimeout(() => el.remove(), 2600);
  return el;
}

/* ---------- components ---------- */
function phIcon(kind) { return `<span class="ph">${icon(kind === 'artist' ? 'person' : kind === 'album' ? 'disc' : 'note')}</span>`; }

function artImg(sid, kind) {
  return `${phIcon(kind)}${sid ? `<img loading="lazy" src="${cov(sid)}" alt="" onerror="this.remove()">` : ''}`;
}

function songRow(s, ctxId, i, opts = {}) {
  const dl = DL.set.has(s.id);
  const sub = opts.sub !== undefined ? opts.sub : `${esc(s.artist)}${s.album ? ' • ' + esc(s.album) : ''}`;
  return `<div class="row" data-sid="${s.id}" data-ctx="${ctxId}" data-i="${i}" role="button" tabindex="0">
    ${opts.num ? `<div class="row-num">${opts.num}</div>` : `<div class="row-art">${artImg(s.id)}</div>`}
    <div class="row-main">
      <div class="row-title">${esc(s.title)}</div>
      <div class="row-sub">${sub}</div>
    </div>
    <div class="row-dur">
      <span class="row-dl" data-dlmark="${s.id}" ${dl ? '' : 'hidden'}>${icon('check')}</span>
      <span class="dur-num">${fmtT(s.duration)}</span>
    </div>
    <button class="icon-btn" data-menu-song="${s.id}" data-mctx="${opts.mctx || ''}" title="More">${icon('more')}</button>
  </div>`;
}

function card(o) {
  // o: {go?, playCtx?, playI?, art (song id), kind, title, sub, round}
  const attrs = [
    o.go ? `data-go="${esc(o.go)}"` : '',
    o.playCtx !== undefined ? `data-playctx="${o.playCtx}" data-playi="${o.playI || 0}"` : '',
  ].join(' ');
  return `<div class="card${o.round ? ' round' : ''}" ${attrs} role="button" tabindex="0">
    <div class="card-art">${artImg(o.art, o.kind)}
      ${o.playCtx !== undefined ? `<span class="card-play" data-cardplay>${icon('play')}</span>` : ''}
    </div>
    <div class="card-title">${esc(o.title)}</div>
    ${o.sub ? `<div class="card-sub">${esc(o.sub)}</div>` : ''}
  </div>`;
}

function shelf(title, inner, opts = {}) {
  if (!inner) return '';
  return `<section class="section">
    <div class="section-head">
      <div>${opts.eyebrow ? `<div class="section-eyebrow">${esc(opts.eyebrow)}</div>` : ''}<div class="section-title">${esc(title)}</div></div>
      ${opts.more ? `<a class="section-more" href="${opts.more}">More</a>` : ''}
    </div>
    <div class="${opts.grid ? 'gridwrap' : 'shelf'}">${inner}</div>
  </section>`;
}

/* fill every static chrome icon (topbar, nav, players) from its data-icon */
function paintStaticIcons() {
  $$('[data-icon]').forEach((el) => { el.innerHTML = icon(el.dataset.icon); });
}

function setCtx(id, ids) { state.ctx[id] = ids; return id; }
function albumOf(s) { return s.album ? encodeURIComponent(`${s.albumArtist}\u0001${s.album}`) : null; }
function plCover(p) { const s = p.songIds.map((id) => state.byId[id]).find(Boolean); return s ? s.id : null; }

/* ---------- router ---------- */
function parseHash() {
  const h = (location.hash || '#/home').replace(/^#\//, '');
  const [name, ...rest] = h.split('/');
  return { name: name || 'home', param: rest.length ? decodeURIComponent(rest.join('/')) : '' };
}
function nav(hash) { if (location.hash === hash) renderRoute(); else location.hash = hash; }

function renderRoute() {
  state.ctx = {};
  const { name, param } = parseHash();
  const view = $('#view');
  let html = '';
  if (name === 'home') html = viewHome();
  else if (name === 'explore') html = viewExplore();
  else if (name === 'library') html = viewLibrary();
  else if (name === 'search') html = viewSearch();
  else if (name === 'album') html = viewAlbum(param);
  else if (name === 'artist') html = viewArtist(param);
  else if (name === 'playlist') html = viewPlaylist(param);
  else html = viewHome();
  view.innerHTML = html;
  const sub = ['album', 'artist', 'playlist', 'search'].includes(name);
  $('.topbar').classList.toggle('subpage', sub);
  $$('.topnav a, .bottomnav a').forEach((a) => a.classList.toggle('active', a.dataset.nav === name));
  window.scrollTo(0, 0);
  markPlaying();
  if (name === 'search') { const inp = $('#pageSearch'); if (inp && !('ontouchstart' in window && false)) { inp.value = state.q; if (innerWidth <= 880) inp.focus(); } }
}

/* ---------- views ---------- */
function emptyLibrary() {
  return `<div class="empty">${icon('note')}
    <h3>Your vault is empty</h3>
    <p>Upload your music files to start listening — MP3, M4A, FLAC, OGG, OPUS, WAV.</p>
    <button class="btn-pill solid" data-act="upload">${icon('upload')}<span>Upload music</span></button>
  </div>`;
}

function viewHome() {
  if (!state.songs.length) return emptyLibrary();
  const picks = shuffled(state.songs).slice(0, 12);
  const pctx = setCtx('home-picks', picks.map((s) => s.id));
  const picksHtml = picks.map((s, i) => card({ playCtx: pctx, playI: i, art: s.id, title: s.title, sub: s.artist })).join('');

  const recentSongs = (state.recents || []).map((id) => state.byId[id]).filter(Boolean).slice(0, 12);
  const rctx = setCtx('home-recent', recentSongs.map((s) => s.id));
  const recentHtml = recentSongs.map((s, i) => card({ playCtx: rctx, playI: i, art: s.id, title: s.title, sub: s.artist })).join('');
  const greeting = state.profile ? `Welcome back, ${esc(state.profile.name)}` : 'Quick picks';

  const recentAlbums = [...state.albums.values()]
    .map((a) => ({ a, t: Math.max(...a.songs.map((s) => s.addedAt || 0)) }))
    .sort((x, y) => y.t - x.t).slice(0, 12)
    .map(({ a }) => card({ go: `#/album/${a.key}`, art: a.songs[0].id, kind: 'album', title: a.title, sub: a.artist })).join('');

  const top = state.songs.filter((s) => state.plays[s.id]).sort((a, b) => (state.plays[b.id] || 0) - (state.plays[a.id] || 0)).slice(0, 12);
  const tctx = setCtx('home-top', top.map((s) => s.id));
  const topHtml = top.map((s, i) => card({ playCtx: tctx, playI: i, art: s.id, title: s.title, sub: `${state.plays[s.id]} plays` })).join('');

  const artists = [...state.artists.values()].sort((a, b) => b.songs.length - a.songs.length).slice(0, 12)
    .map((a) => card({ go: `#/artist/${encodeURIComponent(a.name)}`, art: a.songs.find((s) => true)?.id, kind: 'artist', round: true, title: a.name, sub: `${a.songs.length} songs` })).join('');

  const pls = state.playlists.map((p) => card({ go: `#/playlist/${p.id}`, art: plCover(p), title: p.name, sub: `${p.songIds.length} songs` })).join('');

  return `
    ${recentHtml ? shelf('Recently played', recentHtml, { eyebrow: greeting }) : ''}
    ${shelf('Quick picks', picksHtml, { eyebrow: recentHtml ? 'Start here' : greeting })}
    ${shelf('Recently added', recentAlbums)}
    ${topHtml ? shelf('Most played', topHtml) : ''}
    ${shelf('Your artists', artists)}
    ${pls ? shelf('Playlists', pls) : ''}`;
}

function viewExplore() {
  if (!state.songs.length) return emptyLibrary();
  const chips = ['', ...state.genres].map((g) =>
    `<button class="chip${state.exploreGenre === g ? ' active' : ''}" data-genre="${esc(g)}">${g ? esc(g) : 'All'}</button>`).join('');
  let body = '';
  if (state.exploreGenre) {
    const songs = state.songs.filter((s) => s.genre === state.exploreGenre);
    const ctx = setCtx('explore-genre', songs.map((s) => s.id));
    body = `<section class="section"><div class="section-head"><div class="section-title">${esc(state.exploreGenre)}</div>
      <button class="section-more" data-act="shuffle-ctx" data-ctxid="${ctx}">Shuffle</button></div>
      <div class="rows">${songs.map((s, i) => songRow(s, ctx, i)).join('')}</div></section>`;
  } else {
    const albums = [...state.albums.values()].sort((a, b) => a.artist.localeCompare(b.artist) || (a.year || 0) - (b.year || 0))
      .map((a) => card({ go: `#/album/${a.key}`, art: a.songs[0].id, kind: 'album', title: a.title, sub: `${a.artist}${a.year ? ' • ' + a.year : ''}` })).join('');
    const artists = [...state.artists.values()].sort((a, b) => a.name.localeCompare(b.name))
      .map((a) => card({ go: `#/artist/${encodeURIComponent(a.name)}`, art: a.songs[0]?.id, kind: 'artist', round: true, title: a.name, sub: `${a.songs.length} songs` })).join('');
    body = `${albums ? shelf('Albums', albums, { grid: true }) : ''}${shelf('Artists', artists, { grid: true })}`;
  }
  return `<div class="chips" style="margin-top:8px">${chips}</div>${body}`;
}

function viewLibrary() {
  const tabs = [['playlists', 'Playlists'], ['songs', 'Songs'], ['albums', 'Albums'], ['artists', 'Artists'], ['downloads', 'Downloads']];
  const chips = tabs.map(([id, label]) => `<button class="chip${state.libTab === id ? ' active' : ''}" data-libtab="${id}">${label}</button>`).join('');
  let body = '';
  const t = state.libTab;
  if (t === 'songs') {
    if (!state.songs.length) body = emptyLibrary();
    else {
      const songs = [...state.songs].sort(state.songSort === 'recent'
        ? (a, b) => (b.addedAt || 0) - (a.addedAt || 0)
        : (a, b) => a.title.localeCompare(b.title));
      const ctx = setCtx('lib-songs', songs.map((s) => s.id));
      body = `<section class="section"><div class="section-head">
          <div><div class="section-eyebrow">${songs.length} songs</div><div class="section-title">All songs</div></div>
          <div style="display:flex;gap:8px">
            <button class="section-more" data-act="sort-toggle">${state.songSort === 'recent' ? 'Recently added' : 'A–Z'}</button>
            <button class="section-more" data-act="shuffle-ctx" data-ctxid="${ctx}">Shuffle</button>
            <button class="section-more" data-act="play-ctx" data-ctxid="${ctx}">Play all</button>
          </div></div>
        <div class="rows">${songs.map((s, i) => songRow(s, ctx, i)).join('')}</div></section>`;
    }
  } else if (t === 'albums') {
    const albums = [...state.albums.values()].sort((a, b) => a.artist.localeCompare(b.artist) || (a.year || 0) - (b.year || 0));
    body = albums.length
      ? shelf('Albums', albums.map((a) => card({ go: `#/album/${a.key}`, art: a.songs[0].id, kind: 'album', title: a.title, sub: `${a.artist}${a.year ? ' • ' + a.year : ''}` })).join(''), { grid: true })
      : `<div class="empty"><h3>No albums yet</h3><p>Album pages appear automatically from your files' tags.</p></div>`;
  } else if (t === 'artists') {
    const artists = [...state.artists.values()].sort((a, b) => a.name.localeCompare(b.name));
    body = artists.length
      ? shelf('Artists', artists.map((a) => card({ go: `#/artist/${encodeURIComponent(a.name)}`, art: a.songs[0]?.id, kind: 'artist', round: true, title: a.name, sub: `${a.songs.length} songs` })).join(''), { grid: true })
      : `<div class="empty"><h3>No artists yet</h3></div>`;
  } else if (t === 'playlists') {
    const cards = state.playlists.map((p) => card({ go: `#/playlist/${p.id}`, art: plCover(p), title: p.name, sub: `${p.songIds.length} songs` })).join('');
    body = `<section class="section"><div class="section-head"><div class="section-title">Playlists</div>
      ${state.offline ? '' : `<button class="section-more" data-act="new-playlist">${'+ New playlist'}</button>`}</div>
      ${cards ? `<div class="gridwrap">${cards}</div>` : `<div class="empty">${icon('pladd')}<h3>No playlists yet</h3><p>Create one to group your favorite songs.</p>${state.offline ? '' : `<button class="btn-pill solid" data-act="new-playlist">${icon('plus')}<span>New playlist</span></button>`}</div>`}
    </section>`;
  } else if (t === 'downloads') {
    const dls = state.songs.filter((s) => DL.set.has(s.id));
    const ctx = setCtx('lib-dl', dls.map((s) => s.id));
    body = dls.length
      ? `<section class="section"><div class="section-head">
          <div><div class="section-eyebrow">${dls.length} songs stored on this device</div><div class="section-title">Downloads</div></div>
          <div style="display:flex;gap:8px">
            <button class="section-more" data-act="shuffle-ctx" data-ctxid="${ctx}">Shuffle</button>
            <button class="section-more" data-act="rm-all-dl">Remove all</button>
          </div></div>
        <div class="rows">${dls.map((s, i) => songRow(s, ctx, i)).join('')}</div></section>`
      : `<div class="empty">${icon('download')}<h3>No downloads yet</h3><p>Use the ⋮ menu on any song, album or playlist and choose “Download” to keep it available offline on this device.</p></div>`;
  }
  return `<div class="tabs">${chips}</div>${body}`;
}

function viewSearch() {
  const q = state.q.trim().toLowerCase();
  const head = `<div class="section" style="margin-top:6px">
    <div class="searchbox" style="display:flex;width:100%"><span class="searchbox-icon">${icon('search')}</span>
    <input id="pageSearch" type="search" placeholder="Search songs, albums, artists" autocomplete="off"></div></div>`;
  if (!q) return head + `<div class="search-hint">Search across everything you've uploaded — songs, albums, artists and playlists.</div>`;
  const m = (str) => (str || '').toLowerCase().includes(q);
  const songs = state.songs.filter((s) => m(s.title) || m(s.artist) || m(s.album)).slice(0, 25);
  const ctx = setCtx('search', songs.map((s) => s.id));
  const albums = [...state.albums.values()].filter((a) => m(a.title) || m(a.artist)).slice(0, 12);
  const artists = [...state.artists.values()].filter((a) => m(a.name)).slice(0, 12);
  const pls = state.playlists.filter((p) => m(p.name));
  const none = !songs.length && !albums.length && !artists.length && !pls.length;
  return head + (none ? `<div class="search-hint">No results for “${esc(state.q)}”.</div>` : `
    ${songs.length ? `<section class="section"><div class="section-head"><div class="section-title">Songs</div></div><div class="rows">${songs.map((s, i) => songRow(s, ctx, i)).join('')}</div></section>` : ''}
    ${albums.length ? shelf('Albums', albums.map((a) => card({ go: `#/album/${a.key}`, art: a.songs[0].id, kind: 'album', title: a.title, sub: a.artist })).join('')) : ''}
    ${artists.length ? shelf('Artists', artists.map((a) => card({ go: `#/artist/${encodeURIComponent(a.name)}`, art: a.songs[0]?.id, kind: 'artist', round: true, title: a.name, sub: `${a.songs.length} songs` })).join('')) : ''}
    ${pls.length ? shelf('Playlists', pls.map((p) => card({ go: `#/playlist/${p.id}`, art: plCover(p), title: p.name, sub: `${p.songIds.length} songs` })).join('')) : ''}`);
}

function heroHtml(o) {
  // o: {art (song id), kind, kindLabel, title, subHtml, actions, round}
  return `<div class="hero${o.round ? ' round' : ''}">
    <div class="hero-art">${artImg(o.art, o.kind)}</div>
    <div class="hero-info">
      <div class="hero-kind">${esc(o.kindLabel)}</div>
      <h1 class="hero-title">${esc(o.title)}</h1>
      <div class="hero-sub">${o.subHtml || ''}</div>
      <div class="hero-actions">${o.actions || ''}</div>
    </div>
  </div>`;
}

function dlBtn(ids, colId) {
  const all = ids.length && ids.every((id) => DL.set.has(id));
  return `<button class="btn-pill ghost${all ? ' on' : ''}" data-act="dl-col" data-colid="${colId}" title="Download for offline">
    ${icon(all ? 'check' : 'download')}<span>${all ? 'Downloaded' : 'Download'}</span></button>`;
}

function viewAlbum(param) {
  const al = state.albums.get(encodeURIComponent(param)) || state.albums.get(param);
  if (!al) return `<div class="empty"><h3>Album not found</h3></div>`;
  const ids = al.songs.map((s) => s.id);
  const ctx = setCtx('album', ids); state.ctx['col-album'] = ids;
  const rows = al.songs.map((s, i) => songRow(s, ctx, i, { num: s.track || i + 1, sub: esc(s.artist), mctx: '' })).join('');
  return heroHtml({
    art: al.songs[0].id, kind: 'album', kindLabel: 'Album', title: al.title,
    subHtml: `<a href="#/artist/${encodeURIComponent(al.artist)}">${esc(al.artist)}</a> • ${al.year || ''}${al.year ? ' • ' : ''}${al.songs.length} songs, ${fmtLong(al.dur)}`,
    actions: `<button class="btn-pill solid" data-act="play-ctx" data-ctxid="${ctx}">${icon('play')}<span>Play</span></button>
      <button class="btn-pill ghost" data-act="shuffle-ctx" data-ctxid="${ctx}">${icon('shuffle')}<span>Shuffle</span></button>
      ${dlBtn(ids, 'col-album')}
      <button class="icon-btn" data-menu-col="col-album" data-coltitle="${esc(al.title)}" data-colkind="album">${icon('more')}</button>`,
  }) + `<div class="rows" style="margin-top:14px">${rows}</div>`;
}

function viewArtist(param) {
  const ar = state.artists.get(param);
  if (!ar) return `<div class="empty"><h3>Artist not found</h3></div>`;
  const songs = [...ar.songs].sort((a, b) => (state.plays[b.id] || 0) - (state.plays[a.id] || 0) || a.title.localeCompare(b.title));
  const ids = songs.map((s) => s.id);
  const ctx = setCtx('artist', ids); state.ctx['col-artist'] = ids;
  const albums = [...ar.albums].map((k) => state.albums.get(k)).filter(Boolean).sort((a, b) => (b.year || 0) - (a.year || 0));
  const rows = songs.map((s, i) => songRow(s, ctx, i, { sub: `${esc(s.album || 'Single')}${state.plays[s.id] ? ' • ' + state.plays[s.id] + ' plays' : ''}` })).join('');
  return heroHtml({
    art: songs[0]?.id, kind: 'artist', kindLabel: 'Artist', title: ar.name, round: true,
    subHtml: `${songs.length} songs${albums.length ? ` • ${albums.length} album${albums.length > 1 ? 's' : ''}` : ''}`,
    actions: `<button class="btn-pill solid" data-act="play-ctx" data-ctxid="${ctx}">${icon('play')}<span>Play</span></button>
      <button class="btn-pill ghost" data-act="shuffle-ctx" data-ctxid="${ctx}">${icon('shuffle')}<span>Shuffle</span></button>
      ${dlBtn(ids, 'col-artist')}`,
  })
  + (albums.length ? shelf('Albums', albums.map((a) => card({ go: `#/album/${a.key}`, art: a.songs[0].id, kind: 'album', title: a.title, sub: a.year ? String(a.year) : 'Album' })).join('')) : '')
  + `<section class="section"><div class="section-head"><div class="section-title">Songs</div></div><div class="rows">${rows}</div></section>`;
}

function viewPlaylist(id) {
  const p = state.playlists.find((x) => x.id === id);
  if (!p) return `<div class="empty"><h3>Playlist not found</h3></div>`;
  const songs = p.songIds.map((sid) => state.byId[sid]).filter(Boolean);
  const ids = songs.map((s) => s.id);
  const ctx = setCtx('playlist', ids); state.ctx['col-pl'] = ids;
  const dur = songs.reduce((t, s) => t + (s.duration || 0), 0);
  const rows = songs.map((s, i) => songRow(s, ctx, i, { mctx: `pl:${p.id}` })).join('');
  return heroHtml({
    art: plCover(p), kind: 'playlist', kindLabel: 'Playlist', title: p.name,
    subHtml: `${songs.length} songs${songs.length ? `, ${fmtLong(dur)}` : ''}`,
    actions: `<button class="btn-pill solid" data-act="play-ctx" data-ctxid="${ctx}">${icon('play')}<span>Play</span></button>
      <button class="btn-pill ghost" data-act="shuffle-ctx" data-ctxid="${ctx}">${icon('shuffle')}<span>Shuffle</span></button>
      ${dlBtn(ids, 'col-pl')}
      <button class="icon-btn" data-menu-col="col-pl" data-coltitle="${esc(p.name)}" data-colkind="playlist" data-plid="${p.id}">${icon('more')}</button>`,
  }) + (songs.length
    ? `<div class="rows" style="margin-top:14px">${rows}</div>`
    : `<div class="empty">${icon('note')}<h3>Nothing here yet</h3><p>Use the ⋮ menu on any song and choose “Add to playlist”.</p></div>`);
}

/* ---------- playing indicator ---------- */
function markPlaying() {
  const cur = P.current();
  $$('#view .row, .np-panel .row').forEach((r) => {
    const isCur = cur && r.dataset.sid === cur.id;
    r.classList.toggle('playing', !!isCur);
    const art = $('.row-art', r);
    const old = art && $('.eq', art);
    if (old) old.remove();
    if (isCur && art) {
      const eq = document.createElement('span');
      eq.className = 'eq';
      eq.innerHTML = `<span class="eqbars${audio.paused ? ' paused' : ''}"><i></i><i></i><i></i></span>`;
      art.appendChild(eq);
    }
  });
}
function refreshDlMarks() {
  $$('[data-dlmark]').forEach((el) => { el.hidden = !DL.set.has(el.dataset.dlmark); });
}

/* ---------- player ---------- */
const audio = $('#audio');
const prefs = (() => { try { return JSON.parse(localStorage.getItem('tv_prefs') || '{}'); } catch { return {}; } })();
const savePrefs = () => { try { localStorage.setItem('tv_prefs', JSON.stringify({ autoplay: P.autoplay, repeat: P.repeat })); } catch {} };

const P = {
  queue: [], i: -1, orig: null,
  shuffle: false, repeat: prefs.repeat || 0, autoplay: prefs.autoplay !== false,
  counted: false,
  current() { return this.i >= 0 ? state.byId[this.queue[this.i]] : null; },
  playIds(ids, start = 0, doShuffle = false) {
    ids = ids.filter((id) => state.byId[id]);
    if (!ids.length) return;
    if (doShuffle) {
      const first = ids[start];
      this.queue = [first, ...shuffled(ids.filter((_, x) => x !== start))];
      this.i = 0; this.shuffle = true; this.orig = [...ids];
    } else {
      this.queue = [...ids]; this.i = start; this.shuffle = false; this.orig = null;
    }
    this.load(true);
  },
  load(autoplayNow) {
    const s = this.current();
    if (!s) return;
    this.counted = false;
    audio.src = `/api/stream/${s.id}`;
    if (autoplayNow) audio.play().catch(() => {});
    updatePlayerUi();
    NP.onSongChange();
    setMediaSession(s);
  },
  toggle() {
    if (!this.current()) { // nothing loaded: play everything
      const all = state.songs.map((s) => s.id);
      if (all.length) this.playIds(all, 0, true);
      return;
    }
    if (audio.paused) audio.play().catch(() => {}); else audio.pause();
  },
  jump(i) { if (i >= 0 && i < this.queue.length) { this.i = i; this.load(true); } },
  next(user = true) {
    if (!this.queue.length) return;
    if (this.repeat === 2 && !user) { audio.currentTime = 0; audio.play().catch(() => {}); return; }
    if (this.i < this.queue.length - 1) { this.i++; this.load(true); return; }
    if (this.repeat === 1) { this.i = 0; this.load(true); return; }
    if (this.autoplay) {
      const added = this.extendRelated();
      if (added) { this.i++; this.load(true); return; }
    }
    if (user) { this.i = 0; this.load(true); } else { audio.pause(); updatePlayerUi(); }
  },
  prev() {
    if (audio.currentTime > 3 || this.i <= 0) { audio.currentTime = 0; return; }
    this.i--; this.load(true);
  },
  extendRelated() {
    const cur = this.current(); if (!cur) return 0;
    const recent = new Set(this.queue.slice(-40));
    let pool = state.songs.filter((s) => !recent.has(s.id) && (s.artist === cur.artist || s.albumArtist === cur.albumArtist));
    if (pool.length < 5) {
      const g = cur.genre && state.songs.filter((s) => !recent.has(s.id) && s.genre === cur.genre);
      if (g && g.length) pool = pool.concat(g);
    }
    if (!pool.length) pool = state.songs.filter((s) => !recent.has(s.id));
    if (!pool.length && state.songs.length > 1) pool = state.songs.filter((s) => s.id !== cur.id);
    const add = shuffled([...new Set(pool)]).slice(0, 20).map((s) => s.id);
    this.queue.push(...add);
    return add.length;
  },
  playNext(ids) {
    ids = [].concat(ids).filter((id) => state.byId[id]);
    if (!this.current()) return this.playIds(ids, 0);
    this.queue.splice(this.i + 1, 0, ...ids);
    NP.renderPanel(); toast('Playing next');
  },
  enqueue(ids) {
    ids = [].concat(ids).filter((id) => state.byId[id]);
    if (!this.current()) return this.playIds(ids, 0);
    this.queue.push(...ids);
    NP.renderPanel(); toast('Added to queue');
  },
  removeAt(i) {
    if (i === this.i) return;
    this.queue.splice(i, 1);
    if (i < this.i) this.i--;
    NP.renderPanel();
  },
  toggleShuffle() {
    if (!this.queue.length) { this.shuffle = !this.shuffle; updatePlayerUi(); return; }
    const curId = this.queue[this.i];
    if (!this.shuffle) {
      this.orig = [...this.queue];
      const rest = this.queue.filter((_, x) => x !== this.i);
      this.queue = [curId, ...shuffled(rest)];
      this.i = 0; this.shuffle = true;
    } else {
      const extras = this.queue.filter((id) => !(this.orig || []).includes(id));
      const base = (this.orig || this.queue).filter((id) => this.queue.includes(id) || extras.includes(id));
      this.queue = [...new Set([...base, ...extras])];
      this.i = Math.max(0, this.queue.indexOf(curId));
      this.shuffle = false;
    }
    updatePlayerUi(); NP.renderPanel();
  },
  cycleRepeat() { this.repeat = (this.repeat + 1) % 3; savePrefs(); updatePlayerUi(); },
  setAutoplay(v) { this.autoplay = v; savePrefs(); },
};

function setMediaSession(s) {
  if (!('mediaSession' in navigator)) return;
  navigator.mediaSession.metadata = new MediaMetadata({
    title: s.title, artist: s.artist, album: s.album || 'TuneVault',
    artwork: [{ src: cov(s.id), sizes: '512x512', type: 'image/jpeg' }],
  });
  navigator.mediaSession.setActionHandler('play', () => audio.play().catch(() => {}));
  navigator.mediaSession.setActionHandler('pause', () => audio.pause());
  navigator.mediaSession.setActionHandler('previoustrack', () => P.prev());
  navigator.mediaSession.setActionHandler('nexttrack', () => P.next(true));
  try { navigator.mediaSession.setActionHandler('seekto', (d) => { if (d.seekTime != null) audio.currentTime = d.seekTime; }); } catch {}
}

/* audio events */
let seeking = false;
audio.addEventListener('timeupdate', () => {
  const s = P.current(); if (!s) return;
  const dur = audio.duration || s.duration || 0;
  const t = audio.currentTime || 0;
  $('#pbFill').style.width = dur ? `${(t / dur) * 100}%` : '0%';
  if (!seeking) {
    const seek = $('#npSeek');
    const v = dur ? Math.round((t / dur) * 1000) : 0;
    seek.value = v; seek.style.setProperty('--fill', `${v / 10}%`);
    $('#npCur').textContent = fmtT(t);
    $('#npDur').textContent = fmtT(dur);
  }
  if (!P.counted && t > 5) {
    P.counted = true;
    state.plays[s.id] = (state.plays[s.id] || 0) + 1;
    state.recents = [s.id, ...(state.recents || []).filter((x) => x !== s.id)].slice(0, 100);
    if (!state.offline) api(`/api/played/${s.id}`, { method: 'POST' }).catch(() => {});
  }
  NP.syncLyrics(t);
});
audio.addEventListener('ended', () => P.next(false));
audio.addEventListener('play', updatePlayIcons);
audio.addEventListener('pause', updatePlayIcons);
audio.addEventListener('error', () => { if (P.current()) toast('Could not play this song'); });

function updatePlayIcons() {
  const playing = !audio.paused;
  $('#pbPlay').innerHTML = icon(playing ? 'pause' : 'play');
  $('#npPlay').innerHTML = icon(playing ? 'pause' : 'play');
  $$('.eqbars').forEach((e) => e.classList.toggle('paused', !playing));
  if ('mediaSession' in navigator) navigator.mediaSession.playbackState = playing ? 'playing' : 'paused';
}

function updatePlayerUi() {
  const s = P.current();
  const bar = $('#playerbar');
  if (!s) { bar.classList.add('hidden'); updatePlayIcons(); return; }
  bar.classList.remove('hidden');
  $('#pbTitle').textContent = s.title;
  $('#pbArtist').textContent = s.artist;
  const img = $('#pbCover');
  img.src = cov(s.id) + '?v=' + s.id.slice(0, 4);
  img.onerror = () => { img.removeAttribute('src'); };
  NP.update();
  updatePlayIcons();
  markPlaying();
}

/* ---------- now playing (full screen) ---------- */
const NP = {
  open: false, lyricsCache: {}, parsedLyrics: null,
  show() {
    if (!P.current()) return;
    this.open = true;
    $('#nowplaying').classList.remove('hidden');
    this.update(); this.renderPanel();
  },
  hide() { this.open = false; $('#nowplaying').classList.add('hidden'); },
  onSongChange() { this.parsedLyrics = null; if (this.open) { this.update(); this.renderPanel(); } this.updateButtons(); },
  update() {
    const s = P.current(); if (!s) return;
    $('#npTitle').textContent = s.title;
    $('#npArtist').innerHTML = `<a href="#/artist/${encodeURIComponent(s.artist)}" data-npnav>${esc(s.artist)}</a>`;
    const img = $('#npCover');
    img.src = cov(s.id) + '?v=' + s.id.slice(0, 4);
    img.onerror = () => { img.removeAttribute('src'); };
    $('#nowplaying').style.setProperty('--np-tint', tintFor(s.id));
    this.updateButtons();
  },
  updateButtons() {
    const s = P.current(); if (!s) return;
    $('#npShuffle').classList.toggle('active-accent', P.shuffle);
    $('#npRepeat').classList.toggle('active-accent', P.repeat > 0);
    $('#npRepeat').innerHTML = icon(P.repeat === 2 ? 'repeat1' : 'repeat');
    const dl = DL.set.has(s.id);
    $('#npDownload').innerHTML = icon(dl ? 'check' : 'download');
    $('#npDownload').classList.toggle('active-accent', dl);
  },
  setTab(tab) {
    state.npTab = tab;
    $$('.np-tabs button').forEach((b) => b.classList.toggle('active', b.dataset.nptab === tab));
    this.renderPanel();
  },
  renderPanel() {
    const panel = $('#npPanel');
    if (state.npTab === 'queue') panel.innerHTML = this.queueHtml();
    else if (state.npTab === 'lyrics') this.renderLyrics();
    else panel.innerHTML = this.relatedHtml();
    markPlaying();
  },
  queueHtml() {
    const rows = P.queue.map((id, i) => {
      const s = state.byId[id]; if (!s) return '';
      const now = i === P.i;
      return `<div class="row${now ? ' playing' : ''}" data-qi="${i}" role="button" tabindex="0">
        <div class="row-art">${artImg(s.id)}</div>
        <div class="row-main"><div class="row-title">${esc(s.title)}</div><div class="row-sub">${esc(s.artist)}</div></div>
        <div class="row-dur"><span class="dur-num">${fmtT(s.duration)}</span></div>
        ${now ? '' : `<button class="icon-btn" data-qremove="${i}" title="Remove">${icon('close')}</button>`}
      </div>`;
    }).join('');
    return `<div class="autoplay-line"><span>Autoplay — keep the music going with similar songs</span>
        <button class="switch${P.autoplay ? ' on' : ''}" data-act="toggle-autoplay" role="switch" aria-checked="${P.autoplay}"></button></div>
      <div class="rows">${rows}</div>`;
  },
  relatedHtml() {
    const cur = P.current(); if (!cur) return '';
    const rel = state.songs.filter((s) => s.id !== cur.id && (s.artist === cur.artist || s.genre && s.genre === cur.genre)).slice(0, 25);
    if (!rel.length) return `<div class="search-hint">No related songs found.</div>`;
    const ctx = setCtx('np-related', rel.map((s) => s.id));
    return `<div class="rows">${rel.map((s, i) => songRow(s, ctx, i, { sub: esc(s.artist) })).join('')}</div>`;
  },
  async renderLyrics() {
    const s = P.current(); if (!s) return;
    const panel = $('#npPanel');
    if (state.npTab !== 'lyrics') return;
    if (this.lyricsCache[s.id] === undefined) {
      panel.innerHTML = `<div class="search-hint">Loading lyrics…</div>`;
      try {
        if (state.offline) {
          let meta = null; try { meta = (await idb.all()).find((m) => m.id === s.id); } catch {}
          this.lyricsCache[s.id] = { lyrics: (meta && meta.lyricsText) || '', genius: null };
        } else {
          this.lyricsCache[s.id] = await api(`/api/lyrics/${s.id}`);
        }
      } catch { this.lyricsCache[s.id] = { lyrics: '', genius: null }; }
    }
    if (state.npTab !== 'lyrics' || P.current()?.id !== s.id) return;
    const data = this.lyricsCache[s.id];
    const genius = data.genius ? `<a class="genius-card" href="${esc(data.genius.url)}" target="_blank" rel="noopener">
        ${data.genius.thumb ? `<img src="${esc(data.genius.thumb)}" alt="">` : ''}
        <div class="g-main"><div class="g-t">${esc(data.genius.title || s.title)}</div><div class="g-s">Read full lyrics on Genius</div></div>
        <span class="genius-badge">GENIUS</span></a>` : '';
    if (data.lyrics && data.lyrics.trim()) {
      this.parsedLyrics = parseLRC(data.lyrics);
      let body;
      if (this.parsedLyrics) {
        body = `<div class="lyrics synced" id="lyricsBox">${this.parsedLyrics.map((l, i) => `<div class="lline" data-lt="${l.t}" data-li="${i}">${esc(l.text) || '&nbsp;'}</div>`).join('')}</div>`;
      } else {
        body = `<div class="lyrics">${esc(data.lyrics)}</div>`;
      }
      panel.innerHTML = genius + body + `<div class="lyrics-tools">${state.offline ? '' : `<button class="btn-pill ghost" data-act="edit-lyrics" data-sid="${s.id}">${icon('edit')}<span>Edit</span></button>`}</div>`;
    } else {
      this.parsedLyrics = null;
      panel.innerHTML = genius + `<div class="empty" style="padding:34px 10px">${icon('note')}<h3>No lyrics yet</h3>
        <p>${state.genius && !data.genius ? 'No match found on Genius.' : state.genius ? 'Open the Genius match above.' : ''}</p>
        ${state.offline ? '' : `<button class="btn-pill ghost" data-act="edit-lyrics" data-sid="${s.id}">${icon('edit')}<span>Add lyrics</span></button>`}</div>`;
    }
  },
  syncLyrics(t) {
    if (!this.open || state.npTab !== 'lyrics' || !this.parsedLyrics) return;
    const box = $('#lyricsBox'); if (!box) return;
    let idx = -1;
    for (let i = 0; i < this.parsedLyrics.length; i++) { if (this.parsedLyrics[i].t <= t + 0.15) idx = i; else break; }
    const lines = box.children;
    if (box._active === idx) return;
    box._active = idx;
    for (let i = 0; i < lines.length; i++) lines[i].classList.toggle('now', i === idx);
    if (idx >= 0 && lines[idx]) lines[idx].scrollIntoView({ block: 'center', behavior: 'smooth' });
  },
};

function parseLRC(text) {
  const lines = text.split(/\r?\n/);
  const out = [];
  const re = /\[(\d{1,2}):(\d{2})(?:[.:](\d{1,3}))?\]/g;
  let has = false;
  for (const line of lines) {
    let m, times = [];
    re.lastIndex = 0;
    while ((m = re.exec(line))) { times.push(+m[1] * 60 + +m[2] + (m[3] ? +('0.' + m[3]) : 0)); has = true; }
    const txt = line.replace(re, '').trim();
    for (const t of times) out.push({ t, text: txt });
  }
  if (!has || out.length < 3) return null;
  return out.sort((a, b) => a.t - b.t);
}

/* color tint per cover (stable hash → hue) */
function tintFor(id) {
  let h = 0; for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) % 360;
  return `hsl(${h} 45% 24%)`;
}

/* ---------- context menu (sheet) ---------- */
function closeSheet() { $('#sheet').classList.add('hidden'); $('#overlay').classList.add('hidden'); $$('.menu-open').forEach((e) => e.classList.remove('menu-open')); }
function sheetItem(ic, label, act, cls = '') { return `<button class="sheet-item ${cls}" ${act}>${icon(ic)}<span>${label}</span></button>`; }

function openSongMenu(s, mctx, anchorRow) {
  const dl = DL.set.has(s.id);
  const inPl = mctx && mctx.startsWith('pl:') ? mctx.slice(3) : '';
  const items = [
    sheetItem('qnext', 'Play next', `data-do="playnext" data-sid="${s.id}"`),
    sheetItem('note', 'Add to queue', `data-do="enqueue" data-sid="${s.id}"`),
    sheetItem('pladd', 'Add to playlist', `data-do="addpl" data-sid="${s.id}"`),
    sheetItem(dl ? 'check' : 'download', dl ? 'Remove download' : 'Download', `data-do="dl" data-sid="${s.id}"`),
    !state.offline ? `<a class="sheet-item" href="/api/download/${s.id}" download>${icon('down')}<span>Save file to device</span></a>` : '',
    s.album ? sheetItem('album', 'Go to album', `data-do="goalbum" data-sid="${s.id}"`) : '',
    sheetItem('person', 'Go to artist', `data-do="goartist" data-sid="${s.id}"`),
    !state.offline ? sheetItem('edit', 'Edit info', `data-do="edit" data-sid="${s.id}"`) : '',
    inPl ? sheetItem('trash', 'Remove from playlist', `data-do="rmfrompl" data-sid="${s.id}" data-plid="${inPl}"`, 'danger') : '',
    !state.offline ? sheetItem('trash', 'Delete from library', `data-do="delsong" data-sid="${s.id}"`, 'danger') : '',
  ].filter(Boolean).join('');
  const head = `<div class="sheet-head"><img src="${cov(s.id)}" onerror="this.style.visibility='hidden'" alt="">
    <div style="min-width:0"><div class="sh-t">${esc(s.title)}</div><div class="sh-s">${esc(s.artist)}</div></div></div>`;
  showSheet(head + items, anchorRow);
}

function openColMenu(colId, title, kind, plid) {
  const ids = state.ctx[colId] || [];
  const dl = ids.length && ids.every((id) => DL.set.has(id));
  const items = [
    sheetItem('qnext', 'Play next', `data-do="col-playnext" data-colid="${colId}"`),
    sheetItem('note', 'Add to queue', `data-do="col-enqueue" data-colid="${colId}"`),
    sheetItem(dl ? 'check' : 'download', dl ? 'Remove downloads' : 'Download all', `data-do="col-dl" data-colid="${colId}"`),
    kind === 'playlist' && plid && !state.offline ? sheetItem('edit', 'Rename playlist', `data-do="rename-pl" data-plid="${plid}"`) : '',
    kind === 'playlist' && plid && !state.offline ? sheetItem('trash', 'Delete playlist', `data-do="del-pl" data-plid="${plid}"`, 'danger') : '',
  ].filter(Boolean).join('');
  showSheet(`<div class="sheet-head"><div class="sh-t">${esc(title)}</div><div class="sh-s">${kind}</div></div>` + items);
}

function openProfileMenu() {
  const p = state.profile || { name: 'Profile', color: '#5e5ce6' };
  const head = `<div class="sheet-head">
    <span style="width:46px;flex:none">${avatarHtml(p, 'md')}</span>
    <div style="min-width:0"><div class="sh-t">${esc(p.name)}</div><div class="sh-s">${state.offline ? 'Offline' : 'Signed in'}</div></div></div>`;
  const items = state.offline ? [
    sheetItem('logout', 'Sign out', `data-do="household-logout"`),
  ] : [
    sheetItem('swap', 'Switch profile', `data-do="switch-profile"`),
    sheetItem('people', 'Manage profiles', `data-do="manage-profiles"`),
    sheetItem('edit', 'Edit this profile', `data-do="edit-current-profile"`),
    sheetItem('logout', 'Sign out of TuneVault', `data-do="household-logout"`, 'danger'),
  ];
  showSheet(head + items.join(''), $('#profileBtn'));
}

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

/* ---------- playlist picker + modals ---------- */
function closeModal() { $('#modal').classList.add('hidden'); $('#modal').innerHTML = ''; }

function openPlaylistPicker(sid) {
  const rows = state.playlists.map((p) => `<button data-pickpl="${p.id}">${icon('note')}<span>${esc(p.name)}</span><span style="margin-left:auto;color:var(--text3);font-size:12px">${p.songIds.length}</span></button>`).join('');
  $('#modal').innerHTML = `<div class="modal-card"><h3>Add to playlist</h3>
    <div class="pl-pick">
      <button data-newpl-with="${sid}">${icon('plus')}<span>New playlist</span></button>
      ${rows}
    </div>
    <div class="modal-actions"><button class="btn-ghost" data-close-modal>Cancel</button></div></div>`;
  $('#modal').classList.remove('hidden');
}

function openNewPlaylist(withSong) {
  $('#modal').innerHTML = `<div class="modal-card"><h3>New playlist</h3>
    <label>Name</label><input type="text" id="plName" placeholder="My playlist" maxlength="80">
    <div class="modal-actions"><button class="btn-ghost" data-close-modal>Cancel</button>
    <button class="btn-primary" style="width:auto;padding:9px 18px" data-create-pl="${withSong || ''}">Create</button></div></div>`;
  $('#modal').classList.remove('hidden');
  setTimeout(() => $('#plName').focus(), 40);
}

function openRename(plid) {
  const p = state.playlists.find((x) => x.id === plid); if (!p) return;
  $('#modal').innerHTML = `<div class="modal-card"><h3>Rename playlist</h3>
    <label>Name</label><input type="text" id="plName" value="${esc(p.name)}" maxlength="80">
    <div class="modal-actions"><button class="btn-ghost" data-close-modal>Cancel</button>
    <button class="btn-primary" style="width:auto;padding:9px 18px" data-do-rename="${plid}">Save</button></div></div>`;
  $('#modal').classList.remove('hidden');
  setTimeout(() => { const i = $('#plName'); i.focus(); i.select(); }, 40);
}

function openEditSong(sid) {
  const s = state.byId[sid]; if (!s) return;
  $('#modal').innerHTML = `<div class="modal-card"><h3>Edit info</h3>
    <label>Title</label><input type="text" id="eTitle" value="${esc(s.title)}">
    <label>Artist</label><input type="text" id="eArtist" value="${esc(s.artist)}">
    <label>Album</label><input type="text" id="eAlbum" value="${esc(s.album)}">
    <label>Album artist</label><input type="text" id="eAlbumArtist" value="${esc(s.albumArtist)}">
    <div style="display:flex;gap:10px"><div style="flex:1"><label>Genre</label><input type="text" id="eGenre" value="${esc(s.genre)}"></div>
    <div style="width:90px"><label>Year</label><input type="number" id="eYear" value="${s.year || ''}"></div></div>
    <div class="modal-actions"><button class="btn-ghost" data-close-modal>Cancel</button>
    <button class="btn-primary" style="width:auto;padding:9px 18px" data-save-song="${sid}">Save</button></div></div>`;
  $('#modal').classList.remove('hidden');
}

function openEditLyrics(sid) {
  const s = state.byId[sid]; if (!s) return;
  const cur = (NP.lyricsCache[sid] && NP.lyricsCache[sid].lyrics) || s.lyricsText || '';
  $('#modal').innerHTML = `<div class="modal-card"><h3>Lyrics — ${esc(s.title)}</h3>
    <label>Paste lyrics (plain, or [mm:ss] timestamped for sync)</label>
    <textarea id="eLyrics" placeholder="Paste lyrics here…">${esc(cur)}</textarea>
    <div class="modal-actions"><button class="btn-ghost" data-close-modal>Cancel</button>
    <button class="btn-primary" style="width:auto;padding:9px 18px" data-save-lyrics="${sid}">Save</button></div></div>`;
  $('#modal').classList.remove('hidden');
}

/* ---------- upload ---------- */
function openUpload() {
  if (state.offline) { toast('Uploading needs a connection'); return; }
  $('#modal').innerHTML = `<div class="modal-card"><h3>Upload music</h3>
    <div class="dropzone" id="dropzone">${icon('upload')}<div><b>Tap to choose files</b> or drag them here</div>
      <div style="font-size:12.5px;margin-top:6px">MP3, M4A, AAC, FLAC, OGG, OPUS, WAV — tags &amp; cover art are read automatically.</div></div>
    <div class="upl-progress hidden" id="uplProgress"><div class="upl-bar"><i id="uplBar"></i></div><div class="upl-status" id="uplStatus"></div></div>
    <div class="modal-actions"><button class="btn-ghost" data-close-modal>Done</button></div></div>`;
  $('#modal').classList.remove('hidden');
  const dz = $('#dropzone');
  dz.addEventListener('click', () => $('#filePick').click());
  ['dragover', 'dragenter'].forEach((e) => dz.addEventListener(e, (ev) => { ev.preventDefault(); dz.classList.add('drag'); }));
  ['dragleave', 'drop'].forEach((e) => dz.addEventListener(e, () => dz.classList.remove('drag')));
  dz.addEventListener('drop', (ev) => { ev.preventDefault(); if (ev.dataTransfer.files.length) uploadFiles(ev.dataTransfer.files); });
}

function uploadFiles(files) {
  const fd = new FormData();
  [...files].forEach((f) => fd.append('files', f));
  $('#uplProgress')?.classList.remove('hidden');
  const bar = $('#uplBar'), status = $('#uplStatus');
  if (status) status.textContent = `Uploading ${files.length} file${files.length > 1 ? 's' : ''}…`;
  const xhr = new XMLHttpRequest();
  xhr.open('POST', '/api/upload');
  xhr.withCredentials = true;
  xhr.upload.onprogress = (e) => { if (e.lengthComputable && bar) bar.style.width = `${(e.loaded / e.total) * 92}%`; };
  xhr.onload = async () => {
    if (bar) bar.style.width = '100%';
    if (xhr.status === 401) { showLogin(); return; }
    let res = {};
    try { res = JSON.parse(xhr.responseText); } catch {}
    const added = res.added?.length || 0, failed = res.failed?.length || 0;
    if (status) status.textContent = `Added ${added} song${added !== 1 ? 's' : ''}${failed ? `, ${failed} failed` : ''}.`;
    await loadLibrary();
    renderRoute();
    toast(added ? `Added ${added} song${added !== 1 ? 's' : ''} to your vault` : 'No songs added');
    if (bar) setTimeout(() => { bar.style.width = '0%'; }, 800);
  };
  xhr.onerror = () => { if (status) status.textContent = 'Upload failed. Check your connection.'; };
  xhr.send(fd);
}
$('#filePick').addEventListener('change', (e) => { if (e.target.files.length) uploadFiles(e.target.files); e.target.value = ''; });

/* ---------- context resolution for play actions ---------- */
function ctxIds(id) { return state.ctx[id] || []; }

/* ---------- global click handling ---------- */
document.addEventListener('click', async (e) => {
  const t = e.target;

  // song menu button
  const menuBtn = t.closest('[data-menu-song]');
  if (menuBtn) { e.stopPropagation(); const s = state.byId[menuBtn.dataset.menuSong]; const row = menuBtn.closest('.row'); if (row) row.classList.add('menu-open'); if (s) openSongMenu(s, menuBtn.dataset.mctx, menuBtn.closest('.row')); return; }
  const colBtn = t.closest('[data-menu-col]');
  if (colBtn) { e.stopPropagation(); openColMenu(colBtn.dataset.menuCol, colBtn.dataset.coltitle, colBtn.dataset.colkind, colBtn.dataset.plid); return; }

  // card play
  const cp = t.closest('[data-cardplay]');
  if (cp) { e.stopPropagation(); const card = cp.closest('[data-playctx]'); if (card) P.playIds(ctxIds(card.dataset.playctx), +card.dataset.playi || 0); return; }

  // navigation card
  const go = t.closest('[data-go]');
  if (go && !t.closest('[data-cardplay]')) { nav(go.dataset.go); return; }
  const playcard = t.closest('[data-playctx]');
  if (playcard && !go) { P.playIds(ctxIds(playcard.dataset.playctx), +playcard.dataset.playi || 0); return; }

  // song row
  const row = t.closest('.row[data-sid]');
  if (row && !t.closest('button') && !t.closest('a')) { P.playIds(ctxIds(row.dataset.ctx), +row.dataset.i || 0); return; }

  // queue rows
  const qrow = t.closest('[data-qi]');
  if (qrow && !t.closest('[data-qremove]')) { P.jump(+qrow.dataset.qi); return; }
  const qrem = t.closest('[data-qremove]');
  if (qrem) { e.stopPropagation(); P.removeAt(+qrem.dataset.qremove); return; }

  // lyric line seek
  const lline = t.closest('.lline[data-lt]');
  if (lline) { audio.currentTime = +lline.dataset.lt; if (audio.paused) audio.play().catch(() => {}); return; }

  // sheet actions
  const doEl = t.closest('[data-do]');
  if (doEl) { await handleDo(doEl); return; }

  // generic acts
  const act = t.closest('[data-act]');
  if (act) { await handleAct(act); return; }

  // chips / tabs
  const genre = t.closest('[data-genre]'); if (genre) { state.exploreGenre = genre.dataset.genre; renderRoute(); return; }
  const libtab = t.closest('[data-libtab]'); if (libtab) { state.libTab = libtab.dataset.libtab; renderRoute(); return; }

  // playlist picker
  const pick = t.closest('[data-pickpl]');
  if (pick) { await addToPlaylist(pick.dataset.pickpl, state.ctxSong); closeModal(); return; }
  const newWith = t.closest('[data-newpl-with]'); if (newWith) { openNewPlaylist(newWith.dataset.newplWith); return; }
  const createPl = t.closest('[data-create-pl]'); if (createPl) { await createPlaylist($('#plName').value, createPl.dataset.createPl); return; }
  const doRename = t.closest('[data-do-rename]'); if (doRename) { await renamePlaylist(doRename.dataset.doRename, $('#plName').value); return; }
  const saveProfile = t.closest('[data-save-profile]'); if (saveProfile) { await Profiles.save(saveProfile.dataset.saveProfile || null); return; }
  const delProfile = t.closest('[data-delete-profile]'); if (delProfile) { await Profiles.remove(delProfile.dataset.deleteProfile); return; }
  const saveSong = t.closest('[data-save-song]'); if (saveSong) { await saveSongEdit(saveSong.dataset.saveSong); return; }
  const saveLyr = t.closest('[data-save-lyrics]'); if (saveLyr) { await saveLyrics(saveLyr.dataset.saveLyrics); return; }
  if (t.closest('[data-close-modal]')) { closeModal(); return; }

  // NP tab
  const nptab = t.closest('[data-nptab]'); if (nptab) { NP.setTab(nptab.dataset.nptab); return; }
  if (t.closest('[data-npnav]')) { NP.hide(); return; }
});

async function handleDo(el) {
  const d = el.dataset;
  const sid = d.sid;
  closeSheet();
  switch (d.do) {
    case 'playnext': P.playNext(sid); break;
    case 'enqueue': P.enqueue(sid); break;
    case 'addpl': state.ctxSong = sid; openPlaylistPicker(sid); break;
    case 'dl': {
      const s = state.byId[sid];
      if (DL.set.has(sid)) { await DL.remove(sid); toast('Download removed'); }
      else { const tt = toast('Downloading…', true); try { await DL.add(s); toast('Downloaded'); } catch { toast('Download failed'); } tt.remove(); }
      renderRoute(); NP.updateButtons(); break;
    }
    case 'goalbum': { const s = state.byId[sid]; if (s && s.album) nav(`#/album/${albumOf(s)}`); break; }
    case 'goartist': { const s = state.byId[sid]; if (s) nav(`#/artist/${encodeURIComponent(s.artist)}`); break; }
    case 'edit': openEditSong(sid); break;
    case 'delsong': if (confirm('Delete this song from your library? The file will be removed from the server.')) { await api(`/api/songs/${sid}`, { method: 'DELETE' }); await DL.remove(sid); await loadLibrary(); if (P.current()?.id === sid) P.next(true); renderRoute(); toast('Deleted'); } break;
    case 'rmfrompl': await api(`/api/playlists/${d.plid}/songs/${sid}`, { method: 'DELETE' }); await loadLibrary(); renderRoute(); toast('Removed from playlist'); break;
    case 'col-playnext': P.playNext(ctxIds(d.colid)); break;
    case 'col-enqueue': P.enqueue(ctxIds(d.colid)); break;
    case 'col-dl': await DL.many(ctxIds(d.colid)); break;
    case 'rename-pl': openRename(d.plid); break;
    case 'del-pl': if (confirm('Delete this playlist? The songs stay in your library.')) { await api(`/api/playlists/${d.plid}`, { method: 'DELETE' }); await loadLibrary(); nav('#/library'); toast('Playlist deleted'); } break;
    case 'switch-profile': Profiles.switchProfile(); break;
    case 'manage-profiles': closeSheet(); state.managing = true; await Profiles.showPicker(); state.managing = true; Profiles.render(); break;
    case 'edit-current-profile': closeSheet(); if (state.profile) Profiles.openEdit(state.profile); break;
    case 'household-logout': householdLogout(); break;
  }
}

async function handleAct(el) {
  const d = el.dataset;
  switch (d.act) {
    case 'upload': openUpload(); break;
    case 'play-ctx': P.playIds(ctxIds(d.ctxid), 0); break;
    case 'shuffle-ctx': P.playIds(ctxIds(d.ctxid), 0, true); break;
    case 'dl-col': await DL.many(ctxIds(d.colid)); break;
    case 'new-playlist': openNewPlaylist(''); break;
    case 'sort-toggle': state.songSort = state.songSort === 'recent' ? 'az' : 'recent'; renderRoute(); break;
    case 'toggle-autoplay': P.setAutoplay(!P.autoplay); NP.renderPanel(); break;
    case 'edit-lyrics': openEditLyrics(d.sid); break;
    case 'rm-all-dl': if (confirm('Remove all downloaded songs from this device?')) { const ids = [...DL.set]; for (const id of ids) await DL.remove(id); renderRoute(); toast('Downloads cleared'); } break;
  }
}

async function addToPlaylist(plid, sid) {
  await api(`/api/playlists/${plid}/songs`, { method: 'POST', body: { songId: sid } });
  await loadLibrary(); renderRoute(); toast('Added to playlist');
}
async function createPlaylist(name, withSong) {
  name = (name || '').trim(); if (!name) { $('#plName')?.focus(); return; }
  const p = await api('/api/playlists', { method: 'POST', body: { name } });
  if (withSong) await api(`/api/playlists/${p.id}/songs`, { method: 'POST', body: { songId: withSong } });
  await loadLibrary(); closeModal();
  toast('Playlist created');
  if (withSong) renderRoute(); else nav(`#/playlist/${p.id}`);
}
async function renamePlaylist(plid, name) {
  name = (name || '').trim(); if (!name) return;
  await api(`/api/playlists/${plid}`, { method: 'PUT', body: { name } });
  await loadLibrary(); closeModal(); renderRoute(); toast('Renamed');
}
async function saveSongEdit(sid) {
  const body = {
    title: $('#eTitle').value, artist: $('#eArtist').value, album: $('#eAlbum').value,
    albumArtist: $('#eAlbumArtist').value, genre: $('#eGenre').value, year: $('#eYear').value,
  };
  await api(`/api/songs/${sid}`, { method: 'PATCH', body });
  await loadLibrary(); closeModal(); renderRoute(); updatePlayerUi(); toast('Saved');
}
async function saveLyrics(sid) {
  const lyrics = $('#eLyrics').value;
  await api(`/api/songs/${sid}`, { method: 'PATCH', body: { lyrics } });
  NP.lyricsCache[sid] = undefined;
  closeModal();
  if (NP.open && state.npTab === 'lyrics') NP.renderLyrics();
  toast('Lyrics saved');
}

/* ---------- keydown for rows/cards accessibility ---------- */
document.addEventListener('keydown', (e) => {
  if (e.target.matches('input, textarea')) return;
  const focus = document.activeElement;
  if ((e.key === 'Enter' || e.key === ' ') && focus && (focus.matches('.row[data-sid], [data-playctx], [data-go], [data-qi]'))) {
    e.preventDefault(); focus.click(); return;
  }
  if (e.key === 'Escape') { if (!$('#modal').classList.contains('hidden')) closeModal(); else if (!$('#sheet').classList.contains('hidden')) closeSheet(); else if (NP.open) NP.hide(); return; }
  if (e.code === 'Space' && P.current()) { e.preventDefault(); P.toggle(); }
  if (e.code === 'ArrowRight' && e.shiftKey) P.next(true);
  if (e.code === 'ArrowLeft' && e.shiftKey) P.prev();
});

/* ---------- static control bindings ---------- */
$('#pbPlay').addEventListener('click', (e) => { e.stopPropagation(); P.toggle(); });
$('#pbNext').addEventListener('click', (e) => { e.stopPropagation(); P.next(true); });
$('#pbPrev').addEventListener('click', (e) => { e.stopPropagation(); P.prev(); });
$('#pbMain').addEventListener('click', () => NP.show());
$('#npClose').addEventListener('click', () => NP.hide());
$('#npPlay').addEventListener('click', () => P.toggle());
$('#npNext').addEventListener('click', () => P.next(true));
$('#npPrev').addEventListener('click', () => P.prev());
$('#npShuffle').addEventListener('click', () => P.toggleShuffle());
$('#npRepeat').addEventListener('click', () => P.cycleRepeat());
$('#npDownload').addEventListener('click', async () => {
  const s = P.current(); if (!s) return;
  if (DL.set.has(s.id)) { await DL.remove(s.id); toast('Download removed'); }
  else { const tt = toast('Downloading…', true); try { await DL.add(s); toast('Downloaded'); } catch { toast('Failed'); } tt.remove(); }
  NP.updateButtons(); refreshDlMarks(); renderRoute();
});
$('#npAddPl').addEventListener('click', () => { const s = P.current(); if (s) { state.ctxSong = s.id; openPlaylistPicker(s.id); } });
$('#npMenu').addEventListener('click', () => { const s = P.current(); if (s) openSongMenu(s, ''); });

$('#npSeek').addEventListener('input', (e) => { seeking = true; const v = +e.target.value; e.target.style.setProperty('--fill', `${v / 10}%`); const dur = audio.duration || 0; $('#npCur').textContent = fmtT((v / 1000) * dur); });
$('#npSeek').addEventListener('change', (e) => { const dur = audio.duration || 0; audio.currentTime = (+e.target.value / 1000) * dur; seeking = false; });

$('#uploadBtn').addEventListener('click', openUpload);
$('#profileBtn').addEventListener('click', openProfileMenu);
async function householdLogout() {
  closeSheet();
  try { await api('/api/logout', { method: 'POST' }); } catch {}
  location.reload();
}

/* profile picker screen interactions */
$('#profiles').addEventListener('click', (e) => {
  const pick = e.target.closest('[data-profile]');
  if (pick) { Profiles.pick(pick.dataset.profile); return; }
  if (e.target.closest('[data-addprofile]')) { Profiles.openCreate(); return; }
});
$('#manageProfilesBtn').addEventListener('click', () => { state.managing = !state.managing; Profiles.render(); });
$('#backBtn').addEventListener('click', () => history.back());
$('#searchBtn').addEventListener('click', () => nav('#/search'));
$('#overlay').addEventListener('click', closeSheet);
$('#modal').addEventListener('click', (e) => { if (e.target.id === 'modal') closeModal(); });

// top search box (desktop)
const runSearch = debounce(() => { renderRoute(); }, 180);
$('#searchInput').addEventListener('input', (e) => { state.q = e.target.value; if (parseHash().name !== 'search') nav('#/search'); else runSearch(); });
$('#searchInput').addEventListener('focus', () => { if (parseHash().name !== 'search') nav('#/search'); });
// page search box (mobile / in-view)
document.addEventListener('input', (e) => { if (e.target.id === 'pageSearch') { state.q = e.target.value; runSearch(); } });

// modal Enter submit
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter') return;
  if (e.target.id === 'plName') { const btn = $('[data-create-pl],[data-do-rename]'); if (btn) btn.click(); }
});

/* topbar shadow on scroll */
addEventListener('scroll', () => { $('.topbar')?.classList.toggle('scrolled', scrollY > 4); }, { passive: true });

/* keep NP queue markers fresh */
setInterval(() => { if (NP.open && state.npTab === 'queue') { /* noop; markers update on change */ } }, 1000);

window.addEventListener('hashchange', renderRoute);
window.addEventListener('online', () => { if (state.offline) location.reload(); });

/* ---------- service worker ---------- */
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').catch(() => {});
}

/* ---------- go ---------- */
paintStaticIcons();
boot();
})();
