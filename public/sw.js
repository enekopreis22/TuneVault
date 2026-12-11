/* TuneVault service worker */
const SHELL = 'tv-shell-v5';
const AUDIO = 'tv-audio-v1';
const COVERS = 'tv-covers-v2';
const SHELL_FILES = [
  '/', '/index.html', '/styles.css',
  '/js/core.js', '/js/mixes.js', '/js/views.js', '/js/player.js', '/js/auth.js', '/js/admin.js', '/js/main.js',
  '/manifest.json', '/icon.svg', '/icon-192.png', '/icon-512.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(SHELL).then((c) => c.addAll(SHELL_FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => ![SHELL, AUDIO, COVERS].includes(k)).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  // downloaded songs: served from the device (Range requests answered from the full file)
  if (url.pathname.startsWith('/api/stream/')) {
    e.respondWith(caches.open(AUDIO).then(async (c) => {
      const hit = await c.match(url.pathname);
      if (!hit) return fetch(req);
      const range = req.headers.get('range');
      if (!range) return hit;
      const buf = await hit.arrayBuffer();
      const m = /bytes=(\d*)-(\d*)/.exec(range) || [];
      const start = m[1] ? +m[1] : 0;
      const end = m[2] ? Math.min(+m[2], buf.byteLength - 1) : buf.byteLength - 1;
      return new Response(buf.slice(start, end + 1), { status: 206, headers: {
        'Content-Type': hit.headers.get('Content-Type') || 'audio/mpeg', 'Content-Range': `bytes ${start}-${end}/${buf.byteLength}`,
        'Content-Length': String(end - start + 1), 'Accept-Ranges': 'bytes' } });
    }));
    return;
  }
  // covers: the URL includes the cover's hash, so cache-first is always correct
  if (url.pathname.startsWith('/api/cover/')) {
    e.respondWith(caches.open(COVERS).then((c) => c.match(req.url).then((r) =>
      r || fetch(req).then((resp) => { if (resp.ok) c.put(req.url, resp.clone()); return resp; }))));
    return;
  }
  if (url.pathname.startsWith('/api/')) return;   // everything else in the API: network only

  // app shell: network first, cache as fallback so the app opens offline
  e.respondWith(fetch(req).then((resp) => {
    if (resp.ok) { const copy = resp.clone(); caches.open(SHELL).then((c) => c.put(req, copy)); }
    return resp;
  }).catch(() => caches.match(req).then((r) => r || caches.match('/index.html'))));
});
