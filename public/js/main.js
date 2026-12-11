/* TuneVault — boot, library loading, menus and event wiring. */
'use strict';

/* ---------- boot ---------- */
function hideAllScreens() { $('#auth').classList.add('hidden'); $('#app').classList.add('hidden'); }

async function boot() {
  const { name, param } = parseHash();
  if (AUTH_ROUTES.includes(name) && name !== 'verify') { await Auth.fromLink(name, param); return; }
  let r;
  try { r = await fetch('/api/me', { credentials: 'same-origin' }); }
  catch { return enterOffline(); }
  if (r.ok) {
    const me = await r.json();
    if (name === 'verify') { state.user = me.user; state.me = me; await Auth.fromLink(name, param); return; }
    return enter(me);
  }
  if (name === 'verify') return Auth.fromLink(name, param);
  if (r.status >= 500) return enterOffline();
  state.user = null;
  return Auth.entry();
}

async function loadLibrary() {
  const j = await api('/api/library');
  state.songs = j.songs; state.playlists = j.playlists; state.plays = j.plays || {}; state.recents = j.recents || [];
  deriveLibrary();
  try { localStorage.setItem('tv_snapshot', JSON.stringify({ user: state.user, playlists: j.playlists, plays: j.plays, recents: j.recents })); } catch {}
}

function paintAvatar() {
  const el = $('#tpAvatar');
  if (el && state.user) { el.style.background = state.user.color || '#5e5ce6'; el.textContent = avatarLabel(state.user); $('#profileBtn').title = state.user.name; }
  $('#uploadBtn').classList.toggle('hidden', !state.me?.canUpload || state.offline);
  document.title = state.me?.siteName || 'TuneVault';
}

async function enter(me) {
  state.user = me.user; state.me = me; state.genius = !!me.genius; state.offline = false;
  await DL.init();
  try { await loadLibrary(); } catch (e) { if (e.status === 401) return; throw e; }
  hideAllScreens();
  $('#app').classList.remove('hidden');
  paintAvatar();
  $('#verifyBanner').classList.toggle('hidden', !!(me.user.emailVerified || !me.smtp));
  if (!location.hash || AUTH_ROUTES.includes(parseHash().name)) history.replaceState(null, '', '#/home');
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
  state.user = snap.user || { id: 'offline', name: 'Offline', color: '#5e5ce6', emoji: '🎧', role: 'user' };
  state.me = { user: state.user, canUpload: false };
  state.plays = snap.plays || {};
  state.recents = (snap.recents || []).filter((id) => DL.set.has(id));
  state.playlists = (snap.playlists || []).map((p) => ({ ...p, songIds: p.songIds.filter((id) => DL.set.has(id)) })).filter((p) => p.songIds.length);
  deriveLibrary();
  hideAllScreens();
  $('#app').classList.remove('hidden');
  paintAvatar();
  state.libTab = 'downloads';
  if (!location.hash || ['#/home', '#/'].includes(location.hash)) location.hash = '#/library';
  renderRoute();
  toast(state.songs.length ? 'Offline — your downloads are available' : 'Offline — no downloads on this device yet');
}

/* ---------- menus ---------- */
function openSongMenu(s, mctx, anchorRow) {
  const dl = DL.set.has(s.id);
  const inPl = mctx && mctx.startsWith('pl:') ? mctx.slice(3) : '';
  const canDelete = !state.offline && (isAdmin() || s.uploadedBy === state.user.id);
  const items = [
    sheetItem('qnext', 'Play next', `data-do="playnext" data-sid="${s.id}"`),
    sheetItem('note', 'Add to queue', `data-do="enqueue" data-sid="${s.id}"`),
    !state.offline ? sheetItem('pladd', 'Add to playlist', `data-do="addpl" data-sid="${s.id}"`) : '',
    sheetItem('sparkle', 'Start song radio', `data-do="radio" data-sid="${s.id}"`),
    sheetItem(dl ? 'check' : 'download', dl ? 'Remove download' : 'Download', `data-do="dl" data-sid="${s.id}"`),
    s.album ? sheetItem('album', 'Go to album', `data-do="goalbum" data-sid="${s.id}"`) : '',
    sheetItem('person', 'Go to artist', `data-do="goartist" data-sid="${s.id}"`),
    sheetItem('credits', 'Song credits', `data-do="credits" data-sid="${s.id}"`),
    !state.offline && isAdmin() ? sheetItem('edit', 'Edit info & credits', `data-do="edit" data-sid="${s.id}"`) : '',
    !state.offline ? sheetItem('note', 'Edit lyrics', `data-do="lyrics" data-sid="${s.id}"`) : '',
    !state.offline ? `<a class="sheet-item" href="/api/download/${s.id}" download>${icon('down')}<span>Save file to device</span></a>` : '',
    inPl ? sheetItem('trash', 'Remove from playlist', `data-do="rmfrompl" data-sid="${s.id}" data-plid="${inPl}"`, 'danger') : '',
    canDelete ? sheetItem('trash', 'Delete from library', `data-do="delsong" data-sid="${s.id}"`, 'danger') : '',
  ].filter(Boolean).join('');
  const head = `<div class="sheet-head"><img src="${cov(s.id)}" onerror="this.style.visibility='hidden'" alt="">
    <div style="min-width:0"><div class="sh-t">${esc(s.title)}</div><div class="sh-s">${esc(s.artist)}</div></div></div>`;
  showSheet(head + items, anchorRow);
}

function openColMenu(colId, title, kind, plid, sid) {
  const ids = state.ctx[colId] || [];
  const dl = ids.length && ids.every((id) => DL.set.has(id));
  const items = [
    sheetItem('qnext', 'Play next', `data-do="col-playnext" data-colid="${colId}"`),
    sheetItem('note', 'Add to queue', `data-do="col-enqueue" data-colid="${colId}"`),
    sheetItem(dl ? 'check' : 'download', dl ? 'Remove downloads' : 'Download all', `data-do="col-dl" data-colid="${colId}"`),
    kind === 'album' && isAdmin() && sid ? sheetItem('image', 'Edit album details & cover', `data-do="edit" data-sid="${sid}"`) : '',
    kind === 'playlist' && plid && !state.offline ? sheetItem('edit', 'Rename playlist', `data-do="rename-pl" data-plid="${plid}"`) : '',
    kind === 'playlist' && plid && !state.offline ? sheetItem('trash', 'Delete playlist', `data-do="del-pl" data-plid="${plid}"`, 'danger') : '',
  ].filter(Boolean).join('');
  showSheet(`<div class="sheet-head"><div><div class="sh-t">${esc(title)}</div><div class="sh-s">${esc(kind)}</div></div></div>` + items);
}

function openAvatarMenu() {
  const u = state.user;
  const head = `<div class="sheet-head"><span style="width:46px;flex:none">${avatarHtml(u, 'md')}</span>
    <div style="min-width:0"><div class="sh-t">${esc(u.name)}</div><div class="sh-s">${state.offline ? 'Offline' : esc(u.email || '')}</div></div></div>`;
  const items = state.offline ? [sheetItem('refresh', 'Try to reconnect', 'data-do="reconnect"')] : [
    sheetItem('user', 'Account & security', 'data-do="go" data-href="#/account"'),
    isAdmin() ? sheetItem('cog', 'Admin panel', 'data-do="go" data-href="#/admin"') : '',
    state.me?.canUpload ? sheetItem('upload', 'Upload music', 'data-act="upload"') : '',
    sheetItem('logout', 'Sign out', 'data-do="logout"', 'danger'),
  ];
  showSheet(head + items.join(''), $('#profileBtn'));
}

/* ---------- playlists ---------- */
function openPlaylistPicker(sid) {
  state.ctxSong = sid;
  const rows = state.playlists.map((p) => `<button data-pickpl="${p.id}">${icon('note')}<span>${esc(p.name)}</span><span class="muted" style="margin-left:auto">${p.songIds.length}</span></button>`).join('');
  openModal(`<h3>Add to playlist</h3><div class="pl-pick"><button data-newpl-with="${sid}">${icon('plus')}<span>New playlist</span></button>${rows}</div>
    <div class="modal-actions"><button class="btn-ghost" data-close-modal>Cancel</button></div>`);
}
function openNewPlaylist(withSong, ids, name = '') {
  state.newPlIds = ids || null;
  openModal(`<h3>${ids ? 'Save as playlist' : 'New playlist'}</h3><label>Name</label><input type="text" id="plName" placeholder="My playlist" maxlength="100" value="${esc(name)}">
    <div class="modal-actions"><button class="btn-ghost" data-close-modal>Cancel</button><button class="btn-primary" data-create-pl="${withSong || ''}">Create</button></div>`);
  setTimeout(() => { const i = $('#plName'); i.focus(); i.select(); }, 50);
}
function openRename(plid) {
  const p = state.playlists.find((x) => x.id === plid); if (!p) return;
  openModal(`<h3>Rename playlist</h3><label>Name</label><input type="text" id="plName" value="${esc(p.name)}" maxlength="100">
    <div class="modal-actions"><button class="btn-ghost" data-close-modal>Cancel</button><button class="btn-primary" data-do-rename="${plid}">Save</button></div>`);
  setTimeout(() => { const i = $('#plName'); i.focus(); i.select(); }, 50);
}
function openEditLyrics(sid) {
  const s = state.byId[sid]; if (!s) return;
  const cur = (NP.lyricsCache[sid] && NP.lyricsCache[sid].lyrics) || '';
  openModal(`<h3>Lyrics — ${esc(s.title)}</h3><label>Paste lyrics (plain, or with [mm:ss] timestamps so they scroll along)</label>
    <textarea id="eLyrics" placeholder="Paste lyrics here…">${esc(cur)}</textarea>
    <div class="modal-actions"><button class="btn-ghost" data-close-modal>Cancel</button><button class="btn-primary" data-save-lyrics="${sid}">Save</button></div>`, 'wide');
  if (NP.lyricsCache[sid] === undefined) api(`/api/lyrics/${sid}`).then((j) => { const t = $('#eLyrics'); if (t && !t.value) t.value = j.lyrics || ''; }).catch(() => {});
}
async function addToPlaylist(plid, sid) { await api(`/api/playlists/${plid}/songs`, { method: 'POST', body: { songId: sid } }); await loadLibrary(); refreshView(); toast('Added to playlist'); }
async function createPlaylist(name, withSong) {
  name = (name || '').trim(); if (!name) { $('#plName')?.focus(); return; }
  const p = await api('/api/playlists', { method: 'POST', body: { name, songIds: state.newPlIds || (withSong ? [withSong] : []) } });
  state.newPlIds = null;
  await loadLibrary(); closeModal(); toast('Playlist created');
  if (withSong) refreshView(); else nav(`#/playlist/${p.id}`);
}
async function renamePlaylist(plid, name) {
  name = (name || '').trim(); if (!name) return;
  await api(`/api/playlists/${plid}`, { method: 'PUT', body: { name } });
  await loadLibrary(); closeModal(); refreshView(); toast('Renamed');
}
async function saveLyrics(sid) {
  await api(`/api/songs/${sid}`, { method: 'PATCH', body: { lyrics: $('#eLyrics').value } });
  NP.lyricsCache[sid] = undefined; closeModal();
  if (NP.open && state.npTab === 'lyrics') NP.renderLyrics();
  toast('Lyrics saved');
}
async function deleteSong(sid) {
  if (!(await confirmBox('Delete this song?', 'The file is removed from the server for everyone. This cannot be undone.', 'Delete', true))) return;
  await api(`/api/songs/${sid}`, { method: 'DELETE' });
  await DL.remove(sid);
  if (P.current()?.id === sid) P.next(true);
  await loadLibrary(); refreshView(); toast('Deleted');
}

/* ---------- upload ---------- */
function openUpload() {
  if (state.offline) { toast('Uploading needs a connection'); return; }
  if (!state.me?.canUpload) { toast('Only admins can upload on this server'); return; }
  closeSheet();
  openModal(`<h3>Upload music</h3>
    <div class="dropzone" id="dropzone">${icon('upload')}<div><b>Tap to choose files</b> or drag them here</div>
      <div class="small">MP3, M4A, AAC, FLAC, OGG, OPUS, WAV — tags, cover art and credits are read automatically.</div></div>
    <div class="upl-progress hidden" id="uplProgress"><div class="upl-bar"><i id="uplBar"></i></div><div class="upl-status" id="uplStatus"></div></div>
    <div class="modal-actions"><button class="btn-ghost" data-close-modal>Done</button></div>`);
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
  xhr.upload.onprogress = (e) => { if (e.lengthComputable && bar) bar.style.width = `${(e.loaded / e.total) * 92}%`; if (e.loaded === e.total && status) status.textContent = 'Reading tags…'; };
  xhr.onload = async () => {
    if (bar) bar.style.width = '100%';
    if (xhr.status === 401) { Auth.sessionLost(); return; }
    let res = {}; try { res = JSON.parse(xhr.responseText); } catch {}
    if (xhr.status >= 400) { if (status) status.textContent = res.error || 'Upload failed'; return; }
    const added = res.added?.length || 0, failed = res.failed?.length || 0;
    if (status) status.textContent = `Added ${added} song${added !== 1 ? 's' : ''}${failed ? `, ${failed} failed (${res.failed.slice(0, 3).map((f) => f.name).join(', ')}${failed > 3 ? '…' : ''})` : ''}.`;
    await loadLibrary(); refreshView();
    toast(added ? `Added ${added} song${added !== 1 ? 's' : ''}` : 'No songs added');
  };
  xhr.onerror = () => { if (status) status.textContent = 'Upload failed. Check your connection.'; };
  xhr.send(fd);
}
$('#filePick').addEventListener('change', (e) => { if (e.target.files.length) uploadFiles(e.target.files); e.target.value = ''; });

/* ---------- global click handling ---------- */
document.addEventListener('click', async (e) => {
  const t = e.target;
  if (t.closest('#auth')) return;

  const copy = t.closest('[data-copy]'); if (copy) { copyText(copy.dataset.copy); return; }
  const share = t.closest('[data-share]'); if (share) { navigator.share({ url: share.dataset.share }).catch(() => {}); return; }
  if (t.closest('[data-close-modal-link]')) { closeModal(); return; }

  const menuBtn = t.closest('[data-menu-song]');
  if (menuBtn) { e.stopPropagation(); const s = state.byId[menuBtn.dataset.menuSong]; const row = menuBtn.closest('.row'); if (row) row.classList.add('menu-open'); if (s) openSongMenu(s, menuBtn.dataset.mctx, row || menuBtn); return; }
  const colBtn = t.closest('[data-menu-col]');
  if (colBtn) { e.stopPropagation(); openColMenu(colBtn.dataset.menuCol, colBtn.dataset.coltitle, colBtn.dataset.colkind, colBtn.dataset.plid, colBtn.dataset.sid); return; }

  const cp = t.closest('[data-cardplay]');
  if (cp) { e.preventDefault(); e.stopPropagation(); const c = cp.closest('[data-playctx]'); if (c) P.playIds(ctxIds(c.dataset.playctx), +c.dataset.playi || 0, !!c.dataset.playshuffle); return; }

  const go = t.closest('[data-go]');
  if (go) { nav(go.dataset.go); return; }
  const playcard = t.closest('[data-playctx]');
  if (playcard) { P.playIds(ctxIds(playcard.dataset.playctx), +playcard.dataset.playi || 0); return; }

  const row = t.closest('[data-sid][data-ctx]');
  if (row && !t.closest('button') && !t.closest('a')) { P.playIds(ctxIds(row.dataset.ctx), +row.dataset.i || 0); return; }

  const qrem = t.closest('[data-qremove]'); if (qrem) { e.stopPropagation(); P.removeAt(+qrem.dataset.qremove); return; }
  const qrow = t.closest('[data-qi]'); if (qrow) { P.jump(+qrow.dataset.qi); return; }

  const lline = t.closest('.lline[data-lt]');
  if (lline) { audio.currentTime = +lline.dataset.lt; if (audio.paused) audio.play().catch(() => {}); return; }

  const acct = t.closest('[data-acct]'); if (acct) { try { await Account.handle(acct); } catch (ex) { toast(ex.message); } return; }
  const adm = t.closest('[data-adm]'); if (adm) { await Admin.handle(adm); return; }
  const admtab = t.closest('[data-admtab]'); if (admtab) { state.adminTab = admtab.dataset.admtab; if (parseHash().name !== 'admin') nav('#/admin'); else refreshView(); return; }

  const doEl = t.closest('[data-do]'); if (doEl) { try { await handleDo(doEl); } catch (ex) { toast(ex.message); } return; }
  const act = t.closest('[data-act]'); if (act) { try { await handleAct(act); } catch (ex) { toast(ex.message); } return; }

  const libtab = t.closest('[data-libtab]'); if (libtab) { state.libTab = libtab.dataset.libtab; refreshView(); return; }
  const hchip = t.closest('[data-homechip]'); if (hchip) { state.homeChip = hchip.dataset.homechip; refreshView(); return; }

  const pick = t.closest('[data-pickpl]'); if (pick) { closeModal(); await addToPlaylist(pick.dataset.pickpl, state.ctxSong); return; }
  const newWith = t.closest('[data-newpl-with]'); if (newWith) { openNewPlaylist(newWith.dataset.newplWith); return; }
  const createPl = t.closest('[data-create-pl]'); if (createPl) { await createPlaylist($('#plName').value, createPl.dataset.createPl); return; }
  const doRename = t.closest('[data-do-rename]'); if (doRename) { await renamePlaylist(doRename.dataset.doRename, $('#plName').value); return; }
  const saveLyr = t.closest('[data-save-lyrics]'); if (saveLyr) { await saveLyrics(saveLyr.dataset.saveLyrics); return; }
  if (t.closest('[data-close-modal]')) { closeModal(); return; }

  const nptab = t.closest('[data-nptab]'); if (nptab) { NP.setTab(nptab.dataset.nptab); return; }
  if (t.closest('[data-npnav]')) { NP.hide(); return; }
});

async function handleDo(el) {
  const d = el.dataset, sid = d.sid;
  closeSheet();
  switch (d.do) {
    case 'playnext': P.playNext(sid); break;
    case 'enqueue': P.enqueue(sid); break;
    case 'addpl': openPlaylistPicker(sid); break;
    case 'radio': { const ids = [sid, ...Mix.radio([sid], new Set([sid]), 24)]; P.playIds(ids, 0); toast('Song radio'); break; }
    case 'dl': {
      if (DL.set.has(sid)) { await DL.remove(sid); toast('Download removed'); }
      else { const tt = toast('Downloading…', true); try { await DL.add(state.byId[sid]); toast('Downloaded'); } catch (e) { toast(e.message === 'Downloads need HTTPS' ? 'Downloads only work over HTTPS' : 'Download failed'); } tt.remove(); }
      refreshDlMarks(); NP.updateButtons(); break;
    }
    case 'goalbum': { const s = state.byId[sid]; NP.hide(); if (s?.album) nav(`#/album/${albumOf(s)}`); break; }
    case 'goartist': { const s = state.byId[sid]; NP.hide(); if (s) nav(`#/artist/${enc(s.artist)}`); break; }
    case 'credits': openCredits(sid); break;
    case 'edit': openSongEditor(sid); break;
    case 'lyrics': openEditLyrics(sid); break;
    case 'delsong': await deleteSong(sid); break;
    case 'rmfrompl': await api(`/api/playlists/${d.plid}/songs/${sid}`, { method: 'DELETE' }); await loadLibrary(); refreshView(); toast('Removed from playlist'); break;
    case 'col-playnext': P.playNext(ctxIds(d.colid)); break;
    case 'col-enqueue': P.enqueue(ctxIds(d.colid)); break;
    case 'col-dl': await DL.many(ctxIds(d.colid)); break;
    case 'rename-pl': openRename(d.plid); break;
    case 'del-pl':
      if (await confirmBox('Delete this playlist?', 'The songs stay in the library.', 'Delete', true)) { await api(`/api/playlists/${d.plid}`, { method: 'DELETE' }); await loadLibrary(); nav('#/library'); toast('Playlist deleted'); }
      break;
    case 'go': nav(d.href); break;
    case 'logout': Auth.logout(); break;
    case 'reconnect': location.reload(); break;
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
    case 'save-mix': { const m = Mix.get(d.mixid); if (m) openNewPlaylist('', m.songIds, `${m.title} — ${new Date().toLocaleDateString()}`); break; }
    case 'sort-toggle': state.songSort = state.songSort === 'recent' ? 'az' : 'recent'; refreshView(); break;
    case 'toggle-autoplay': P.setAutoplay(!P.autoplay); NP.renderPanel(); break;
    case 'remix': P.remix(); break;
    case 'edit-lyrics': openEditLyrics(d.sid); break;
    case 'edit-song': closeModal(); openSongEditor(d.sid); break;
    case 'delsong-editor': closeModal(); await deleteSong(d.sid); break;
    case 'rm-all-dl':
      if (await confirmBox('Remove all downloads?', 'Downloaded songs are deleted from this device. You can download them again any time.', 'Remove')) { for (const id of [...DL.set]) await DL.remove(id); refreshView(); toast('Downloads cleared'); }
      break;
  }
}

/* ---------- keyboard ---------- */
document.addEventListener('keydown', (e) => {
  if (e.target.matches('input, textarea, select')) {
    if (e.key === 'Enter' && e.target.id === 'plName') { const btn = $('[data-create-pl],[data-do-rename]'); if (btn) btn.click(); }
    return;
  }
  const focus = document.activeElement;
  if ((e.key === 'Enter' || e.key === ' ') && focus && focus.matches('[data-sid][data-ctx], [data-playctx], [data-go], [data-qi], .st-row')) { e.preventDefault(); focus.click(); return; }
  if (e.key === 'Escape') { if (!$('#modal').classList.contains('hidden')) closeModal(); else if (!$('#sheet').classList.contains('hidden')) closeSheet(); else if (NP.open) NP.hide(); return; }
  if (!state.user || !$('#auth').classList.contains('hidden')) return;
  if (e.code === 'Space' && P.current()) { e.preventDefault(); P.toggle(); }
  if (e.code === 'ArrowRight' && e.shiftKey) P.next(true);
  if (e.code === 'ArrowLeft' && e.shiftKey) P.prev();
  if (e.key === '/' ) { e.preventDefault(); renderRoute.focusSearch = true; nav('#/explore'); }
});

/* ---------- static controls ---------- */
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
  else { const tt = toast('Downloading…', true); try { await DL.add(s); toast('Downloaded'); } catch (e) { toast(e.message === 'Downloads need HTTPS' ? 'Downloads only work over HTTPS' : 'Download failed'); } tt.remove(); }
  NP.updateButtons(); refreshDlMarks();
});
$('#npAddPl').addEventListener('click', () => { const s = P.current(); if (s) openPlaylistPicker(s.id); });
$('#npMenu').addEventListener('click', () => { const s = P.current(); if (s) openSongMenu(s, ''); });
$('#npSeek').addEventListener('input', (e) => { seeking = true; const v = +e.target.value; e.target.style.setProperty('--fill', `${v / 10}%`); $('#npCur').textContent = fmtT((v / 1000) * (audio.duration || 0)); });
$('#npSeek').addEventListener('change', (e) => { audio.currentTime = (+e.target.value / 1000) * (audio.duration || 0); seeking = false; });

$('#uploadBtn').addEventListener('click', openUpload);
$('#profileBtn').addEventListener('click', openAvatarMenu);
$('#backBtn').addEventListener('click', () => { if (history.length > 1) history.back(); else nav('#/home'); });
$('#searchBtn').addEventListener('click', () => { renderRoute.focusSearch = true; nav('#/explore'); });
$('#overlay').addEventListener('click', closeSheet);
$('#modal').addEventListener('click', (e) => { if (e.target.id === 'modal') closeModal(); });
$('#verifyBanner').addEventListener('click', async (e) => {
  if (e.target.closest('[data-vb-close]')) { $('#verifyBanner').classList.add('hidden'); return; }
  if (e.target.closest('[data-vb-send]')) { try { await api('/api/account/verify/resend', { method: 'POST' }); toast('Confirmation email sent'); } catch (ex) { toast(ex.message); } }
});

/* search: topbar box (desktop) and the Explore page box share one query */
const runSearch = debounce(() => { if (['explore', 'search'].includes(parseHash().name)) { renderRoute.focusSearch = true; refreshView(); } }, 160);
$('#searchInput').addEventListener('input', (e) => { state.q = e.target.value; if (!['explore', 'search'].includes(parseHash().name)) nav('#/explore'); else runSearch(); });
$('#searchInput').addEventListener('focus', () => { if (!['explore', 'search'].includes(parseHash().name)) nav('#/explore'); });
document.addEventListener('input', (e) => { if (e.target.id === 'pageSearch') { state.q = e.target.value; $('#searchInput').value = state.q; runSearch(); } });

addEventListener('scroll', () => { $('.topbar')?.classList.toggle('scrolled', scrollY > 4); }, { passive: true });
window.addEventListener('hashchange', () => { closeSheet(); if (!$('#modal').classList.contains('hidden') && !$('#modal .song-editor')) closeModal(); if (state.user || AUTH_ROUTES.includes(parseHash().name)) renderRoute(); });
window.addEventListener('online', () => { if (state.offline) location.reload(); });
/* new day → new daily mixes */
document.addEventListener('visibilitychange', () => { if (!document.hidden && state.user && parseHash().name === 'home') { Mix.invalidate(); refreshView(); } });

if ('serviceWorker' in navigator && window.isSecureContext) navigator.serviceWorker.register('/sw.js').catch(() => {});

paintStaticIcons();
boot();
