/* TuneVault — router and page views. */
'use strict';

function parseHash() {
  const h = (location.hash || '#/home').replace(/^#\/?/, '');
  const [name, ...rest] = h.split('/');
  return { name: name || 'home', param: rest.length ? decodeURIComponent(rest.join('/')) : '' };
}
function nav(hash) { if (location.hash === hash) renderRoute(); else location.hash = hash; }

const SUBPAGES = ['genre', 'album', 'artist', 'creator', 'playlist', 'mix', 'account', 'admin'];
const VIEWS = {
  home: viewHome, explore: viewExplore, search: viewExplore, genre: viewGenre, library: viewLibrary,
  album: viewAlbum, artist: viewArtist, creator: viewCreator, playlist: viewPlaylist, mix: viewMix,
  account: () => viewAccount(), admin: () => viewAdmin(),
};

function renderRoute() {
  if (!state.user) return;
  state.ctx = {};
  const { name, param } = parseHash();
  if (Auth.isAuthRoute(name)) return;
  const fn = VIEWS[name] || viewHome;
  const view = $('#view');
  view.innerHTML = fn(param);
  view.dataset.page = VIEWS[name] ? name : 'home';
  $('.topbar').classList.toggle('subpage', SUBPAGES.includes(name));
  const navName = name === 'search' || name === 'genre' ? 'explore' : name;
  $$('.topnav a, .bottomnav a').forEach((a) => a.classList.toggle('active', a.dataset.nav === navName));
  if (!renderRoute.keepScroll) window.scrollTo(0, 0);
  renderRoute.keepScroll = false;
  markPlaying();
  if (name === 'explore' || name === 'search') {
    const inp = $('#pageSearch');
    if (inp) { inp.value = state.q; if (renderRoute.focusSearch) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); } }
    renderRoute.focusSearch = false;
  }
  if (name === 'admin') Admin.load();
  if (name === 'account') Account.load();
}
/* re-render the current page without jumping to the top */
function refreshView() { renderRoute.keepScroll = true; renderRoute(); }

function emptyLibrary() {
  const up = state.me?.canUpload;
  return `<div class="empty">${icon('note')}
    <h3>The vault is empty</h3>
    <p>${up ? 'Upload music files to start listening — MP3, M4A, FLAC, OGG, OPUS, WAV.' : 'Nothing has been uploaded yet. Ask an admin to add some music.'}</p>
    ${up ? `<button class="btn-pill solid" data-act="upload">${icon('upload')}<span>Upload music</span></button>` : ''}
  </div>`;
}

/* ---------- HOME (Spotify / YouTube Music style) ---------- */
function quickTile(o) {
  return `<div class="qtile" data-go="${esc(o.go)}" ${o.ctx ? `data-playctx="${o.ctx}" data-playi="0"` : ''} role="button" tabindex="0">
    <span class="qtile-art">${o.mix ? mixArt(o.mix) : o.initial ? initialArt(o.title) : artImg(o.art, o.kind)}</span>
    <span class="qtile-title">${esc(o.title)}</span>
    ${o.ctx ? `<span class="qtile-play" data-cardplay aria-label="Play">${icon('play')}</span>` : ''}
  </div>`;
}

function viewHome() {
  if (!state.songs.length) return emptyLibrary();
  const first = (state.user.name || '').split(' ')[0];
  const h = new Date().getHours();
  const greet = h < 5 ? 'Good night' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
  const daily = Mix.daily();
  const chip = state.homeChip;
  const chips = [['all', 'All'], ['mixes', 'Mixes'], ['recent', 'Recently played'], ['new', 'New'], ['genres', 'Genres']]
    .map(([id, l]) => `<button class="chip${chip === id ? ' active' : ''}" data-homechip="${id}">${l}</button>`).join('');

  /* quick-access grid: mixes, playlists, recent albums, top artists */
  const quick = [];
  const seen = new Set();
  const addQ = (o) => { if (quick.length < 8 && !seen.has(o.go)) { seen.add(o.go); quick.push(o); } };
  const mixCtx = (m) => setCtx('mx-' + m.id, m.songIds);
  if (daily[0]) addQ({ go: `#/mix/${enc(daily[0].id)}`, mix: daily[0], title: daily[0].title, ctx: mixCtx(daily[0]) });
  for (const id of state.recents.slice(0, 40)) {
    const s = state.byId[id]; if (!s) continue;
    if (s.album) { const al = state.albums.get(albumKey(s)); addQ({ go: `#/album/${al.key}`, art: s.id, kind: 'album', title: al.title, ctx: setCtx('qa-' + al.key, al.songs.map((x) => x.id)) }); }
  }
  [...state.playlists].sort((a, b) => b.createdAt - a.createdAt).slice(0, 3)
    .forEach((p) => addQ({ go: `#/playlist/${p.id}`, art: plCover(p), title: p.name, ctx: setCtx('qp-' + p.id, p.songIds) }));
  daily.slice(1).forEach((m) => addQ({ go: `#/mix/${enc(m.id)}`, mix: m, title: m.title, ctx: mixCtx(m) }));
  [...state.albums.values()].slice(0, 8).forEach((al) => addQ({ go: `#/album/${al.key}`, art: al.songs[0].id, kind: 'album', title: al.title, ctx: setCtx('qa-' + al.key, al.songs.map((x) => x.id)) }));

  const mixCards = (list) => list.map((m) => card({ go: `#/mix/${enc(m.id)}`, mix: m, title: m.title, sub: m.subtitle, playCtx: mixCtx(m) })).join('');

  const recentSongs = state.recents.map((id) => state.byId[id]).filter(Boolean).slice(0, 14);
  const rctx = setCtx('home-recent', recentSongs.map((s) => s.id));
  const recentHtml = recentSongs.map((s, i) => card({ playCtx: rctx, playI: i, art: s.id, title: s.title, sub: s.artist })).join('');

  const jumpAlbums = [];
  for (const s of recentSongs) { const al = s.album && state.albums.get(albumKey(s)); if (al && !jumpAlbums.includes(al)) jumpAlbums.push(al); }
  const jumpHtml = jumpAlbums.slice(0, 10).map((a) => card({ go: `#/album/${a.key}`, art: a.songs[0].id, kind: 'album', title: a.title, sub: a.artist, playCtx: setCtx('ja-' + a.key, a.songs.map((x) => x.id)) })).join('');

  const artistScore = new Map();
  for (const [id, n] of Object.entries(state.plays)) { const s = state.byId[id]; if (s) artistScore.set(s.artist, (artistScore.get(s.artist) || 0) + n); }
  const topArtists = [...state.artists.values()].sort((a, b) => (artistScore.get(b.name) || 0) - (artistScore.get(a.name) || 0) || b.songs.length - a.songs.length).slice(0, 12);
  const artistsHtml = topArtists.map((a) => card({ go: `#/artist/${enc(a.name)}`, art: a.songs[0]?.id, kind: 'artist', round: true, title: a.name, sub: 'Artist' })).join('');

  const newAlbums = [...state.albums.values()].map((a) => ({ a, t: Math.max(...a.songs.map((s) => s.addedAt || 0)) })).sort((x, y) => y.t - x.t).slice(0, 12)
    .map(({ a }) => card({ go: `#/album/${a.key}`, art: a.songs[0].id, kind: 'album', title: a.title, sub: `${a.artist}${a.year ? ' • ' + a.year : ''}`, playCtx: setCtx('na-' + a.key, a.songs.map((x) => x.id)) })).join('');

  const genreMixes = Mix.genreMixes();
  const decadeMixes = Mix.decadeMixes();
  const pls = state.playlists.map((p) => card({ go: `#/playlist/${p.id}`, art: plCover(p), title: p.name, sub: `Playlist • ${p.songIds.length} songs`, playCtx: setCtx('pl-' + p.id, p.songIds) })).join('');

  const show = (k) => chip === 'all' || chip === k;
  const madeFor = daily.filter((m) => m.kind === 'daily');
  const tint = daily[0]?.color || '#3a3a3a';
  return `<div class="home-head" style="--tint:${tint}">
      <div class="chips home-chips">${chips}</div>
      <h1 class="greeting">${greet}${first ? `, ${esc(first)}` : ''}</h1>
      ${chip === 'all' ? `<div class="quick-grid">${quick.map(quickTile).join('')}</div>` : ''}
    </div>
    ${show('mixes') ? shelf(`Made for ${state.user.name}`, mixCards(madeFor), { eyebrow: 'Refreshed every day', id: 'madefor' }) : ''}
    ${show('recent') && recentHtml ? shelf('Recently played', recentHtml) : ''}
    ${show('recent') && jumpHtml ? shelf('Jump back in', jumpHtml) : ''}
    ${show('all') ? shelf('Your top artists', artistsHtml) : ''}
    ${show('new') ? shelf('New in the vault', newAlbums, { eyebrow: 'Recently added' }) : ''}
    ${show('genres') || show('mixes') ? shelf('Genre mixes', mixCards(genreMixes), { more: '#/explore' }) : ''}
    ${(show('mixes') || show('genres')) && decadeMixes.length ? shelf('Decades', mixCards(decadeMixes)) : ''}
    ${show('all') && pls ? shelf('Your playlists', pls, { more: '#/library' }) : ''}
    ${chip === 'recent' && !recentHtml ? `<div class="empty"><h3>Nothing played yet</h3><p>Play something and it'll show up here.</p></div>` : ''}`;
}

/* ---------- EXPLORE: search + "Browse all" genre tiles ---------- */
function genreTile(g) {
  const art = g.songs.find((s) => s.cover)?.id || g.songs[0]?.id;
  return `<a class="gtile" href="#/genre/${enc(g.name)}" style="--c:${g.color}">
    <span class="gtile-name">${esc(g.name)}</span>
    ${art ? `<img class="gtile-art" loading="lazy" src="${cov(art)}" alt="" onerror="this.remove()">` : ''}
  </a>`;
}
function viewExplore() {
  const head = `<div class="explore-head">
      <h1 class="page-title">Explore</h1>
      <label class="searchbox big"><span class="searchbox-icon">${icon('search')}</span>
        <input id="pageSearch" type="search" placeholder="What do you want to listen to?" autocomplete="off" enterkeyhint="search"></label>
    </div>`;
  if (!state.songs.length) return head + emptyLibrary();
  if (state.q.trim()) return head + searchResults(state.q.trim());
  const genres = [...state.genres.values()].sort((a, b) => b.songs.length - a.songs.length);
  const decs = Mix.decadeMixes();
  const creators = [...state.creators.values()].sort((a, b) => b.credits.length - a.credits.length).slice(0, 12);
  const noGenre = state.songs.filter((s) => !s._genres.length).length;
  return head
    + (genres.length ? `<section class="section"><div class="section-head"><h2 class="section-title">Browse all</h2></div>
        <div class="genre-grid">${genres.map(genreTile).join('')}</div>
        ${noGenre ? `<p class="hint">${noGenre} song${noGenre > 1 ? 's have' : ' has'} no genre tag${isAdmin() ? ' — add one in the admin panel → Songs.' : '.'}</p>` : ''}</section>`
      : `<div class="empty"><h3>No genres yet</h3><p>Genres come from your files' tags${isAdmin() ? ' — you can add them in the admin panel.' : '.'}</p></div>`)
    + (decs.length ? `<section class="section"><div class="section-head"><h2 class="section-title">Decades</h2></div>
        <div class="genre-grid small">${decs.map((m) => `<a class="gtile" href="#/mix/${enc(m.id)}" style="--c:${m.color}"><span class="gtile-name">${esc(m.short)}</span>${m.coverIds[0] ? `<img class="gtile-art" src="${cov(m.coverIds[0])}" alt="" onerror="this.remove()">` : ''}</a>`).join('')}</div></section>` : '')
    + (creators.length ? shelf('Songwriters & producers', creators.map((c) => card({ go: `#/creator/${enc(c.name)}`, initial: true, round: true, title: c.name, sub: [...c.roles.keys()].slice(0, 2).join(' · ') })).join('')) : '');
}

function searchResults(q) {
  const ql = q.toLowerCase();
  const m = (str) => (str || '').toLowerCase().includes(ql);
  const starts = (str) => (str || '').toLowerCase().startsWith(ql);
  const songs = state.songs.filter((s) => m(s.title) || m(s.artist) || m(s.album) || (s.credits || []).some((c) => m(c.name)))
    .sort((a, b) => (starts(b.title) - starts(a.title)) || (state.plays[b.id] || 0) - (state.plays[a.id] || 0));
  const albums = [...state.albums.values()].filter((a) => m(a.title) || m(a.artist)).slice(0, 12);
  const artists = [...state.artists.values()].filter((a) => m(a.name)).slice(0, 12);
  const creators = [...state.creators.values()].filter((c) => m(c.name) && !state.artists.has(c.name)).slice(0, 12);
  const genres = [...state.genres.values()].filter((g) => m(g.name));
  const pls = state.playlists.filter((p) => m(p.name));
  if (!songs.length && !albums.length && !artists.length && !creators.length && !genres.length && !pls.length) {
    return `<div class="empty"><h3>No results for “${esc(q)}”</h3><p>Check the spelling or try another word.</p></div>`;
  }
  /* top result: an exact-ish artist, else album, else song */
  const ctx = setCtx('search', songs.map((s) => s.id));
  let top = '';
  const ta = artists.find((a) => starts(a.name)) || null;
  const tal = !ta && albums.find((a) => starts(a.title));
  if (ta) top = `<a class="top-result" href="#/artist/${enc(ta.name)}"><span class="tr-art round">${artImg(ta.songs[0]?.id, 'artist')}</span><span class="tr-title">${esc(ta.name)}</span><span class="tr-kind">Artist</span></a>`;
  else if (tal) top = `<a class="top-result" href="#/album/${tal.key}"><span class="tr-art">${artImg(tal.songs[0].id, 'album')}</span><span class="tr-title">${esc(tal.title)}</span><span class="tr-kind">Album • ${esc(tal.artist)}</span></a>`;
  else if (songs[0]) top = `<div class="top-result" data-sid="${songs[0].id}" data-ctx="${ctx}" data-i="0" role="button" tabindex="0"><span class="tr-art">${artImg(songs[0].id)}</span><span class="tr-title">${esc(songs[0].title)}</span><span class="tr-kind">Song • ${esc(songs[0].artist)}</span><span class="card-play tr-play" aria-hidden="true">${icon('play')}</span></div>`;
  return `<div class="results-top">
      ${top ? `<section class="section"><div class="section-head"><h2 class="section-title">Top result</h2></div>${top}</section>` : ''}
      ${songs.length ? `<section class="section grow"><div class="section-head"><h2 class="section-title">Songs</h2></div><div class="rows">${songs.slice(0, 6).map((s, i) => songRow(s, ctx, i)).join('')}</div></section>` : ''}
    </div>
    ${songs.length > 6 ? `<section class="section"><div class="section-head"><h2 class="section-title">More songs</h2></div><div class="rows">${songs.slice(6, 40).map((s, i) => songRow(s, ctx, i + 6)).join('')}</div></section>` : ''}
    ${artists.length ? shelf('Artists', artists.map((a) => card({ go: `#/artist/${enc(a.name)}`, art: a.songs[0]?.id, kind: 'artist', round: true, title: a.name, sub: 'Artist' })).join('')) : ''}
    ${albums.length ? shelf('Albums', albums.map((a) => card({ go: `#/album/${a.key}`, art: a.songs[0].id, kind: 'album', title: a.title, sub: a.artist })).join('')) : ''}
    ${creators.length ? shelf('Songwriters & producers', creators.map((c) => card({ go: `#/creator/${enc(c.name)}`, initial: true, round: true, title: c.name, sub: [...c.roles.keys()].join(' · ') })).join('')) : ''}
    ${genres.length ? `<section class="section"><div class="section-head"><h2 class="section-title">Genres</h2></div><div class="genre-grid">${genres.map(genreTile).join('')}</div></section>` : ''}
    ${pls.length ? shelf('Playlists', pls.map((p) => card({ go: `#/playlist/${p.id}`, art: plCover(p), title: p.name, sub: `${p.songIds.length} songs` })).join('')) : ''}`;
}

/* ---------- GENRE page — every genre is its own tab ---------- */
function viewGenre(name) {
  const g = state.genres.get(name) || [...state.genres.values()].find((x) => x.name.toLowerCase() === String(name).toLowerCase());
  if (!g) return `<div class="empty"><h3>Genre not found</h3><p><a href="#/explore">Back to Explore</a></p></div>`;
  const all = [...state.genres.values()].sort((a, b) => b.songs.length - a.songs.length);
  const tabs = `<div class="chips genre-tabs">${all.map((x) => `<a class="chip${x === g ? ' active' : ''}" href="#/genre/${enc(x.name)}">${esc(x.name)}</a>`).join('')}</div>`;
  const songs = [...g.songs].sort((a, b) => (state.plays[b.id] || 0) - (state.plays[a.id] || 0) || (b.addedAt || 0) - (a.addedAt || 0));
  const ids = songs.map((s) => s.id);
  const ctx = setCtx('genre', ids); state.ctx['col-genre'] = ids;
  const mix = Mix.genreMix(g.name);
  const mctx = setCtx('genre-mix', mix ? mix.songIds : ids);
  const artists = [...new Set(songs.map((s) => s.artist))].map((n) => state.artists.get(n)).filter(Boolean);
  const albums = [...new Set(songs.filter((s) => s.album).map((s) => albumKey(s)))].map((k) => state.albums.get(k)).filter(Boolean);
  /* related genres: genres shared by the same artists */
  const rel = new Map();
  for (const a of artists) for (const s of a.songs) for (const x of s._genres) if (x !== g.name) rel.set(x, (rel.get(x) || 0) + 1);
  const related = [...rel].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([n]) => state.genres.get(n)).filter(Boolean);
  return `${tabs}
    <div class="genre-hero" style="--c:${g.color}">
      <div class="gh-kicker">Genre</div>
      <h1 class="gh-title">${esc(g.name)}</h1>
      <div class="gh-sub">${songs.length} song${songs.length !== 1 ? 's' : ''} • ${artists.length} artist${artists.length !== 1 ? 's' : ''}${albums.length ? ` • ${albums.length} album${albums.length !== 1 ? 's' : ''}` : ''}</div>
      <div class="hero-actions">
        <button class="btn-pill solid" data-act="play-ctx" data-ctxid="${mctx}">${icon('play')}<span>Play ${esc(g.name)} Mix</span></button>
        <button class="btn-pill ghost" data-act="shuffle-ctx" data-ctxid="${ctx}">${icon('shuffle')}<span>Shuffle all</span></button>
        ${dlBtn(ids, 'col-genre')}
      </div>
    </div>
    <section class="section"><div class="section-head"><h2 class="section-title">Popular</h2></div>
      <div class="rows">${songs.slice(0, 5).map((s, i) => songRow(s, ctx, i)).join('')}</div></section>
    ${mix ? shelf('Mixes', card({ go: `#/mix/${enc(mix.id)}`, mix, title: mix.title, sub: mix.subtitle, playCtx: mctx }) + artists.slice(0, 6).map((a) => { const am = Mix.artistMix(a.name); return am ? card({ go: `#/mix/${enc(am.id)}`, mix: am, title: am.title, sub: 'Artist radio', playCtx: setCtx('am-' + a.name, am.songIds) }) : ''; }).join('')) : ''}
    ${albums.length ? shelf('Albums', albums.map((a) => card({ go: `#/album/${a.key}`, art: a.songs[0].id, kind: 'album', title: a.title, sub: `${a.artist}${a.year ? ' • ' + a.year : ''}` })).join('')) : ''}
    ${shelf('Artists', artists.map((a) => card({ go: `#/artist/${enc(a.name)}`, art: a.songs[0]?.id, kind: 'artist', round: true, title: a.name, sub: 'Artist' })).join(''))}
    ${related.length ? `<section class="section"><div class="section-head"><h2 class="section-title">Related genres</h2></div><div class="genre-grid small">${related.map(genreTile).join('')}</div></section>` : ''}
    ${songs.length > 5 ? `<section class="section"><div class="section-head"><h2 class="section-title">All ${esc(g.name)} songs</h2></div><div class="rows">${songs.map((s, i) => songRow(s, ctx, i)).join('')}</div></section>` : ''}`;
}

/* ---------- LIBRARY ---------- */
function viewLibrary() {
  const tabs = [['playlists', 'Playlists'], ['mixes', 'Mixes'], ['songs', 'Songs'], ['albums', 'Albums'], ['artists', 'Artists'], ['downloads', 'Downloads']];
  const chips = tabs.map(([id, label]) => `<button class="chip${state.libTab === id ? ' active' : ''}" data-libtab="${id}">${label}</button>`).join('');
  let body = '';
  const t = state.libTab;
  if (t === 'songs') {
    if (!state.songs.length) body = emptyLibrary();
    else {
      const songs = [...state.songs].sort(state.songSort === 'recent' ? (a, b) => (b.addedAt || 0) - (a.addedAt || 0) : (a, b) => a.title.localeCompare(b.title));
      const ctx = setCtx('lib-songs', songs.map((s) => s.id));
      body = `<section class="section"><div class="section-head">
          <div><div class="section-eyebrow">${songs.length} songs</div><h2 class="section-title">All songs</h2></div>
          <div class="head-actions">
            <button class="section-more" data-act="sort-toggle">${state.songSort === 'recent' ? 'Recently added' : 'A–Z'}</button>
            <button class="section-more" data-act="shuffle-ctx" data-ctxid="${ctx}">Shuffle</button>
          </div></div>
        <div class="rows">${songs.map((s, i) => songRow(s, ctx, i)).join('')}</div></section>`;
    }
  } else if (t === 'mixes') {
    const all = [...Mix.daily(), ...Mix.genreMixes(), ...Mix.decadeMixes()];
    body = all.length ? shelf('Your mixes', all.map((m) => card({ go: `#/mix/${enc(m.id)}`, mix: m, title: m.title, sub: m.subtitle, playCtx: setCtx('mx-' + m.id, m.songIds) })).join(''), { grid: true, eyebrow: 'Rebuilt every day' })
      : `<div class="empty">${icon('mix')}<h3>No mixes yet</h3><p>Mixes appear once there are a few songs in the vault.</p></div>`;
  } else if (t === 'albums') {
    const albums = [...state.albums.values()].sort((a, b) => a.artist.localeCompare(b.artist) || (a.year || 0) - (b.year || 0));
    body = albums.length ? shelf('Albums', albums.map((a) => card({ go: `#/album/${a.key}`, art: a.songs[0].id, kind: 'album', title: a.title, sub: `${a.artist}${a.year ? ' • ' + a.year : ''}` })).join(''), { grid: true })
      : `<div class="empty"><h3>No albums yet</h3><p>Album pages appear automatically from your files' tags.</p></div>`;
  } else if (t === 'artists') {
    const artists = [...state.artists.values()].sort((a, b) => a.name.localeCompare(b.name));
    body = artists.length ? shelf('Artists', artists.map((a) => card({ go: `#/artist/${enc(a.name)}`, art: a.songs[0]?.id, kind: 'artist', round: true, title: a.name, sub: `${a.songs.length} songs` })).join(''), { grid: true })
      : `<div class="empty"><h3>No artists yet</h3></div>`;
  } else if (t === 'playlists') {
    const cards = state.playlists.map((p) => card({ go: `#/playlist/${p.id}`, art: plCover(p), title: p.name, sub: `${p.songIds.length} songs` })).join('');
    body = `<section class="section"><div class="section-head"><h2 class="section-title">Playlists</h2>
      ${state.offline ? '' : `<button class="section-more" data-act="new-playlist">+ New playlist</button>`}</div>
      ${cards ? `<div class="gridwrap">${cards}</div>` : `<div class="empty">${icon('pladd')}<h3>No playlists yet</h3><p>Create one, or save any mix as a playlist.</p>${state.offline ? '' : `<button class="btn-pill solid" data-act="new-playlist">${icon('plus')}<span>New playlist</span></button>`}</div>`}
    </section>`;
  } else if (t === 'downloads') {
    const dls = state.songs.filter((s) => DL.set.has(s.id));
    const ctx = setCtx('lib-dl', dls.map((s) => s.id));
    body = dls.length
      ? `<section class="section"><div class="section-head">
          <div><div class="section-eyebrow">${dls.length} songs on this device</div><h2 class="section-title">Downloads</h2></div>
          <div class="head-actions"><button class="section-more" data-act="shuffle-ctx" data-ctxid="${ctx}">Shuffle</button><button class="section-more" data-act="rm-all-dl">Remove all</button></div></div>
        <div class="rows">${dls.map((s, i) => songRow(s, ctx, i)).join('')}</div></section>`
      : `<div class="empty">${icon('download')}<h3>No downloads yet</h3><p>Use ⋮ → “Download” on any song, album, mix or playlist to keep it on this device for offline listening.</p></div>`;
  }
  return `<h1 class="page-title">Your library</h1><div class="tabs">${chips}</div>${body}`;
}

/* ---------- detail pages ---------- */
function heroHtml(o) {
  return `<div class="hero${o.round ? ' round' : ''}" style="--c:${o.color || '#2a2a2a'}">
    <div class="hero-art">${o.artHtml || artImg(o.art, o.kind)}</div>
    <div class="hero-info">
      <div class="hero-kind">${esc(o.kindLabel)}</div>
      <h1 class="hero-title">${esc(o.title)}</h1>
      ${o.desc ? `<p class="hero-desc">${esc(o.desc)}</p>` : ''}
      <div class="hero-sub">${o.subHtml || ''}</div>
      <div class="hero-actions">${o.actions || ''}</div>
    </div>
  </div>`;
}
function dlBtn(ids, colId) {
  const all = ids.length && ids.every((id) => DL.set.has(id));
  return `<button class="btn-pill ghost${all ? ' on' : ''}" data-act="dl-col" data-colid="${colId}" title="Download for offline">${icon(all ? 'check' : 'download')}<span>${all ? 'Downloaded' : 'Download'}</span></button>`;
}
const playBtns = (ctx) => `<button class="btn-pill solid" data-act="play-ctx" data-ctxid="${ctx}">${icon('play')}<span>Play</span></button>
  <button class="btn-pill ghost" data-act="shuffle-ctx" data-ctxid="${ctx}">${icon('shuffle')}<span>Shuffle</span></button>`;

function creditsSummary(songs) {
  const by = new Map();
  for (const s of songs) for (const c of s.credits || []) {
    if (!by.has(c.role)) by.set(c.role, new Set());
    by.get(c.role).add(c.name);
  }
  if (!by.size) return '';
  return `<section class="section"><div class="section-head"><h2 class="section-title">Credits</h2></div><div class="credit-list">
    ${[...by].map(([role, names]) => `<div class="credit-group"><div class="credit-role">${esc(role)}</div><div class="credit-names">${[...names].map((n) => `<a href="#/creator/${enc(n)}">${esc(n)}</a>`).join('')}</div></div>`).join('')}
  </div></section>`;
}

function viewAlbum(param) {
  const al = state.albums.get(enc(param)) || state.albums.get(param);
  if (!al) return `<div class="empty"><h3>Album not found</h3></div>`;
  const ids = al.songs.map((s) => s.id);
  const ctx = setCtx('album', ids); state.ctx['col-album'] = ids;
  const rows = al.songs.map((s, i) => songRow(s, ctx, i, { num: s.track || i + 1, sub: esc(s.artist) })).join('');
  const more = [...(state.artists.get(al.artist)?.albums || [])].filter((k) => k !== al.key).map((k) => state.albums.get(k)).filter(Boolean);
  return heroHtml({
    art: al.songs[0].id, kind: 'album', kindLabel: 'Album', title: al.title, color: colorFor(al.key),
    subHtml: `<a href="#/artist/${enc(al.artist)}">${esc(al.artist)}</a> • ${al.year ? al.year + ' • ' : ''}${al.songs.length} songs, ${fmtLong(al.dur)}`,
    actions: `${playBtns(ctx)}${dlBtn(ids, 'col-album')}
      <button class="icon-btn" data-menu-col="col-album" data-coltitle="${esc(al.title)}" data-colkind="album" data-sid="${al.songs[0].id}" aria-label="More">${icon('more')}</button>`,
  }) + `<div class="rows" style="margin-top:14px">${rows}</div>`
    + creditsSummary(al.songs)
    + (more.length ? shelf(`More by ${al.artist}`, more.map((a) => card({ go: `#/album/${a.key}`, art: a.songs[0].id, kind: 'album', title: a.title, sub: a.year ? String(a.year) : 'Album' })).join('')) : '');
}

function viewArtist(param) {
  const ar = state.artists.get(param);
  if (!ar) return `<div class="empty"><h3>Artist not found</h3></div>`;
  const songs = [...ar.songs].sort((a, b) => (state.plays[b.id] || 0) - (state.plays[a.id] || 0) || a.title.localeCompare(b.title));
  const ids = songs.map((s) => s.id);
  const ctx = setCtx('artist', ids); state.ctx['col-artist'] = ids;
  const albums = [...ar.albums].map((k) => state.albums.get(k)).filter(Boolean).sort((a, b) => (b.year || 0) - (a.year || 0));
  const radio = Mix.artistMix(ar.name);
  const appears = state.creators.get(ar.name)?.credits.filter((c) => c.song.artist !== ar.name) || [];
  const appearsCtx = setCtx('artist-feat', appears.map((c) => c.song.id));
  const rows = songs.map((s, i) => songRow(s, ctx, i, { sub: `${esc(s.album || 'Single')}${state.plays[s.id] ? ' • ' + state.plays[s.id] + ' plays' : ''}` })).join('');
  return heroHtml({
    art: songs[0]?.id, kind: 'artist', kindLabel: 'Artist', title: ar.name, round: true, color: colorFor(ar.name),
    subHtml: `${songs.length} songs${albums.length ? ` • ${albums.length} album${albums.length > 1 ? 's' : ''}` : ''}`,
    actions: `${playBtns(ctx)}${dlBtn(ids, 'col-artist')}`,
  })
  + `<section class="section"><div class="section-head"><h2 class="section-title">Popular</h2></div><div class="rows">${rows}</div></section>`
  + (albums.length ? shelf('Discography', albums.map((a) => card({ go: `#/album/${a.key}`, art: a.songs[0].id, kind: 'album', title: a.title, sub: a.year ? String(a.year) : 'Album' })).join('')) : '')
  + (radio ? shelf('Radio', card({ go: `#/mix/${enc(radio.id)}`, mix: radio, title: radio.title, sub: radio.subtitle, playCtx: setCtx('ar-radio', radio.songIds) })) : '')
  + (appears.length ? `<section class="section"><div class="section-head"><h2 class="section-title">Appears on</h2></div><div class="rows">${appears.map((c, i) => songRow(c.song, appearsCtx, i, { sub: `${esc(c.song.artist)} • ${esc(c.role)}` })).join('')}</div></section>` : '')
  + (state.creators.has(ar.name) ? `<p class="hint"><a href="#/creator/${enc(ar.name)}">See all of ${esc(ar.name)}'s credits →</a></p>` : '');
}

/* ---------- CREATOR page: songwriters, producers, featured artists… ---------- */
function viewCreator(name) {
  const cr = state.creators.get(name);
  if (!cr) {
    if (state.artists.has(name)) return viewArtist(name);
    return `<div class="empty"><h3>Creator not found</h3></div>`;
  }
  const allSongs = [...new Map(cr.credits.map((c) => [c.song.id, c.song])).values()];
  const ids = allSongs.map((s) => s.id);
  const ctx = setCtx('creator', ids); state.ctx['col-creator'] = ids;
  const roles = [...cr.roles].sort((a, b) => b[1] - a[1]);
  const byRole = roles.map(([role]) => {
    const list = cr.credits.filter((c) => c.role === role).map((c) => c.song);
    const rctx = setCtx('cr-' + role, list.map((s) => s.id));
    const verb = { Songwriter: 'Written', Lyricist: 'Lyrics', Composer: 'Composed', Producer: 'Produced', 'Co-producer': 'Co-produced', 'Featured artist': 'Featured on', 'Mixing engineer': 'Mixed', 'Mastering engineer': 'Mastered', Remixer: 'Remixed', Arranger: 'Arranged' }[role] || role;
    return `<section class="section"><div class="section-head"><div><div class="section-eyebrow">${list.length} song${list.length !== 1 ? 's' : ''}</div><h2 class="section-title">${esc(verb)}</h2></div></div>
      <div class="rows">${list.map((s, i) => songRow(s, rctx, i)).join('')}</div></section>`;
  }).join('');
  /* collaborators: other people credited on the same songs, plus performing artists */
  const collab = new Map();
  for (const s of allSongs) {
    if (s.artist !== name) collab.set(s.artist, { name: s.artist, kind: 'artist', n: (collab.get(s.artist)?.n || 0) + 1 });
    for (const c of s.credits || []) if (c.name !== name) collab.set(c.name, { name: c.name, kind: state.artists.has(c.name) ? 'artist' : 'creator', n: (collab.get(c.name)?.n || 0) + 1 });
  }
  const collabs = [...collab.values()].sort((a, b) => b.n - a.n).slice(0, 14);
  return heroHtml({
    artHtml: initialArt(name), round: true, kindLabel: 'Creator', title: name, color: colorFor(name),
    subHtml: `${roles.map(([r]) => esc(r)).join(' · ')} • ${allSongs.length} song${allSongs.length !== 1 ? 's' : ''}${state.artists.has(name) ? ` • <a href="#/artist/${enc(name)}">Artist page</a>` : ''}`,
    actions: `${playBtns(ctx)}${dlBtn(ids, 'col-creator')}`,
  }) + byRole
    + (collabs.length ? shelf('Worked with', collabs.map((c) => c.kind === 'artist'
      ? card({ go: `#/artist/${enc(c.name)}`, art: state.artists.get(c.name)?.songs[0]?.id, kind: 'artist', round: true, title: c.name, sub: `${c.n} song${c.n > 1 ? 's' : ''} together` })
      : card({ go: `#/creator/${enc(c.name)}`, initial: true, round: true, title: c.name, sub: `${c.n} song${c.n > 1 ? 's' : ''} together` })).join('')) : '');
}

function viewPlaylist(id) {
  const p = state.playlists.find((x) => x.id === id);
  if (!p) return `<div class="empty"><h3>Playlist not found</h3></div>`;
  const songs = p.songIds.map((sid) => state.byId[sid]).filter(Boolean);
  const ids = songs.map((s) => s.id);
  const ctx = setCtx('playlist', ids); state.ctx['col-pl'] = ids;
  const dur = songs.reduce((t, s) => t + (s.duration || 0), 0);
  return heroHtml({
    art: plCover(p), kind: 'playlist', kindLabel: 'Playlist', title: p.name, color: colorFor(p.id),
    subHtml: `${esc(state.user.name)} • ${songs.length} songs${songs.length ? `, ${fmtLong(dur)}` : ''}`,
    actions: `${playBtns(ctx)}${dlBtn(ids, 'col-pl')}
      <button class="icon-btn" data-menu-col="col-pl" data-coltitle="${esc(p.name)}" data-colkind="playlist" data-plid="${p.id}" aria-label="More">${icon('more')}</button>`,
  }) + (songs.length
    ? `<div class="rows" style="margin-top:14px">${songs.map((s, i) => songRow(s, ctx, i, { mctx: `pl:${p.id}` })).join('')}</div>`
    : `<div class="empty">${icon('note')}<h3>Nothing here yet</h3><p>Use ⋮ on any song and choose “Add to playlist”.</p></div>`);
}

function viewMix(id) {
  const m = Mix.get(id);
  if (!m) return `<div class="empty">${icon('mix')}<h3>This mix isn't available</h3><p>Mixes need a few songs to work with.</p></div>`;
  const songs = m.songIds.map((x) => state.byId[x]).filter(Boolean);
  const ids = songs.map((s) => s.id);
  const ctx = setCtx('mix', ids); state.ctx['col-mix'] = ids;
  const dur = songs.reduce((t, s) => t + (s.duration || 0), 0);
  return heroHtml({
    artHtml: mixArt(m), kindLabel: m.kicker, title: m.title, color: m.color, desc: m.desc,
    subHtml: `${songs.length} songs, ${fmtLong(dur)} • ${m.kind === 'daily' || m.id.includes(':') ? 'Updated daily' : ''}`,
    actions: `${playBtns(ctx)}
      <button class="btn-pill ghost" data-act="save-mix" data-mixid="${esc(m.id)}">${icon('pladd')}<span>Save as playlist</span></button>
      ${dlBtn(ids, 'col-mix')}`,
  }) + `<div class="rows" style="margin-top:14px">${songs.map((s, i) => songRow(s, ctx, i)).join('')}</div>`;
}

/* ---------- song credits (everyone) ---------- */
function openCredits(sid) {
  const s = state.byId[sid]; if (!s) return;
  const by = new Map([['Main artist', [s.artist]]]);
  for (const c of s.credits || []) { if (!by.has(c.role)) by.set(c.role, []); by.get(c.role).push(c.name); }
  const link = (n, role) => (role === 'Main artist' || (role === 'Featured artist' && state.artists.has(n)))
    ? `<a href="#/artist/${enc(n)}" data-close-modal-link>${esc(n)}</a>` : `<a href="#/creator/${enc(n)}" data-close-modal-link>${esc(n)}</a>`;
  openModal(`<div class="credits-head"><span class="credits-art">${artImg(s.id)}</span>
      <div><h3>${esc(s.title)}</h3><div class="muted">${esc(s.artist)}${s.album ? ' • ' + esc(s.album) : ''}${s.year ? ' • ' + s.year : ''}</div></div></div>
    <div class="credit-list modal-credits">${[...by].map(([role, names]) => `<div class="credit-group"><div class="credit-role">${esc(role)}</div><div class="credit-names">${names.map((n) => link(n, role)).join('')}</div></div>`).join('')}</div>
    ${!(s.credits || []).length ? `<p class="hint">No credits added yet${isAdmin() ? '.' : ' — an admin can add songwriters, producers and more.'}</p>` : ''}
    <div class="song-facts">${s.genre ? `<span>${esc(s.genre)}</span>` : ''}<span>${fmtT(s.duration)}</span>${s.addedAt ? `<span>Added ${new Date(s.addedAt).toLocaleDateString()}</span>` : ''}</div>
    <div class="modal-actions">${isAdmin() ? `<button class="btn-ghost" data-act="edit-song" data-sid="${s.id}">${icon('edit')} Edit info & credits</button>` : ''}
      <button class="btn-primary" data-close-modal>Done</button></div>`);
}
