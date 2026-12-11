/* JSON database with atomic writes and versioned migrations.
 *
 * v0 – single user, flat play counts
 * v1 – shared household password + profiles
 * v2 – real accounts (this version). Old profiles become "legacy profiles" that
 *      an admin can hand to an account, keeping that profile's playlists and history.
 */
import fs from 'fs';
import path from 'path';
import { randomId } from './security.js';

export const DB_VERSION = 2;

export const DEFAULT_SETTINGS = {
  siteName: 'TuneVault',
  allowSignup: false,       // public sign-up; off = invite only
  uploadRole: 'everyone',   // 'everyone' | 'admins'
};

export function createStore(file) {
  const db = {
    version: DB_VERSION,
    songs: [], users: [], legacyProfiles: [], playlists: [],
    plays: {}, recents: {}, sessions: {}, tokens: [],
    settings: { ...DEFAULT_SETTINGS },
    updateLog: [],
  };
  let raw = null;
  if (fs.existsSync(file)) {
    try { raw = JSON.parse(fs.readFileSync(file, 'utf8')); }
    catch (e) {
      // never silently start empty on top of a corrupt library
      const bad = file + '.corrupt-' + Date.now();
      fs.copyFileSync(file, bad);
      throw new Error(`library.json could not be read (${e.message}). A copy was saved as ${path.basename(bad)}.`);
    }
  }
  if (raw) {
    Object.assign(db, raw);
    db.version = raw.version || 0;   // the file's own version decides what to migrate
  }

  let timer = null;
  function save(now = false) {
    if (timer) clearTimeout(timer);
    const write = () => {
      timer = null;
      const tmp = file + '.tmp';
      fs.writeFileSync(tmp, JSON.stringify(db, null, 1));
      fs.renameSync(tmp, file);
    };
    if (now) write(); else timer = setTimeout(write, 300);
  }

  const migrated = migrate(db, file);
  if (migrated) save(true);
  return { db, save };
}

function isObj(v) { return v && typeof v === 'object' && !Array.isArray(v); }

function migrate(db, file) {
  const from = db.version || (Array.isArray(db.profiles) ? 1 : 0);
  if (from >= DB_VERSION) { normalize(db); return false; }

  // keep a copy of the pre-migration library, just in case
  if (fs.existsSync(file)) {
    try { fs.copyFileSync(file, file.replace(/\.json$/, '') + `.v${from}-backup.json`); } catch {}
  }

  if (!isObj(db.plays)) db.plays = {};
  if (!isObj(db.recents)) db.recents = {};
  if (!Array.isArray(db.playlists)) db.playlists = [];

  /* v0 -> profile model */
  if (from === 0) {
    const flat = Object.values(db.plays).length > 0 && Object.values(db.plays).every((v) => typeof v === 'number');
    if (db.songs?.length || db.playlists.length || flat) {
      const me = { id: randomId(), name: 'Me', color: '#ff2d55', emoji: '🎧' };
      db.profiles = [me];
      for (const p of db.playlists) p.profileId = me.id;
      db.plays = flat ? { [me.id]: db.plays } : {};
    } else {
      db.profiles = [];
    }
  }

  /* profile model -> accounts */
  db.legacyProfiles = (db.profiles || []).map((p) => ({ id: p.id, name: p.name, color: p.color, emoji: p.emoji || '' }));
  delete db.profiles;
  for (const p of db.playlists) {
    if (!p.ownerId) p.ownerId = p.profileId;
    delete p.profileId;
  }
  db.sessions = {};          // old household sessions are meaningless now
  db.users = db.users || [];
  db.tokens = [];
  db.version = DB_VERSION;
  normalize(db);
  return true;
}

function normalize(db) {
  db.settings = { ...DEFAULT_SETTINGS, ...(db.settings || {}) };
  if (!Array.isArray(db.songs)) db.songs = [];
  if (!Array.isArray(db.users)) db.users = [];
  if (!Array.isArray(db.legacyProfiles)) db.legacyProfiles = [];
  if (!Array.isArray(db.tokens)) db.tokens = [];
  if (!Array.isArray(db.updateLog)) db.updateLog = [];
  if (!isObj(db.sessions)) db.sessions = {};
  if (!isObj(db.plays)) db.plays = {};
  if (!isObj(db.recents)) db.recents = {};
  for (const s of db.songs) {
    if (!Array.isArray(s.credits)) s.credits = [];
  }
}
