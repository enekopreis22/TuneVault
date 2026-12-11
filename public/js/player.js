/* TuneVault — player, queue, autoplay radio, now-playing screen, lyrics. */
'use strict';

const audio = $('#audio');
const prefs = (() => { try { return JSON.parse(localStorage.getItem('tv_prefs') || '{}'); } catch { return {}; } })();
const savePrefs = () => { try { localStorage.setItem('tv_prefs', JSON.stringify({ autoplay: P.autoplay, repeat: P.repeat })); } catch {} };

const P = {
  queue: [], i: -1, orig: null, autoFrom: -1,
  shuffle: false, repeat: prefs.repeat || 0, autoplay: prefs.autoplay !== false,
  counted: false,
  current() { return this.i >= 0 ? state.byId[this.queue[this.i]] : null; },
  playIds(ids, start = 0, doShuffle = false) {
    ids = ids.filter((id) => state.byId[id]);
    if (!ids.length) return;
    if (doShuffle) {
      start = Math.floor(Math.random() * ids.length);
      const first = ids[start];
      this.queue = [first, ...shuffled(ids.filter((_, x) => x !== start))];
      this.i = 0; this.shuffle = true; this.orig = [...ids];
    } else {
      this.queue = [...ids]; this.i = Math.min(start, ids.length - 1); this.shuffle = false; this.orig = null;
    }
    this.autoFrom = -1;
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
    this.topUp();
  },
  /* keep a few autoplay songs queued so "Up next" never runs dry */
  topUp() {
    if (!this.autoplay || this.repeat === 1) return;
    if (this.queue.length - 1 - this.i <= 1) {
      const added = this.extendRelated();
      if (added && NP.open && state.npTab === 'queue') NP.renderPanel();
    }
  },
  toggle() {
    if (!this.current()) { const all = state.songs.map((s) => s.id); if (all.length) this.playIds(all, 0, true); return; }
    if (audio.paused) audio.play().catch(() => {}); else audio.pause();
  },
  jump(i) { if (i >= 0 && i < this.queue.length) { this.i = i; this.load(true); } },
  next(user = true) {
    if (!this.queue.length) return;
    if (this.repeat === 2 && !user) { audio.currentTime = 0; audio.play().catch(() => {}); return; }
    if (this.i < this.queue.length - 1) { this.i++; this.load(true); return; }
    if (this.repeat === 1) { this.i = 0; this.load(true); return; }
    if (this.autoplay && this.extendRelated()) { this.i++; this.load(true); return; }
    if (user) { this.i = 0; this.load(true); } else { audio.pause(); updatePlayerUi(); }
  },
  prev() {
    if (audio.currentTime > 3 || this.i <= 0) { audio.currentTime = 0; return; }
    this.i--; this.load(true);
  },
  /* AUTOPLAY: always a newly generated mix based on what's playing */
  extendRelated() {
    if (!this.current()) return 0;
    const seeds = this.queue.slice(Math.max(0, this.i - 4), this.i + 1);
    const exclude = new Set([...this.queue.slice(-80), ...(state.recents || []).slice(0, 12)]);
    const add = Mix.radio(seeds, exclude, 15);
    if (!add.length) return 0;
    if (this.autoFrom < 0) this.autoFrom = this.queue.length;
    this.queue.push(...add);
    return add.length;
  },
  playNext(ids) {
    ids = [].concat(ids).filter((id) => state.byId[id]);
    if (!this.current()) return this.playIds(ids, 0);
    this.queue.splice(this.i + 1, 0, ...ids);
    if (this.autoFrom > this.i) this.autoFrom += ids.length;
    NP.renderPanel(); toast('Playing next');
  },
  enqueue(ids) {
    ids = [].concat(ids).filter((id) => state.byId[id]);
    if (!this.current()) return this.playIds(ids, 0);
    const at = this.autoFrom > this.i ? this.autoFrom : this.queue.length;   // before the autoplay part
    this.queue.splice(at, 0, ...ids);
    if (this.autoFrom > this.i) this.autoFrom += ids.length;
    NP.renderPanel(); toast('Added to queue');
  },
  removeAt(i) {
    if (i === this.i) return;
    this.queue.splice(i, 1);
    if (i < this.i) this.i--;
    if (this.autoFrom > i) this.autoFrom--;
    NP.renderPanel();
  },
  toggleShuffle() {
    if (!this.queue.length) { this.shuffle = !this.shuffle; updatePlayerUi(); return; }
    const curId = this.queue[this.i];
    if (!this.shuffle) {
      this.orig = [...this.queue];
      this.queue = [curId, ...shuffled(this.queue.filter((_, x) => x !== this.i))];
      this.i = 0; this.shuffle = true;
    } else {
      const extras = this.queue.filter((id) => !(this.orig || []).includes(id));
      this.queue = [...new Set([...(this.orig || []).filter((id) => this.queue.includes(id)), ...extras])];
      this.i = Math.max(0, this.queue.indexOf(curId));
      this.shuffle = false;
    }
    this.autoFrom = -1;
    updatePlayerUi(); NP.renderPanel();
  },
  /* drop the old autoplay tail and generate a fresh one */
  remix() {
    if (this.autoFrom > this.i) this.queue.length = this.autoFrom;
    this.autoFrom = -1;
    this.extendRelated();
    NP.renderPanel();
    toast('New autoplay mix');
  },
  cycleRepeat() { this.repeat = (this.repeat + 1) % 3; savePrefs(); updatePlayerUi(); },
  setAutoplay(v) {
    this.autoplay = v; savePrefs();
    if (!v && this.autoFrom > this.i) { this.queue.length = this.autoFrom; this.autoFrom = -1; }
    if (v) this.topUp();
  },
};

function setMediaSession(s) {
  if (!('mediaSession' in navigator)) return;
  navigator.mediaSession.metadata = new MediaMetadata({ title: s.title, artist: s.artist, album: s.album || 'TuneVault', artwork: [{ src: cov(s.id), sizes: '512x512', type: 'image/jpeg' }] });
  navigator.mediaSession.setActionHandler('play', () => audio.play().catch(() => {}));
  navigator.mediaSession.setActionHandler('pause', () => audio.pause());
  navigator.mediaSession.setActionHandler('previoustrack', () => P.prev());
  navigator.mediaSession.setActionHandler('nexttrack', () => P.next(true));
  try { navigator.mediaSession.setActionHandler('seekto', (d) => { if (d.seekTime != null) audio.currentTime = d.seekTime; }); } catch {}
}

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
    state.recents = [s.id, ...(state.recents || []).filter((x) => x !== s.id)].slice(0, 200);
    if (!state.offline) api(`/api/played/${s.id}`, { method: 'POST' }).catch(() => {});
  }
  NP.syncLyrics(t);
});
audio.addEventListener('ended', () => P.next(false));
audio.addEventListener('play', updatePlayIcons);
audio.addEventListener('pause', updatePlayIcons);
audio.addEventListener('error', () => { if (P.current() && audio.src) toast('Could not play this song'); });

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
  if (!s) { bar.classList.add('hidden'); document.body.classList.remove('has-player'); updatePlayIcons(); return; }
  bar.classList.remove('hidden'); document.body.classList.add('has-player');
  $('#pbTitle').textContent = s.title;
  $('#pbArtist').textContent = s.artist;
  const img = $('#pbCover');
  img.src = cov(s.id);
  img.onerror = () => { img.removeAttribute('src'); };
  NP.update();
  updatePlayIcons();
  markPlaying();
}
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
function refreshDlMarks() { $$('[data-dlmark]').forEach((el) => { el.hidden = !DL.set.has(el.dataset.dlmark); }); }

/* ---------- now playing ---------- */
const NP = {
  open: false, lyricsCache: {}, parsedLyrics: null,
  show() { if (!P.current()) return; this.open = true; $('#nowplaying').classList.remove('hidden'); this.update(); this.renderPanel(); },
  hide() { this.open = false; $('#nowplaying').classList.add('hidden'); },
  onSongChange() { this.parsedLyrics = null; if (this.open) { this.update(); this.renderPanel(); } this.updateButtons(); },
  update() {
    const s = P.current(); if (!s) return;
    $('#npTitle').textContent = s.title;
    const feat = (s.credits || []).filter((c) => c.role === 'Featured artist').map((c) => c.name);
    $('#npArtist').innerHTML = `<a href="#/artist/${enc(s.artist)}" data-npnav>${esc(s.artist)}</a>${feat.length ? ` feat. ${feat.map((n) => `<a href="#/${state.artists.has(n) ? 'artist' : 'creator'}/${enc(n)}" data-npnav>${esc(n)}</a>`).join(', ')}` : ''}`;
    const img = $('#npCover');
    img.src = cov(s.id);
    img.onerror = () => { img.removeAttribute('src'); };
    $('#nowplaying').style.setProperty('--np-tint', tintFor(s));
    this.updateButtons();
  },
  updateButtons() {
    $('#npShuffle').classList.toggle('active-accent', P.shuffle);
    $('#npRepeat').classList.toggle('active-accent', P.repeat > 0);
    $('#npRepeat').innerHTML = icon(P.repeat === 2 ? 'repeat1' : 'repeat');
    const s = P.current(); if (!s) return;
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
    if (!this.open) return;
    const panel = $('#npPanel');
    if (state.npTab === 'queue') panel.innerHTML = this.queueHtml();
    else if (state.npTab === 'lyrics') this.renderLyrics();
    else panel.innerHTML = this.relatedHtml();
    markPlaying();
  },
  queueRow(id, i) {
    const s = state.byId[id]; if (!s) return '';
    const now = i === P.i;
    return `<div class="row${now ? ' playing' : ''}" data-qi="${i}" role="button" tabindex="0">
      <div class="row-art">${artImg(s.id)}</div>
      <div class="row-main"><div class="row-title">${esc(s.title)}</div><div class="row-sub">${esc(s.artist)}</div></div>
      <div class="row-dur"><span class="dur-num">${fmtT(s.duration)}</span></div>
      ${now ? '' : `<button class="icon-btn" data-qremove="${i}" title="Remove" aria-label="Remove from queue">${icon('close')}</button>`}
    </div>`;
  },
  queueHtml() {
    const split = P.autoFrom > P.i ? P.autoFrom : P.queue.length;
    const manual = P.queue.slice(0, split).map((id, i) => this.queueRow(id, i)).join('');
    const auto = split < P.queue.length ? P.queue.slice(split).map((id, k) => this.queueRow(id, split + k)).join('') : '';
    return `<div class="autoplay-line"><span><b>Autoplay</b> — a new mix based on what you're playing</span>
        <button class="switch${P.autoplay ? ' on' : ''}" data-act="toggle-autoplay" role="switch" aria-checked="${P.autoplay}" aria-label="Autoplay"></button></div>
      <div class="rows">${manual}</div>
      ${auto ? `<div class="auto-head"><span>${icon('sparkle')} Autoplay mix</span><button class="section-more" data-act="remix">${icon('refresh')} New mix</button></div><div class="rows">${auto}</div>` : ''}`;
  },
  relatedHtml() {
    const cur = P.current(); if (!cur) return '';
    const rel = Mix.radio([cur.id], new Set([cur.id]), 20);
    if (!rel.length) return `<div class="search-hint">No related songs found.</div>`;
    const ctx = setCtx('np-related', rel);
    return `<div class="rows">${rel.map((id, i) => songRow(state.byId[id], ctx, i, { sub: esc(state.byId[id].artist) })).join('')}</div>`;
  },
  async renderLyrics() {
    const s = P.current(); if (!s) return;
    const panel = $('#npPanel');
    if (this.lyricsCache[s.id] === undefined) {
      panel.innerHTML = `<div class="search-hint">Loading lyrics…</div>`;
      try {
        if (state.offline) {
          let meta = null; try { meta = (await idb.all()).find((m) => m.id === s.id); } catch {}
          this.lyricsCache[s.id] = { lyrics: (meta && meta.lyricsText) || '', genius: null };
        } else this.lyricsCache[s.id] = await api(`/api/lyrics/${s.id}`);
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
      const body = this.parsedLyrics
        ? `<div class="lyrics synced" id="lyricsBox">${this.parsedLyrics.map((l, i) => `<div class="lline" data-lt="${l.t}" data-li="${i}">${esc(l.text) || '&nbsp;'}</div>`).join('')}</div>`
        : `<div class="lyrics">${esc(data.lyrics)}</div>`;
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
    if (box._active === idx) return;
    box._active = idx;
    const lines = box.children;
    for (let i = 0; i < lines.length; i++) lines[i].classList.toggle('now', i === idx);
    if (idx >= 0 && lines[idx]) lines[idx].scrollIntoView({ block: 'center', behavior: 'smooth' });
  },
};

function parseLRC(text) {
  const out = [];
  const re = /\[(\d{1,2}):(\d{2})(?:[.:](\d{1,3}))?\]/g;
  let has = false;
  for (const line of text.split(/\r?\n/)) {
    let m; const times = [];
    re.lastIndex = 0;
    while ((m = re.exec(line))) { times.push(+m[1] * 60 + +m[2] + (m[3] ? +('0.' + m[3]) : 0)); has = true; }
    const txt = line.replace(re, '').trim();
    for (const t of times) out.push({ t, text: txt });
  }
  if (!has || out.length < 3) return null;
  return out.sort((a, b) => a.t - b.t);
}
function tintFor(s) {
  const c = s._genres?.[0] ? state.genres.get(s._genres[0])?.color : colorFor(s.album || s.artist);
  return `color-mix(in srgb, ${c || '#555'} 55%, #0f0f0f)`;
}
