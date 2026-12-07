const V = 'hikayat-v32';
const SHELL = ['./', './index.html', './book.html', './app.css', './app.js', './book.js', './manifest.webmanifest',
  './data/books.json', './sources.html', './about.html', './img/designer.webp', './fonts/cairo-400.woff2', './fonts/amiri-700.woff2',
  './icons/icon-192.png', './icons/icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V && k !== 'audio-v1').map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  // audio: cache-first (downloaded episodes stay offline)
  if (url.pathname.includes('/audio/')) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req)));
    return;
  }
  // data: network-first, fall back to cache
  if (url.pathname.endsWith('/data/books.json')) {
    e.respondWith(fetch(req).then(r => { const cp = r.clone(); caches.open(V).then(c => c.put(req, cp)); return r; })
      .catch(() => caches.match(req)));
    return;
  }
  // css/js: network-first so updates land immediately
  if (url.pathname.endsWith('.css') || url.pathname.endsWith('.js')) {
    e.respondWith(fetch(req).then(r => { const cp = r.clone(); caches.open(V).then(c => c.put(req, cp)); return r; })
      .catch(() => caches.match(req)));
    return;
  }
  // navigations: network-first عشان أي تحديث في الصفحات يظهر فورًا، والكاش للطوارئ بس
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(r => {
      const cp = r.clone(); caches.open(V).then(c => c.put(req, cp)); return r;
    }).catch(() => caches.match(req).then(hit => hit || caches.match('./index.html'))));
    return;
  }
  // everything else: cache-first, refresh in background
  e.respondWith(caches.match(req).then(hit => {
    const net = fetch(req).then(r => { if (r.ok) { const cp = r.clone(); caches.open(V).then(c => c.put(req, cp)); } return r; }).catch(() => hit);
    return hit || net;
  }));
});
