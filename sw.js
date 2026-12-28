/* Riff City offline worker, build 1.10.2+c85dda12. Written by tools/build.mjs. */
const CACHE = 'riffcity-1.10.2+c85dda12';
const CORE = ['./', './index.html', './manifest.webmanifest'].concat(["./icon.svg","./icon-192.png","./icon-512.png","./icon-maskable-512.png","./apple-touch-icon.png"]);
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('riffcity-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Only the game's own page is kept as the page; an icon or the manifest opened on its own never takes its place.
  const home = new URL('./', self.location.href);
  if (url.origin === home.origin && (url.pathname === home.pathname || url.pathname === home.pathname + 'index.html')) {
    const kept = () => caches.match('./index.html', { ignoreSearch: true }).then((r) => r || caches.match('./'));
    e.respondWith(fetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put('./index.html', copy)); }
      return res.status >= 500 ? kept().then((r) => r || res) : res;   // the website itself has an error
    }, kept));
    return;
  }
  if (url.origin === location.origin) {
    e.respondWith(caches.match(req, { ignoreSearch: true }).then((r) => r || fetch(req)));
    return;
  }
  if (/^fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) {
    e.respondWith(caches.open(CACHE).then((c) => c.match(req).then((hit) => {
      const net = fetch(req).then((res) => { if (res.ok || res.type === 'opaque') c.put(req, res.clone()); return res; }).catch(() => hit);
      return hit || net;
    })));
  }
});
