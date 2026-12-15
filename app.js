/* library page */
const $ = (s, r = document) => r.querySelector(s);
const ar = n => String(n).replace(/[0-9]/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const state = { books: [], q: '', cat: 'الكل', list: 'favs' };

function themeInit() {
  const saved = localStorage.getItem('theme');
  const sys = matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  const t = saved || sys;
  document.documentElement.dataset.theme = t;
  const btn = $('#themeBtn');
  if (btn) { btn.textContent = t === 'dark' ? '🌙' : '☀️'; btn.setAttribute('aria-label', t === 'dark' ? 'الوضع النهاري' : 'الوضع الليلي'); }
}
function themeToggle() {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  localStorage.setItem('theme', next);
  themeInit();
}
themeInit();

async function load() {
  const grid = $('#grid');
  try {
    const r = await fetch('data/books.json', { cache: 'no-cache' });
    const data = await r.json();
    const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' }).format(new Date());
    state.books = data.books.filter(b => !b.pub || b.pub <= today);
    renderChips(data.categories);
    renderNew();
    renderMyList();
    render();
  } catch (e) {
    grid.innerHTML = '<p class="empty">مش قادر أحمّل المكتبة. اتأكد من الاتصال وجرّب تاني.</p>';
  }
}

function renderChips(cats) {
  const box = $('#chips');
  const list = ['الكل', ...cats];
  // the chips are already in the HTML (so the page does not jump when JS lands) — only rebuild if they differ
  const same = box.children.length === list.length && [...box.children].every((el, i) => el.textContent === list[i]);
  if (!same) {
    box.innerHTML = '';
    list.forEach(c => { const b = document.createElement('button'); b.className = 'chip'; b.textContent = c; b.type = 'button'; box.appendChild(b); });
  }
  [...box.children].forEach(b => {
    b.setAttribute('aria-pressed', b.textContent === state.cat ? 'true' : 'false');
    b.onclick = () => { state.cat = b.textContent; [...box.children].forEach(x => x.setAttribute('aria-pressed', x.textContent === state.cat ? 'true' : 'false')); render(); };
  });
}

function matches(b) {
  if (state.cat !== 'الكل' && b.category !== state.cat) return false;
  const q = state.q.trim();
  if (!q) return true;
  const hay = [b.title, b.author, b.category, b.keywords || '', b.lede || ''].join(' ').toLowerCase();
  return q.toLowerCase().split(/\s+/).every(w => hay.includes(w));
}

function fmtDur(s){ if(!s) return ''; s=Math.round(s); return `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`; }
function renderNew(){
  const box = document.getElementById('newRow');
  if (!box) return;
  const withAudio = state.books.filter(b => b.audio && (b.ready || b.paragraphs?.length));
  const latest = withAudio.filter(isNew).slice(-6).reverse();
  const sec = document.getElementById('newSection');
  if (!latest.length) { if (sec) sec.hidden = true; return; }
  if (sec) sec.hidden = false;
  box.innerHTML = latest.map(b => `
    <a class="new-card" href="${encodeURIComponent(b.id)}.html">
      <img src="${b.coverThumbJpg || b.cover}" alt="" width="56" height="75" loading="lazy" decoding="async">
      <div>
        <strong>${b.title}</strong>
        <span>${b.author}</span>
        <em>صوت · ${ar(fmtDur(b.audioSecs))}</em>
      </div>
    </a>`).join('');
}

/* ---------- المفضلة + هسمعها بعدين ---------- */
const NEW_MS = 7 * 864e5;
function isNew(b){ return b.added && (Date.now() - new Date(b.added + 'T00:00:00').getTime()) < NEW_MS; }
const getSet = k => new Set(JSON.parse(localStorage.getItem(k) || '[]'));
function toggleMark(k, id){
  const s = getSet(k); s.has(id) ? s.delete(id) : s.add(id);
  localStorage.setItem(k, JSON.stringify([...s]));
  render(); renderMyList();
}
function renderMyList(){
  const sec = document.getElementById('mySection');
  if (!sec) return;
  const favs = getSet('favs'), laters = getSet('laters');
  const ids = state.list === 'laters' ? [...laters] : [...favs];
  const items = ids.map(id => state.books.find(b => b.id === id)).filter(Boolean);
  if (!favs.size && !laters.size) { sec.hidden = true; return; }
  sec.hidden = false;
  document.querySelectorAll('#mySection .chip').forEach(c => {
    const n = c.dataset.list === 'laters' ? laters.size : favs.size;
    c.setAttribute('aria-pressed', c.dataset.list === state.list ? 'true' : 'false');
    c.textContent = (c.dataset.list === 'laters' ? 'هسمعها بعدين' : 'المفضلة') + (n ? ` (${ar(n)})` : '');
  });
  const row = document.getElementById('myRow');
  if (!items.length) { row.innerHTML = '<p class="empty" style="padding:8px 0;font-size:14px">مفيش حاجة هنا لسه — دوس ♡ أو 🕗 على أي رواية.</p>'; return; }
  row.innerHTML = items.map(b => `
    <a class="new-card" href="${encodeURIComponent(b.id)}.html">
      <img src="${b.coverThumbJpg || b.cover}" alt="" width="56" height="75" loading="lazy" decoding="async">
      <div>
        <strong>${b.title}</strong>
        <span>${b.author}</span>
        <em>${b.category}${b.audioSecs ? ' · ' + ar(fmtDur(b.audioSecs)) : ''}</em>
      </div>
    </a>`).join('');
}

function cardHTML(b, i){
  const ready = !!(b.ready || b.paragraphs?.length);
  const href = ready ? `${encodeURIComponent(b.id)}.html` : '';
  const off = localStorage.getItem('dl:' + b.id) ? '<span class="badge off">محفوظ</span>' : '';
  const badge = (b.audio ? '<span class="badge live">صوت</span>' : ready ? '<span class="badge">نص</span>' : '') + (b.fulltextEdited ? '<span class="badge">نسخة محرّرة</span>' : '') + off;
  const nw = isNew(b) ? '<span class="badge new">جديد</span>' : '';
  const f = getSet('favs').has(b.id), l = getSet('laters').has(b.id);
  const eager = i < 4;
  const thumb = b.coverThumb || b.cover1024 || b.cover;
  const img = b.cover ? `<picture>
          <source srcset="${thumb}" type="image/webp">
          <img src="${b.coverThumbJpg || thumb}" alt="" width="400" height="600"
               loading="${eager ? 'eager' : 'lazy'}" ${eager ? 'fetchpriority="high"' : ''} decoding="async" onload="this.classList.add('ld')">
        </picture>` : '';
  return `<div class="card" data-id="${b.id}">
      <a class="cover" href="${href}" tabindex="-1" aria-hidden="true">
        ${img}
        ${nw}${badge}
      </a>
      <div class="body">
        <h3><a href="${href}">${b.title}</a></h3>
        <span class="author">${b.author}</span>
        <div class="meta">
          ${b.category ? `<span class="gchip">${b.category}</span>` : ''}
          ${b.series && b.part ? `<span class="gchip ser">${b.seriesTitle || 'سلسلة'} · ${ar(b.part)}</span>` : ''}
          ${b.audioSecs ? `<span class="dur">♪ ${ar(fmtDur(b.audioSecs))}</span>` : ''}
        </div>
        <div class="acts">
          <button class="act${f ? ' on' : ''}" data-act="fav" aria-pressed="${f}" aria-label="المفضلة" title="المفضلة">${f ? '♥' : '♡'}</button>
          <button class="act${l ? ' on' : ''}" data-act="later" aria-pressed="${l}" aria-label="هسمعها بعدين" title="هسمعها بعدين">🕗</button>
        </div>
      </div>
    </div>`;
}

function render() {
  const grid = $('#grid');
  const list = state.books.filter(matches);
  const fresh = state.books.filter(isNew).length;
  $('#count').textContent = list.length ? `${ar(list.length)} رواية` : '';
  document.title = `حكايات المنارة — ${ar(state.books.length)} رواية${fresh ? ` · ${ar(fresh)} جديد` : ''}`;
  if (!list.length) { grid.innerHTML = '<p class="empty">مفيش رواية بالاسم ده. جرّب كلمة تانية.</p>'; return; }
  grid.innerHTML = list.map((b, i) => cardHTML(b, i)).join('');
}

document.addEventListener('click', e => {
  const btn = e.target.closest('.act');
  if (!btn) return;
  e.preventDefault(); e.stopPropagation();
  const card = btn.closest('.card'); if (!card) return;
  toggleMark(btn.dataset.act === 'fav' ? 'favs' : 'laters', card.dataset.id);
});
document.addEventListener('click', e => {
  const chip = e.target.closest('#mySection .chip');
  if (!chip) return;
  state.list = chip.dataset.list; renderMyList();
});

$('#q').addEventListener('input', e => { state.q = e.target.value; render(); });
$('#themeBtn').addEventListener('click', themeToggle);
window.addEventListener('scroll', () => {
  const h = document.documentElement;
  const p = h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight);
  $('#readbar').style.width = (p * 100) + '%';
}, { passive: true });

if ('serviceWorker' in navigator) {
  const hadCtl = !!navigator.serviceWorker.controller;
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadCtl || reloaded) return; reloaded = true; location.reload();
  });
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(reg => {
    reg.update().catch(() => {});
    setInterval(() => reg.update().catch(() => {}), 60 * 60 * 1000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
  }).catch(() => {});
}
load();
// لو الجريد فضل فاضي بعد تحميل الصفحة (سباق مع الـservice worker)، جرّب تاني مرة واحدة
window.addEventListener('load', () => setTimeout(() => {
  if (!document.querySelector('#grid .card')) load();
}, 1200));

// offline banner
function paintOffline() {
  let bar = document.getElementById('offlineBar');
  if (navigator.onLine) { if (bar) bar.remove(); return; }
  if (bar) return;
  bar = document.createElement('div');
  bar.id = 'offlineBar';
  bar.className = 'offline-bar';
  bar.textContent = 'إنت أوفلاين — الروايات اللي حمّلتها شغالة عادي';
  document.body.prepend(bar);
}
window.addEventListener('online', paintOffline);
window.addEventListener('offline', paintOffline);
paintOffline();
