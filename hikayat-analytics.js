/* PWA usage events. Production delivery stays off until owner approval. */
(() => {
  'use strict';
  const measurementId = 'G-BM64NJCX6S';
  const enabled = true;
  const idleMs = 30 * 60 * 1000;
  const stampKey = 'hikayat:app_activity';
  const allowed = new Set(['app_open', 'book_open', 'audio_start']);
  const sentHere = new Set();
  const send = (name, book) => {
    if (!enabled || !allowed.has(name) || typeof window.gtag !== 'function') return;
    if (name !== 'app_open' && !/^[a-z0-9-]{1,80}$/.test(book || '')) return;
    const key = `${name}:${book || ''}`;
    if (sentHere.has(key)) return;
    sentHere.add(key);
    const fields = { send_to: measurementId };
    if (name !== 'app_open') fields.book_id = book;
    window.gtag('event', name, fields);
  };
  window.hikayatMeasure = send;
  if (!enabled) return;
  // Visits through a direct book link count too. Normal page-to-page navigation
  // within the same tab and 30-minute visit does not create another app_open.
  const checkAppOpen = () => {
    if (document.visibilityState !== 'visible') return;
    const now = Date.now();
    let last = 0;
    try {
      last = Number(sessionStorage.getItem(stampKey)) || 0;
      sessionStorage.setItem(stampKey, String(now));
    } catch (_) { /* Storage can be unavailable; one event per document. */ }
    if (!last || now - last >= idleMs || last > now) {
      sentHere.delete('app_open:');
      send('app_open');
    }
  };
  checkAppOpen();
  window.addEventListener('pageshow', checkAppOpen);
  document.addEventListener('visibilitychange', checkAppOpen);
})();
