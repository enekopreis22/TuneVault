/* TuneVault — mix engine.
 *  • Autoplay (radio): builds a brand-new mix every time from what's playing now —
 *    similar artists, genres, era and credited creators, with fresh randomness each call.
 *  • Automated mixes: My Mix 1–4, Discover, On Repeat, Forgotten Favourites, New Arrivals,
 *    Supermix, plus genre / decade / artist mixes. They're personal (built from your plays)
 *    and stable for a day, then rebuild themselves the next day.
 */
'use strict';

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const dayKey = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };

const Mix = {
  _cache: null,
  invalidate() { this._cache = null; },

  /* weighted taste profile of a set of (song, weight) pairs */
  profile(entries) {
    const p = { artists: new Map(), genres: new Map(), decades: new Map(), credits: new Map(), albums: new Map(), max: {} };
    const bump = (m, k, w) => { if (k != null && k !== '') m.set(k, (m.get(k) || 0) + w); };
    for (const [s, w] of entries) {
      bump(p.artists, s.artist, w);
      if (s.albumArtist !== s.artist) bump(p.artists, s.albumArtist, w * 0.5);
      for (const g of s._genres || []) bump(p.genres, g, w);
      bump(p.decades, decadeOf(s), w);
      for (const c of s.credits || []) bump(p.credits, c.name, w * 0.7);
      if (s.album) bump(p.albums, albumKey(s), w);
    }
    for (const k of ['artists', 'genres', 'decades', 'credits', 'albums']) p.max[k] = Math.max(1e-9, ...p[k].values());
    return p;
  },
  affinity(s, p) {
    const n = (k, key) => (p[k].get(key) || 0) / p.max[k];
    let g = 0; for (const x of s._genres || []) g = Math.max(g, n('genres', x));
    let c = 0; for (const x of s.credits || []) c = Math.max(c, n('credits', x.name));
    return 3 * n('artists', s.artist) + 2.4 * g + 1.1 * n('decades', decadeOf(s)) + 1.5 * c + 0.8 * (s.album ? n('albums', albumKey(s)) : 0);
  },

  /* the listener's taste: play counts + a boost for recent listening */
  taste() {
    const w = new Map();
    for (const [id, n] of Object.entries(state.plays || {})) if (state.byId[id]) w.set(id, Math.log2(1 + n));
    (state.recents || []).slice(0, 60).forEach((id, i) => { if (state.byId[id]) w.set(id, (w.get(id) || 0) + 1.5 * (1 - i / 60)); });
    if (!w.size) for (const s of state.songs) w.set(s.id, 1);
    return [...w].map(([id, x]) => [state.byId[id], x]);
  },

  /* choose n songs from scored candidates, spreading artists out */
  pick(scored, n, rand, { jitter = 1.6, perArtist = 2 } = {}) {
    const artistCount = new Map(state.songs.map((s) => [s.artist, 0]));
    const ranked = scored.map(([s, sc]) => [s, sc + rand() * jitter]).sort((a, b) => b[1] - a[1]).map(([s]) => s);
    const cap = Math.max(perArtist, Math.ceil(n / Math.max(1, new Set(ranked.map((s) => s.artist)).size)));
    const out = [], rest = [];
    for (const s of ranked) {
      if (out.length >= n) break;
      if ((artistCount.get(s.artist) || 0) < cap) { out.push(s); artistCount.set(s.artist, (artistCount.get(s.artist) || 0) + 1); }
      else rest.push(s);
    }
    for (const s of rest) { if (out.length >= n) break; out.push(s); }
    for (let i = 1; i < out.length; i++) {             // avoid the same artist back to back
      if (out[i].artist === out[i - 1].artist) {
        const j = out.findIndex((x, k) => k > i && x.artist !== out[i - 1].artist && (!out[k + 1] || out[k + 1].artist !== out[i].artist));
        if (j > -1) [out[i], out[j]] = [out[j], out[i]];
      }
    }
    return out.map((s) => s.id);
  },

  /* AUTOPLAY: a fresh mix every call, seeded by what's playing right now */
  radio(seedIds, exclude = new Set(), n = 20) {
    const seeds = seedIds.map((id) => state.byId[id]).filter(Boolean);
    if (!seeds.length || state.songs.length < 2) return [];
    const p = this.profile(seeds.map((s, i) => [s, 1 + i / seeds.length]));   // latest songs weigh most
    const tasteP = this.profile(this.taste());
    let cands = state.songs.filter((s) => !exclude.has(s.id));
    if (cands.length < Math.min(5, state.songs.length - 1)) {
      const lastFew = new Set(seedIds.slice(-3));
      cands = state.songs.filter((s) => !lastFew.has(s.id));
    }
    const rand = Math.random;
    const scored = cands.map((s) => [s, this.affinity(s, p) * 1.0 + this.affinity(s, tasteP) * 0.35 + (rand() < 0.12 ? 1.5 : 0)]);
    return this.pick(scored, n, rand, { jitter: 2.2, perArtist: 2 });
  },

  build(id, title, ids, extra = {}) {
    const covers = [], seen = new Set();
    for (const sid of ids) {
      const s = state.byId[sid]; if (!s) continue;
      const k = s.cover || sid;
      if (!seen.has(k)) { seen.add(k); covers.push(sid); }
      if (covers.length === 4) break;
    }
    const artists = [...new Set(ids.map((x) => state.byId[x]?.artist).filter(Boolean))];
    const subtitle = extra.subtitle || (artists.length > 2 ? `${artists.slice(0, 2).join(', ')} and more` : artists.join(' & '));
    return { id, title, short: extra.short || title, kicker: extra.kicker || 'Mix', subtitle, desc: extra.desc || '', songIds: ids, coverIds: covers, color: extra.color || colorFor(id + title), kind: extra.kind || 'mix' };
  },
  rngFor(id) { return mulberry32(hashStr(`${state.user?.id || 'offline'}|${dayKey()}|${id}`)); },

  /* --- named mixes --- */
  genreMix(name) {
    const g = state.genres.get(name); if (!g) return null;
    const rand = this.rngFor('genre:' + name);
    const p = this.profile(g.songs.map((s) => [s, 1]));
    const tasteP = this.profile(this.taste());
    const scored = state.songs.map((s) => [s, ((s._genres || []).includes(name) ? 5 : 0) + this.affinity(s, p) * 0.6 + this.affinity(s, tasteP) * 0.4]);
    const ids = this.pick(scored, Math.min(30, Math.max(g.songs.length, Math.min(12, state.songs.length))), rand, { perArtist: 3 });
    return this.build('genre:' + name, `${name} Mix`, ids, { kicker: 'Genre mix', short: name, color: g.color, desc: `${name} and music that sounds like it, picked for you.` });
  },
  decadeMix(dec) {
    dec = +dec;
    const songs = state.songs.filter((s) => decadeOf(s) === dec);
    if (songs.length < 3) return null;
    const rand = this.rngFor('decade:' + dec);
    const tasteP = this.profile(this.taste());
    const ids = this.pick(songs.map((s) => [s, this.affinity(s, tasteP)]), 30, rand, { perArtist: 3 });
    const label = `${String(dec).slice(2)}s`;
    return this.build('decade:' + dec, `${dec}s Mix`, ids, { kicker: 'Decade', short: `${label}`, color: colorFor('decade' + dec), desc: `Your library's ${dec}s, weighted to what you like.` });
  },
  artistMix(name) {
    const ar = state.artists.get(name); if (!ar) return null;
    const rand = this.rngFor('artist:' + name);
    const p = this.profile(ar.songs.map((s) => [s, 1]));
    const scored = state.songs.map((s) => [s, (s.artist === name ? 2.5 : 0) + this.affinity(s, p)]);
    const ids = this.pick(scored, Math.min(30, state.songs.length), rand, { perArtist: 4 });
    return this.build('artist:' + name, `${name} Radio`, ids, { kicker: 'Radio', short: name, color: colorFor(name), desc: `${name} and similar music from your library.` });
  },

  /* --- personal daily mixes --- */
  daily() {
    const key = `${state.user?.id}|${dayKey()}|${state.songs.length}|${Object.keys(state.plays || {}).length}`;
    if (this._cache && this._cache.key === key) return this._cache.list;
    const list = [];
    if (state.songs.length < 4) { this._cache = { key, list }; return list; }
    const plays = state.plays || {};
    const taste = this.taste();
    const tasteP = this.profile(taste);
    const name = state.user?.name || 'you';

    /* My Mix 1–4: one per taste cluster (your top genres, else top artists) */
    const genreRank = [...tasteP.genres].sort((a, b) => b[1] - a[1]).map(([g]) => g).filter((g) => (state.genres.get(g)?.songs.length || 0) >= 2);
    const anchors = genreRank.length ? genreRank : [...tasteP.artists].sort((a, b) => b[1] - a[1]).map(([a]) => a);
    const used = new Set();
    anchors.slice(0, 4).forEach((anchor, i) => {
      const isGenre = state.genres.has(anchor) && genreRank.length;
      const seedSongs = taste.filter(([s]) => (isGenre ? (s._genres || []).includes(anchor) : s.artist === anchor));
      const p = this.profile(seedSongs.length ? seedSongs : (isGenre ? state.genres.get(anchor).songs : state.artists.get(anchor)?.songs || []).map((s) => [s, 1]));
      const rand = this.rngFor('my' + (i + 1));
      const scored = state.songs.map((s) => {
        const familiar = plays[s.id] ? Math.min(1.5, Math.log2(1 + plays[s.id]) * 0.6) : 0;
        const inAnchor = isGenre ? ((s._genres || []).includes(anchor) ? 3 : 0) : (s.artist === anchor ? 3 : 0);
        return [s, inAnchor + this.affinity(s, p) + familiar - (used.has(s.id) ? 2 : 0)];
      });
      const ids = this.pick(scored, Math.min(25, state.songs.length), rand, { perArtist: 3 });
      ids.forEach((x) => used.add(x));
      list.push(this.build('my' + (i + 1), `My Mix ${i + 1}`, ids, {
        kicker: 'Made for ' + name, short: `My Mix ${i + 1}`, kind: 'daily',
        color: TILE_COLORS[(hashStr(anchor) + i * 5) % TILE_COLORS.length],
        desc: isGenre ? `${anchor} you love, plus a few you haven't heard yet.` : `Built around ${anchor}.`,
      }));
    });

    /* Discover: songs you've never played that fit your taste */
    const unheard = state.songs.filter((s) => !plays[s.id]);
    if (unheard.length >= 4) {
      const rand = this.rngFor('discover');
      const ids = this.pick(unheard.map((s) => [s, this.affinity(s, tasteP)]), Math.min(25, unheard.length), rand, { perArtist: 2, jitter: 2 });
      list.push(this.build('discover', 'Discover Mix', ids, { kicker: 'Fresh for you', short: 'Discover', kind: 'daily', color: '#7358ff', desc: "Songs in your vault you haven't played yet, chosen to match your taste." }));
    }
    /* On Repeat: your most-played */
    const top = state.songs.filter((s) => (plays[s.id] || 0) >= 2).sort((a, b) => plays[b.id] - plays[a.id]).slice(0, 30);
    if (top.length >= 4) list.push(this.build('onrepeat', 'On Repeat', top.map((s) => s.id), { kicker: 'Your favourites', short: 'On Repeat', kind: 'daily', color: '#e8115b', desc: 'The songs you keep coming back to.' }));
    /* Forgotten favourites: loved once, not played lately */
    const recentSet = new Set((state.recents || []).slice(0, 40));
    const forgotten = state.songs.filter((s) => (plays[s.id] || 0) >= 2 && !recentSet.has(s.id)).sort((a, b) => plays[b.id] - plays[a.id]);
    if (forgotten.length >= 4) list.push(this.build('rewind', 'Forgotten Favourites', forgotten.slice(0, 30).map((s) => s.id), { kicker: 'Rewind', short: 'Rewind', kind: 'daily', color: '#bc5900', desc: "Old favourites you haven't played in a while." }));
    /* New arrivals */
    const month = Date.now() - 30 * 864e5;
    let fresh = state.songs.filter((s) => (s.addedAt || 0) > month).sort((a, b) => b.addedAt - a.addedAt);
    if (fresh.length >= 4) list.push(this.build('fresh', 'New Arrivals', fresh.slice(0, 40).map((s) => s.id), { kicker: 'Just added', short: 'New Arrivals', kind: 'daily', color: '#148a08', desc: 'Everything added to the vault in the last 30 days.' }));
    /* Supermix: a long blend of everything you like */
    if (state.songs.length >= 8) {
      const rand = this.rngFor('super');
      const ids = this.pick(state.songs.map((s) => [s, this.affinity(s, tasteP) + (plays[s.id] ? 0.5 : 0)]), Math.min(60, state.songs.length), rand, { perArtist: 4, jitter: 2.5 });
      list.push(this.build('super', 'Supermix', ids, { kicker: 'All your music', short: 'Supermix', kind: 'daily', color: '#0d73ec', desc: 'A long, shuffled blend of everything you like.' }));
    }
    this._cache = { key, list };
    return list;
  },

  get(id) {
    id = String(id || '');
    if (id.startsWith('genre:')) return this.genreMix(id.slice(6));
    if (id.startsWith('decade:')) return this.decadeMix(id.slice(7));
    if (id.startsWith('artist:')) return this.artistMix(id.slice(7));
    return this.daily().find((m) => m.id === id) || null;
  },
  genreMixes() {
    return [...state.genres.values()].filter((g) => g.songs.length >= 3)
      .sort((a, b) => b.songs.length - a.songs.length).slice(0, 12)
      .map((g) => this.genreMix(g.name)).filter(Boolean);
  },
  decadeMixes() {
    const decs = [...new Set(state.songs.map(decadeOf).filter(Boolean))].sort((a, b) => b - a);
    return decs.map((d) => this.decadeMix(d)).filter(Boolean);
  },
};
