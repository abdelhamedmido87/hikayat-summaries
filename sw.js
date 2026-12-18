const V = 'hikayat-v214';
const SHELL = ['./', './index.html', './book.html', './app.css', './app.css?v=35', './app.js', './app.js?v=34', './book.js', './book.js?v=48', './book.js?v=49', './book.js?v=50', './hikayat-analytics.js?v=1', './manifest.webmanifest',
  './data/books.json', './sources.html', './about.html', './img/designer.webp', './fonts/cairo-400.woff2', './fonts/amiri-700.woff2',
  './icons/icon-192.png', './icons/icon-512.png'];

// serve a byte range out of a cached full response (audio elements always ask with Range,
// and iOS/Safari refuses to play unless it gets a real 206 back)
async function rangeHit(req, hit) {
  const buf = await hit.arrayBuffer();
  const size = buf.byteLength;
  const m = /bytes=(\d*)-(\d*)/.exec(req.headers.get('range') || '');
  let start = 0, end = size - 1;
  if (m) {
    if (m[1] === '') { const n = parseInt(m[2] || '0', 10); start = Math.max(0, size - n); }
    else { start = parseInt(m[1], 10); end = m[2] ? Math.min(parseInt(m[2], 10), size - 1) : size - 1; }
  }
  if (!isFinite(start) || !isFinite(end) || start > end || start >= size) {
    return new Response(null, { status: 416, statusText: 'Range Not Satisfiable', headers: { 'Content-Range': 'bytes */' + size } });
  }
  const body = buf.slice(start, end + 1);
  return new Response(body, { status: 206, statusText: 'Partial Content', headers: {
    'Content-Type': hit.headers.get('Content-Type') || 'audio/mpeg',
    'Content-Length': String(body.byteLength),
    'Content-Range': 'bytes ' + start + '-' + end + '/' + size,
    'Accept-Ranges': 'bytes',
    'Cache-Control': 'no-store',
    'X-SW-Range': 'cache'
  }});
}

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
  // audio: if the file is in the offline cache, answer BOTH plain and Range requests from it
  // (a range request gets a real 206 sliced out of the cached bytes). Only when it is not cached
  // do we step aside and let the browser talk to the network.
  if (url.pathname.includes('/audio/')) {
    e.respondWith((async () => {
      const hit = await caches.match(req, { ignoreVary: true }).catch(() => null);
      if (hit) return req.headers.get('range') ? await rangeHit(req, hit) : hit;
      try { return await fetch(req); } catch (err) { return Response.error(); }
    })());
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
