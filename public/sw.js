/* TuneVault service worker */
const SHELL = 'tv-shell-v3';
const AUDIO = 'tv-audio-v1';
const COVERS = 'tv-covers-v1';
const SHELL_FILES = [
  '/', '/index.html', '/styles.css', '/app.js',
  '/manifest.json', '/icon.svg', '/icon-192.png', '/icon-512.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(SHELL).then((c) => c.addAll(SHELL_FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => ![SHELL, AUDIO, COVERS].includes(k)).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  // downloaded audio — cache first (range handled by cached full response)
  if (url.pathname.startsWith('/api/stream/')) {
    e.respondWith(caches.open(AUDIO).then((c) => c.match(url.pathname).then((r) => r || fetch(req))));
    return;
  }
  // covers — cache first, fill in background
  if (url.pathname.startsWith('/api/cover/')) {
    e.respondWith(caches.open(COVERS).then((c) => c.match(url.pathname).then((r) =>
      r || fetch(req).then((resp) => { if (resp.ok) c.put(url.pathname, resp.clone()); return resp; }).catch(() => r))));
    return;
  }
  // other API — network only (auth/session)
  if (url.pathname.startsWith('/api/')) return;

  // app shell — network first, fall back to cache (so offline launch works)
  e.respondWith(
    fetch(req).then((resp) => {
      if (resp.ok) { const clone = resp.clone(); caches.open(SHELL).then((c) => c.put(req, clone)); }
      return resp;
    }).catch(() => caches.match(req).then((r) => r || caches.match('/index.html')))
  );
});
