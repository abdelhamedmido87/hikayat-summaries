/* book page + player */
const $ = (s, r = document) => r.querySelector(s);
const ar = n => String(n).replace(/[0-9]/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const fmt = s => { if (!isFinite(s) || s < 0) s = 0; s = Math.round(s); const m = Math.floor(s / 60), x = s % 60; return `${m}:${String(x).padStart(2, '0')}`; };

/* theme */
(function themeInit() {
  const saved = localStorage.getItem('theme');
  const sys = matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  const t = saved || sys;
  document.documentElement.dataset.theme = t;
  const b = $('#themeBtn'); b.textContent = t === 'dark' ? '🌙' : '☀️';
})();
function wireShare(){
  const b = document.getElementById('shareBtn');
  if (!b) return;
  b.addEventListener('click', async () => {
    const url = location.href;
    const data = { title: document.title, text: 'ملخص صوتي من حكايات المنارة', url };
    try {
      if (navigator.share) { await navigator.share(data); return; }
      await navigator.clipboard.writeText(url);
      const l = document.getElementById('shareLabel'); const t = l.textContent;
      l.textContent = 'اتنسخ اللينك ✓'; setTimeout(() => l.textContent = t, 1800);
    } catch (e) {}
  });
}
wireShare();
$('#themeBtn').addEventListener('click', () => {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = next; localStorage.setItem('theme', next);
  $('#themeBtn').textContent = next === 'dark' ? '🌙' : '☀️';
});

/* reading progress */
window.addEventListener('scroll', () => {
  const h = document.documentElement;
  const p = h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight);
  $('#readbar').style.width = (p * 100) + '%';
}, { passive: true });

const AUDIO_CACHE = 'audio-v1';
let book = null, audio = null, sleepTimer = null;

async function load() {
  const id = window.BOOK_ID || new URLSearchParams(location.search).get('id');
  const r = await fetch('data/books.json', { cache: 'no-cache' });
  const data = await r.json();
  book = data.books.find(b => b.id === id);
  if (!book) { $('#main').innerHTML = '<p class="empty" style="padding:60px 0">الرواية مش موجودة. <a href="index.html">رجوع للمكتبة</a></p>'; return; }
  document.title = `${book.title} — حكايات المنارة`;
  $('#crumb').textContent = book.title;
  $('#cover').src = book.cover; $('#cover').alt = `غلاف ${book.title}`;
  $('#title').textContent = book.title;
  $('#by').textContent = `${book.author} — ${book.authorYears}`;
  const tags = [`<span class="tag">${book.category}</span>`];
  if (book.audio && book.audioSecs) tags.push(`<span class="tag">${ar(fmt(book.audioSecs))} استماع</span>`);
  tags.push(`<span class="tag">${ar(book.readMinutes)} دقايق قراية</span>`, `<span class="tag">ملك عام</span>`);
  $('#tags').innerHTML = tags.join('');
  $('#lede').textContent = book.lede;
  $('#textHint').textContent = book.textNote || '';
  $('#summary').innerHTML = (book.paragraphs || []).map(p => p.startsWith('## ') ? `<h3>${p.slice(3)}</h3>` : `<p>${p}</p>`).join('');
  $('#credits').innerHTML = `<b>المصادر والحقوق:</b> ${book.credits || ''} — <a href="sources.html">كل المصادر</a> · <a href="about.html">عن المصمم</a>`;
  setupAudio();
}

async function cacheHas(url) {
  if (!('caches' in window)) return false;
  const c = await caches.open(AUDIO_CACHE);
  return !!(await c.match(url));
}

async function setupAudio() {
  const btn = $('#playBtn'), dl = $('#dlBtn'), pending = $('#audioPending');
  if (!book.audio) {
    btn.disabled = true; $('#playLabel').textContent = 'الصوت بيتسجل';
    pending.hidden = false;
    return;
  }
  audio = $('#audio');
  audio.src = book.audio;
  $('#player').hidden = false;
  $('#pname').textContent = book.title;
  $('#psub').textContent = book.audioSecs ? `ملخص صوتي · ${ar(fmt(book.audioSecs))} — حكايات المنارة` : 'ملخص صوتي — حكايات المنارة';
  if (book.audioSecs) $('#tdur').textContent = fmt(book.audioSecs);
  dl.disabled = false;

  const markKey = 'dl:' + book.id;
  const saved = await cacheHas(book.audio);
  if (saved) { localStorage.setItem(markKey, '1'); $('#dlLabel').textContent = 'الرواية متاحة أوفلاين ✓'; dl.classList.add('on'); }

  dl.addEventListener('click', async () => {
    if (await cacheHas(book.audio)) { $('#dlLabel').textContent = 'الرواية متاحة أوفلاين ✓'; dl.classList.add('on'); return; }
    $('#dlLabel').textContent = 'بيتحمّل…';
    try {
      const res = await fetch(book.audio);
      if (!res.ok) throw new Error('fail');
      const c = await caches.open(AUDIO_CACHE);
      await c.put(book.audio, res.clone());
      const pages = await caches.open('pages-v1');
      for (const u of [location.pathname, book.cover]) {
        try { const r = await fetch(u); if (r.ok) await pages.put(u, r.clone()); } catch (e) {}
      }
      localStorage.setItem(markKey, '1');
      $('#dlLabel').textContent = 'الرواية متاحة أوفلاين ✓'; dl.classList.add('on');
    } catch (e) { $('#dlLabel').textContent = 'التحميل فشل — جرّب تاني'; }
  });

  btn.addEventListener('click', () => { audio.play().catch(() => {}); $('#player').scrollIntoView({ behavior: 'smooth', block: 'center' }); });
  $('#pbtn').addEventListener('click', togglePlay);

  const fill = $('#fill'), knob = $('#knob'), buf = $('#buf'), seek = $('#seek');
  const paint = () => {
    const d = audio.duration || 0;
    const pct = d ? (audio.currentTime / d) * 100 : 0;
    fill.style.width = pct + '%'; knob.style.left = pct + '%';
    seek.setAttribute('aria-valuenow', Math.round(pct));
    $('#tcur').textContent = fmt(audio.currentTime); $('#tdur').textContent = d ? fmt(d) : '—';
    if (audio.buffered.length) {
      const end = audio.buffered.end(audio.buffered.length - 1);
      buf.style.width = (d ? (end / d) * 100 : 0) + '%';
    }
  };
  ['timeupdate', 'progress', 'loadedmetadata', 'durationchange', 'ended'].forEach(ev => audio.addEventListener(ev, paint));
  audio.addEventListener('ended', () => { $('#picon').innerHTML = '<path d="M8 5v14l11-7z"/>'; $('#pbtn').setAttribute('aria-label', 'تشغيل'); });

  const seekTo = clientX => {
    const r = seek.getBoundingClientRect();
    // RTL: right edge is 0
    const ratio = Math.min(1, Math.max(0, (r.right - clientX) / r.width));
    if (audio.duration) audio.currentTime = ratio * audio.duration;
  };
  seek.addEventListener('click', e => seekTo(e.clientX));
  seek.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') { audio.currentTime = Math.min(audio.duration || 0, audio.currentTime + 5); e.preventDefault(); }
    if (e.key === 'ArrowRight') { audio.currentTime = Math.max(0, audio.currentTime - 5); e.preventDefault(); }
  });
  $('#back15').addEventListener('click', () => audio.currentTime = Math.max(0, audio.currentTime - 15));
  $('#fwd15').addEventListener('click', () => audio.currentTime = Math.min(audio.duration || 0, audio.currentTime + 15));

  const speeds = [1, 1.25, 1.5, 1.75, 2, 0.9];
  let si = 0;
  $('#speed').addEventListener('click', () => {
    si = (si + 1) % speeds.length; audio.playbackRate = speeds[si];
    $('#speed').textContent = 'سرعة ' + speeds[si] + '×';
  });

  $('#sleep').addEventListener('click', () => {
    const b = $('#sleep');
    if (sleepTimer) { clearTimeout(sleepTimer); sleepTimer = null; b.classList.remove('on'); b.textContent = 'مؤقت نوم'; return; }
    sleepTimer = setTimeout(() => { audio.pause(); sleepTimer = null; b.classList.remove('on'); b.textContent = 'مؤقت نوم'; }, 20 * 60 * 1000);
    b.classList.add('on'); b.textContent = 'نوم بعد ٢٠ د';
  });

  /* media session — keeps metadata + controls on the lock screen */
  if ('mediaSession' in navigator) {
    navigator.mediaSession.metadata = new MediaMetadata({
      title: book.title,
      artist: 'حكايات المنارة',
      album: 'ملخصات الروايات',
      artwork: [{ src: new URL(book.cover, location.href).href, sizes: '400x533', type: 'image/svg+xml' }]
    });
    navigator.mediaSession.setActionHandler('play', () => audio.play());
    navigator.mediaSession.setActionHandler('pause', () => audio.pause());
    navigator.mediaSession.setActionHandler('seekbackward', () => audio.currentTime = Math.max(0, audio.currentTime - 15));
    navigator.mediaSession.setActionHandler('seekforward', () => audio.currentTime = Math.min(audio.duration || 0, audio.currentTime + 15));
    navigator.mediaSession.setActionHandler('seekto', d => { if (d.seekTime != null) audio.currentTime = d.seekTime; });
  }
}

function togglePlay() {
  if (!audio) return;
  if (audio.paused) { audio.play().catch(() => {}); $('#picon').innerHTML = '<path d="M6 5h4v14H6zM14 5h4v14h-4z"/>'; $('#pbtn').setAttribute('aria-label', 'إيقاف مؤقت'); }
  else { audio.pause(); $('#picon').innerHTML = '<path d="M8 5v14l11-7z"/>'; $('#pbtn').setAttribute('aria-label', 'تشغيل'); }
}
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
load();
