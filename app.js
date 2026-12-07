/* library page */
const $ = (s, r = document) => r.querySelector(s);
const ar = n => String(n).replace(/[0-9]/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const state = { books: [], q: '', cat: 'الكل' };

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
    state.books = data.books;
    renderChips(data.categories);
    renderNew();
    render();
  } catch (e) {
    grid.innerHTML = '<p class="empty">مش قادر أحمّل المكتبة. اتأكد من الاتصال وجرّب تاني.</p>';
  }
}

function renderChips(cats) {
  const box = $('#chips');
  box.innerHTML = '';
  ['الكل', ...cats].forEach(c => {
    const b = document.createElement('button');
    b.className = 'chip'; b.textContent = c; b.type = 'button';
    b.setAttribute('aria-pressed', c === state.cat ? 'true' : 'false');
    b.onclick = () => { state.cat = c; [...box.children].forEach(x => x.setAttribute('aria-pressed', x.textContent === c ? 'true' : 'false')); render(); };
    box.appendChild(b);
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
  const withAudio = state.books.filter(b => b.audio && b.paragraphs?.length);
  const latest = withAudio.slice(-3).reverse();
  if (!latest.length) { box.parentElement.hidden = true; return; }
  box.innerHTML = latest.map(b => `
    <a class="new-card" href="${encodeURIComponent(b.id)}.html">
      <img src="${b.cover}" alt="" width="56" height="75" loading="lazy">
      <div>
        <strong>${b.title}</strong>
        <span>${b.author}</span>
        <em>صوت · ${ar(fmtDur(b.audioSecs))}</em>
      </div>
    </a>`).join('');
}

function render() {
  const grid = $('#grid');
  const list = state.books.filter(matches);
  $('#count').textContent = list.length ? `${ar(list.length)} رواية` : '';
  if (!list.length) { grid.innerHTML = '<p class="empty">مفيش رواية بالاسم ده. جرّب كلمة تانية.</p>'; return; }
  grid.innerHTML = list.map(b => {
    const ready = !!b.paragraphs?.length;
    const off = localStorage.getItem('dl:' + b.id) ? '<span class="badge off">محفوظ</span>' : '';
    const badge = (b.audio ? '<span class="badge live">صوت</span>' : ready ? '<span class="badge">نص</span>' : '<span class="badge soon">قريبًا</span>') + off;
    const href = ready ? `${encodeURIComponent(b.id)}.html` : '';
    const inner = `
      <div class="cover">${b.cover ? `<img src="${b.cover1024 || b.cover}" alt="غلاف ${b.title}" loading="lazy" width="300" height="400">` : ''}${badge}</div>
      <div class="body">
        <h3>${b.title}</h3>
        <span class="author">${b.author}</span>
        <div class="meta">
          ${b.category ? `<span class="gchip">${b.category}</span>` : ''}
          ${b.audioSecs ? `<span class="dur">♪ ${ar(fmtDur(b.audioSecs))}</span>` : ''}
        </div>
      </div>`;
    return ready ? `<a class="card" href="${href}">${inner}</a>` : `<div class="card soon" aria-disabled="true">${inner}</div>`;
  }).join('');
}

$('#q').addEventListener('input', e => { state.q = e.target.value; render(); });
$('#themeBtn').addEventListener('click', themeToggle);
window.addEventListener('scroll', () => {
  const h = document.documentElement;
  const p = h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight);
  $('#readbar').style.width = (p * 100) + '%';
}, { passive: true });

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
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
