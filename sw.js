const V = 'hikayat-v213';
const SHELL = ['./', './index.html', './book.html', './app.css', './app.css?v=35', './app.js', './app.js?v=34', './book.js', './book.js?v=47', './hikayat-analytics.js?v=1', './manifest.webmanifest',
  './data/books.json', './sources.html', './about.html', './img/designer.webp', './fonts/cairo-400.woff2', './fonts/amiri-700.woff2',
  './icons/icon-192.png', './icons/icon-512.png'];

// network with a hard timeout: never let a slow/hung request block the page
function netFirst(req, ms, name) {
  return new Promise(resolve => {
    let done = false;
    const finish = r => { if (done) return; done = true; clearTimeout(t); resolve(r); };
    const t = setTimeout(() => finish(null), ms);
    fetch(req).then(r => {
      if (r && r.ok) { const cp = r.clone(); caches.open(name || V).then(c => c.put(req, cp)).catch(() => {}); }
      finish(r);
    }).catch(() => finish(null));
  });
}
const cached = req => caches.match(req).catch(() => null);

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).catch(() => {}).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V && k !== 'audio-v1' && k !== 'pages-v1' && k !== 'data-v1').map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  // audio: Range requests (streaming/seeking) go straight to the browser — never buffered here.
  // Only a plain full request can be served from (or put into) the offline audio cache.
  if (url.pathname.includes('/audio/')) {
    if (req.headers.get('range')) return;
    e.respondWith(cached(req).then(hit => hit || fetch(req)).then(r => r || Response.error()).catch(() => Response.error()));
    return;
  }
  // data: network-first with timeout, fall back to cache
  if (url.pathname.includes('/data/')) {
    e.respondWith(netFirst(req, 5000, 'data-v1').then(r => r || cached(req)).then(r => r || Response.error()));
    return;
  }
  // css/js: network-first so updates land immediately, but never hang
  if (url.pathname.endsWith('.css') || url.pathname.endsWith('.js')) {
    e.respondWith(netFirst(req, 5000).then(r => r || cached(req)).then(r => r || Response.error()));
    return;
  }
  // navigations: network-first عشان أي تحديث في الصفحات يظهر فورًا، والكاش للطوارئ بس
  if (req.mode === 'navigate') {
    e.respondWith(netFirst(req, 8000, 'pages-v1')
      .then(r => r || cached(req).then(hit => hit || caches.match(new URL(req.url).pathname) || caches.match('./index.html')))
      .then(r => r || Response.error()));
    return;
  }
  // everything else: cache-first, refresh in background
  e.respondWith(cached(req).then(hit => {
    netFirst(req, 8000);
    return hit || netFirst(req, 8000).then(r => r || Response.error());
  }));
});
