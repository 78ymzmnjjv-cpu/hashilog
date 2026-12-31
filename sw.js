// This origin (github.io) is shared with other apps: only ever touch caches named hashilog-*.
// Offline shell. Everything the app needs is same-origin (map library included); only map tiles come from the network.
const CACHE = 'hashilog-v5';
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'icon.svg', 'icon-180.png', 'icon-192.png', 'icon-512.png',
              'vendor/leaflet.js', 'vendor/leaflet.css'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('hashilog-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);          // look only in this app's own cache
    const cached = await cache.match(req, { ignoreSearch: true });
    const net = fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    });
    if (!cached) return net.catch(() => cache.match('index.html'));
    // Fresh copy when the network answers quickly; the cached one when the signal is weak or gone.
    return Promise.race([net, new Promise(r => setTimeout(() => r(cached), 2500))]).catch(() => cached);
  })());
});
