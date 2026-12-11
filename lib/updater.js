/* Manual updates from GitHub releases.
 * An admin presses "Update" → the latest release's source is downloaded, the current
 * app files are backed up, the new files are copied in (data/, .env, node_modules
 * untouched), dependencies are installed, and the process exits so systemd/pm2
 * restarts it on the new version.
 */
import fs from 'fs';
import path from 'path';
import { spawn } from 'child_process';

export function parseVersion(v) {
  const m = String(v || '').trim().replace(/^v/i, '').match(/^(\d+)(?:\.(\d+))?(?:\.(\d+))?/);
  return m ? [+m[1], +(m[2] || 0), +(m[3] || 0)] : null;
}
export function isNewer(latest, current) {
  const a = parseVersion(latest), b = parseVersion(current);
  if (!a || !b) return false;
  for (let i = 0; i < 3; i++) { if (a[i] !== b[i]) return a[i] > b[i]; }
  return false;
}

const isSupervised = () => !!(process.env.INVOCATION_ID || process.env.pm_id !== undefined || process.env.TUNEVAULT_SUPERVISED);

function run(cmd, args, opts) {
  return new Promise((resolve, reject) => {
    const p = spawn(cmd, args, { ...opts, shell: process.platform === 'win32' });
    let out = '';
    p.stdout?.on('data', (d) => { out += d; });
    p.stderr?.on('data', (d) => { out += d; });
    const timer = setTimeout(() => { p.kill(); reject(new Error(`${cmd} timed out`)); }, opts.timeout || 300000);
    p.on('error', (e) => { clearTimeout(timer); reject(e); });
    p.on('close', (code) => {
      clearTimeout(timer);
      code === 0 ? resolve(out) : reject(new Error(`${cmd} ${args.join(' ')} failed (exit ${code}): ${out.slice(-600)}`));
    });
  });
}

export function createUpdater({ appDir, dataDir, repo, token, onLog, apiBase = 'https://api.github.com' }) {
  const status = { state: 'idle', message: '', log: [], target: null, startedAt: null };
  let cache = null;

  const headers = () => ({
    'User-Agent': 'TuneVault-Updater',
    Accept: 'application/vnd.github+json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  });
  const log = (m) => { status.log.push(`${new Date().toISOString().slice(11, 19)}  ${m}`); status.message = m; };

  function currentVersion() {
    try { return JSON.parse(fs.readFileSync(path.join(appDir, 'package.json'), 'utf8')).version; } catch { return '0.0.0'; }
  }

  async function check(force = false) {
    if (!repo) throw new Error('No GitHub repository configured (set GITHUB_REPO in .env)');
    if (!force && cache && Date.now() - cache.at < 5 * 60 * 1000) return { ...cache.data, current: currentVersion() };
    const r = await fetch(`${apiBase}/repos/${repo}/releases/latest`, { headers: headers(), signal: AbortSignal.timeout(15000) });
    if (r.status === 404) {
      const data = { repo, latest: null, notes: '', url: `https://github.com/${repo}/releases`, publishedAt: null, tarball: null };
      cache = { at: Date.now(), data };
      return { ...data, current: currentVersion(), updateAvailable: false, noReleases: true };
    }
    if (!r.ok) throw new Error(`GitHub answered ${r.status}${r.status === 403 ? ' (rate limit — try again later)' : ''}`);
    const j = await r.json();
    const data = {
      repo, latest: j.tag_name, name: j.name || j.tag_name, notes: (j.body || '').slice(0, 6000),
      url: j.html_url, publishedAt: j.published_at, tarball: j.tarball_url,
    };
    cache = { at: Date.now(), data };
    return { ...data, current: currentVersion() };
  }

  async function apply() {
    if (['downloading', 'installing', 'restarting'].includes(status.state)) throw new Error('An update is already running');
    const info = await check(true);
    if (!info.tarball) throw new Error('This repository has no releases yet');
    if (!isNewer(info.latest, info.current)) throw new Error(`Already on the latest version (${info.current})`);

    Object.assign(status, { state: 'downloading', log: [], target: info.latest, startedAt: Date.now() });
    const work = path.join(dataDir, 'updates', `${info.latest}-${Date.now()}`);
    const stage = path.join(work, 'src');
    fs.mkdirSync(stage, { recursive: true });

    (async () => {
      try {
        log(`Downloading ${info.latest} from ${repo}…`);
        const r = await fetch(info.tarball, { headers: headers(), redirect: 'follow', signal: AbortSignal.timeout(180000) });
        if (!r.ok) throw new Error(`Download failed (${r.status})`);
        const archive = path.join(work, 'release.tar.gz');
        fs.writeFileSync(archive, Buffer.from(await r.arrayBuffer()));
        log(`Downloaded ${(fs.statSync(archive).size / 1024).toFixed(0)} KB`);

        await run('tar', ['-xzf', archive, '-C', stage], { timeout: 120000 });
        const top = fs.readdirSync(stage).filter((n) => fs.statSync(path.join(stage, n)).isDirectory());
        const src = top.length === 1 ? path.join(stage, top[0]) : stage;
        for (const must of ['package.json', 'server.js', 'public']) {
          if (!fs.existsSync(path.join(src, must))) throw new Error(`Release is missing ${must} — not a TuneVault release`);
        }
        const newVer = JSON.parse(fs.readFileSync(path.join(src, 'package.json'), 'utf8')).version;
        log(`Release contains TuneVault ${newVer}`);

        const skip = new Set(['.git', 'node_modules', '.env', 'data']);
        const relData = path.relative(appDir, dataDir);
        if (relData && !relData.startsWith('..') && !path.isAbsolute(relData)) skip.add(relData.split(path.sep)[0]);

        const backup = path.join(dataDir, 'backups', `app-v${info.current}-${new Date().toISOString().replace(/[:.]/g, '-')}`);
        fs.mkdirSync(backup, { recursive: true });
        for (const name of fs.readdirSync(appDir)) {
          if (skip.has(name)) continue;
          fs.cpSync(path.join(appDir, name), path.join(backup, name), { recursive: true });
        }
        log(`Backed up current version to ${backup}`);

        status.state = 'installing';
        for (const name of fs.readdirSync(src)) {
          if (skip.has(name)) continue;
          fs.cpSync(path.join(src, name), path.join(appDir, name), { recursive: true, force: true });
        }
        log('New files copied. Installing dependencies…');
        await run('npm', ['install', '--omit=dev', '--no-audit', '--no-fund'], { cwd: appDir, timeout: 600000 });
        log('Dependencies installed.');
        fs.rmSync(work, { recursive: true, force: true });
        onLog?.({ at: Date.now(), from: info.current, to: newVer, backup });

        if (isSupervised()) {
          status.state = 'restarting';
          log('Restarting TuneVault…');
          setTimeout(() => process.exit(0), 1500);
        } else {
          status.state = 'done';
          log('Update installed. Restart TuneVault to finish (it is not running under systemd or pm2).');
        }
      } catch (e) {
        status.state = 'error';
        log(`Update failed: ${e.message}`);
        try { fs.rmSync(work, { recursive: true, force: true }); } catch {}
      }
    })();
    return { started: true, target: info.latest };
  }

  return { check, apply, status, currentVersion, isSupervised };
}
