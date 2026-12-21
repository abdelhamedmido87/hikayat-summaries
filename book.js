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
function roundRect(x, a, b, w, h, r){
  x.beginPath(); x.moveTo(a+r,b); x.arcTo(a+w,b,a+w,b+h,r); x.arcTo(a+w,b+h,a,b+h,r);
  x.arcTo(a,b+h,a,b,r); x.arcTo(a,b,a+w,b,r); x.closePath();
}
function wrapText(x, text, cx, cy, maxW, lh){
  const words = String(text).split(' ');
  let line = '', y = cy;
  for (const w of words){
    const t = line ? line + ' ' + w : w;
    if (x.measureText(t).width > maxW && line){ x.fillText(line, cx, y); line = w; y += lh; }
    else line = t;
  }
  if (line) x.fillText(line, cx, y);
  return y;
}
async function shareCard(){
  if (document.fonts && document.fonts.ready) { try { await document.fonts.ready; } catch(e){} }
  const W = 1080, H = 1350;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, '#0a1019'); g.addColorStop(1, '#16233a');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  const rg = x.createRadialGradient(W*0.85, 40, 40, W*0.85, 40, W);
  rg.addColorStop(0, 'rgba(227,176,75,.30)'); rg.addColorStop(1, 'rgba(227,176,75,0)');
  x.fillStyle = rg; x.fillRect(0, 0, W, H*0.7);
  let img = null;
  try {
    img = await new Promise((res, rej) => { const i = new Image(); const to = setTimeout(() => rej(new Error('cover timeout')), 4000); i.onload = () => { clearTimeout(to); res(i); }; i.onerror = e => { clearTimeout(to); rej(e); }; i.src = book.cover; });
  } catch (e) { img = null; }
  const cw = 600, ch = cw * 1.5, cx = (W - cw) / 2, cy = 96;
  x.save();
  x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 46; x.shadowOffsetY = 20;
  x.fillStyle = '#000'; roundRect(x, cx, cy, cw, ch, 26); x.fill();
  x.restore();
  x.save(); roundRect(x, cx, cy, cw, ch, 26); x.clip();
  if (img) { x.drawImage(img, cx, cy, cw, ch); }
  else {
    const fg = x.createLinearGradient(cx, cy, cx + cw, cy + ch);
    fg.addColorStop(0, '#16233a'); fg.addColorStop(1, '#0a1019');
    x.fillStyle = fg; x.fillRect(cx, cy, cw, ch);
    x.fillStyle = 'rgba(227,176,75,.85)'; x.textAlign = 'center';
    x.font = 'bold 190px Cairo, system-ui, sans-serif';
    x.fillText(String(book.title || '?').trim().charAt(0), cx + cw/2, cy + ch/2 + 66);
  }
  x.restore();
  x.direction = 'rtl'; x.textAlign = 'center';
  x.fillStyle = '#f4efe6'; x.font = 'bold 62px Cairo, system-ui, sans-serif';
  const ty = wrapText(x, book.title, W/2, cy + ch + 96, W - 150, 76);
  x.fillStyle = '#9fb0c9'; x.font = '36px Cairo, system-ui, sans-serif';
  x.fillText(book.author, W/2, ty + 66);
  x.fillStyle = '#e3b04b'; x.font = 'bold 34px Cairo, system-ui, sans-serif';
  x.fillText('حكايات المنارة · ملخص صوتي', W/2, H - 96);
  x.fillStyle = '#9fb0c9'; x.font = '26px Cairo, system-ui, sans-serif';
  x.fillText('abdelhamedmido87.github.io/hikayat-summaries', W/2, H - 54);
  return new Promise(res => c.toBlob(b => res(b ? new File([b], book.id + '-share.jpg', { type: 'image/jpeg' }) : null), 'image/jpeg', 0.9));
}
function wireShare(){
  const b = document.getElementById('shareBtn');
  if (!b) return;
  b.addEventListener('click', async () => {
    const url = location.href;
    const text = book ? `ملخص صوتي لرواية ${book.title} — ${book.author}` : 'ملخص صوتي من حكايات المنارة';
    const label = document.getElementById('shareLabel');
    try {
      const file = await Promise.race([shareCard().catch(() => null), new Promise(r => setTimeout(() => r(null), 5000))]);
      if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: document.title, text, url });
        return;
      }
      if (navigator.share) { await navigator.share({ title: document.title, text, url }); return; }
      await navigator.clipboard.writeText(url).catch(() => {});
      if (file) {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(file); a.download = file.name;
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      }
      if (label) { const t = label.textContent; label.textContent = file ? 'اتنسخ اللينك + الكارت نزل ✓' : 'اتنسخ اللينك ✓'; setTimeout(() => label.textContent = t, 2200); }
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


const ORD_AR = ['الأول','الثاني','الثالث','الرابع','الخامس','السادس','السابع','الثامن','التاسع','العاشر'];
const partLabel = n => 'الجزء ' + (ORD_AR[(n||1)-1] || ('رقم ' + n));
function renderSeriesStrip(all){
  const box = document.getElementById('seriesStrip');
  if (!box) return;
  if (!book.series) { box.innerHTML = ''; return; }
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' }).format(new Date());
  const live = all.filter(b => !b.pub || b.pub <= today);
  const parts = live.filter(b => b.series === book.series && (b.ready || (b.paragraphs && b.paragraphs.length)))
                   .sort((a,b) => (a.part||0) - (b.part||0));
  if (parts.length < 2) { box.innerHTML = ''; return; }
  const links = parts.map(p => p.id === book.id
    ? `<span class="sp on">${partLabel(p.part)}</span>`
    : `<a class="sp" href="${encodeURIComponent(p.id)}.html">${partLabel(p.part)}</a>`).join('');
  box.innerHTML = `<div class="series-strip"><a class="sname" href="series/${encodeURIComponent(book.series)}.html">سلسلة: ${book.seriesTitle || book.series}</a><div class="sparts">${links}</div></div>`;
}

async function load() {
  const id = window.BOOK_ID || new URLSearchParams(location.search).get('id');
  const r = await fetch('data/books.json', { cache: 'no-cache' });
  const data = await r.json();
  book = data.books.find(b => b.id === id);
  if (!book) { $('#main').innerHTML = '<p class="empty" style="padding:60px 0">الرواية مش موجودة. <a href="index.html">رجوع للمكتبة</a></p>'; return; }
  // نص الرواية في ملف لوحده عشان الصفحة متحمّلش كل الكتب
  try {
    const tr = await fetch(`data/book/${encodeURIComponent(id)}.json`, { cache: 'no-cache' });
    if (tr.ok) { const full = await tr.json(); book = Object.assign({}, book, full); }
  } catch (e) {}
  document.title = `${book.title} — حكايات المنارة`;
  $('#crumb').textContent = book.title;
  $('#cover').src = book.cover; $('#cover').alt = `غلاف ${book.title}`;
  $('#title').textContent = book.title;
  $('#by').textContent = `${book.author} — ${book.authorYears}`;
  const tags = [`<span class="tag">${book.category}</span>`];
  if (book.audio && book.audioSecs) tags.push(`<span class="tag">${ar(fmt(book.audioSecs))} استماع</span>`);
  const readTag = book.fulltext ? `ملخص في ${ar(book.readMinutes)} دقايق` : `${ar(book.readMinutes)} دقايق قراية`;
  tags.push(`<span class="tag">${readTag}</span>`, `<span class="tag">ملك عام</span>`);
  $('#tags').innerHTML = tags.join('');
  $('#lede').textContent = book.lede;
  { const nt=document.getElementById('ftNoteTop'); if(nt){ if(book.fulltextNote){ nt.textContent=book.fulltextNote; nt.hidden=false; } else { nt.hidden=true; nt.textContent=''; } } }
  $('#textHint').textContent = book.textNote || '';
  $('#summary').innerHTML = (book.paragraphs || []).map(p => p.startsWith('## ') ? `<h3>${p.slice(3)}</h3>` : `<p>${p}</p>`).join('');
  renderSeriesStrip(data.books);
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' }).format(new Date());
  const live = data.books.filter(b => !b.pub || b.pub <= today);
  const idx = live.findIndex(x => x.id === book.id);
  const next = live[idx + 1];
  const saveData = navigator.connection && navigator.connection.saveData;
  if (next && next.audio && !saveData) {
    setTimeout(() => {
      const l = document.createElement('link'); l.rel = 'prefetch'; l.as = 'audio';
      l.href = next.audio; document.head.appendChild(l);
    }, 2500);
  }
  const ftb=document.getElementById('ftOpen');
  if(ftb){ if(book.fulltext){ ftb.classList.add('on'); if(book.fulltextEdited) ftb.textContent='اقرأ النسخة المحرّرة'; ftb.addEventListener('click',ftOpen); } else { ftb.classList.remove('on'); } }
  if(book.fulltextEdited){ const ap=document.getElementById('audioPending'); if(ap) ap.textContent='الصوت لسه بيتسجل — النسخة المحرّرة تحت تقدر تقرا منها دلوقتي.'; }
  $('#credits').innerHTML = `<b>المصادر والحقوق:</b> ${book.credits || ''} — <a href="sources.html">كل المصادر</a> · <a href="about.html">عن المصمم</a>`;
  window.hikayatMeasure?.('book_open', id);
  setupAudio();
}

async function cacheHas(url) {
  if (!('caches' in window)) return false;
  try {
    const c = await caches.open(AUDIO_CACHE);
    return !!(await c.match(url, { ignoreVary: true }));
  } catch (e) { return false; }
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
  audio.addEventListener('playing', () => window.hikayatMeasure?.('audio_start', book.id), { once: true });
  $('#player').hidden = false;
  $('#pname').textContent = book.title;
  $('#psub').textContent = book.audioSecs ? `ملخص صوتي · ${ar(fmt(book.audioSecs))} — حكايات المنارة` : 'ملخص صوتي — حكايات المنارة';
  if (book.audioSecs) $('#tdur').textContent = fmt(book.audioSecs);
  dl.disabled = false;

  /* استكمال من آخر موضع */
  const posKey = 'pos:' + book.id;
  const readPos = () => { const v = parseFloat(localStorage.getItem(posKey) || '0'); return isFinite(v) ? v : 0; };
  const bar = $('#resumeBar'), rtext = $('#resumeText');
  let resumed = false, lastSave = 0;
  const showResume = () => {
    const p = readPos(), d = audio.duration || 0;
    if (bar) { if (p > 20 && d && p < d - 15) { bar.hidden = false; if (rtext) rtext.textContent = `واقف عند ${fmt(p)}`; } else bar.hidden = true; }
  };
  audio.addEventListener('loadedmetadata', showResume);
  if ($('#resumeGo')) $('#resumeGo').addEventListener('click', () => { audio.currentTime = readPos(); if (bar) bar.hidden = true; audio.play().catch(() => {}); });
  if ($('#resumeReset')) $('#resumeReset').addEventListener('click', () => { localStorage.removeItem(posKey); audio.currentTime = 0; if (bar) bar.hidden = true; });
  audio.addEventListener('timeupdate', () => {
    const t = Date.now();
    if (t - lastSave > 4000) { lastSave = t; if (audio.currentTime > 5) localStorage.setItem(posKey, String(Math.floor(audio.currentTime))); }
  });
  audio.addEventListener('ended', () => localStorage.removeItem(posKey));
  window.addEventListener('pagehide', () => { if (audio.currentTime > 5) localStorage.setItem(posKey, String(Math.floor(audio.currentTime))); });

  const markKey = 'dl:' + book.id;
  let blobUrl = null;
  /* شغّل من النسخة المحفوظة نفسها: بلوب محلي، مش محتاج نت ولا range request */
  const useCachedCopy = async () => {
    try {
      const c = await caches.open(AUDIO_CACHE);
      const hit = await c.match(book.audio, { ignoreVary: true });
      if (!hit) return false;
      const url = URL.createObjectURL(await hit.blob());
      blobUrl = url; audio.src = url; audio.load();
      return true;
    } catch (e) { return false; }
  };
  const saved = await cacheHas(book.audio);
  if (saved) { localStorage.setItem(markKey, '1'); $('#dlLabel').textContent = 'الرواية متاحة أوفلاين ✓'; dl.classList.add('on'); await useCachedCopy(); }
  audio.addEventListener('error', () => { if (blobUrl && navigator.onLine) { blobUrl = null; audio.src = book.audio; audio.load(); } });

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
      await useCachedCopy();
    } catch (e) { $('#dlLabel').textContent = 'التحميل فشل — جرّب تاني'; }
  });

  btn.addEventListener('click', () => {
    const p = readPos();
    if (!resumed && p > 20 && audio.currentTime < 5 && p < (audio.duration || 1e9) - 15) { audio.currentTime = p; resumed = true; if (bar) bar.hidden = true; }
    audio.play().catch(() => {});
    $('#player').scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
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
/* ---------- full text reader ---------- */
const FT={data:null,meta:null,idx:0,key:null,cache:new Map(),legacy:false,loading:null};
function ftFont(){ return parseInt(localStorage.getItem('ftFont')||'20',10)||20; }
function ftApplyFont(){ const b=document.getElementById('ftBody'); if(b) b.style.fontSize=ftFont()+'px'; }
function ftSave(){ if(!ftMeta()) return; localStorage.setItem(FT.key, JSON.stringify({c:FT.idx,y:window.scrollY})); }
function ftMeta(){ return FT.meta||FT.data; }
function ftCount(){ const m=ftMeta(); return m?((m.chapters&&m.chapters.length)||0):0; }
function ftTitleOf(i){ const m=ftMeta(); if(!m||!m.chapters[i]) return ''; const c=m.chapters[i]; return c.t||c.title||''; }
function ftPrefetch(i){
  if(FT.legacy||!FT.meta) return;
  if(i<0||i>=FT.meta.chapters.length||FT.cache.has(i)) return;
  fetch('data/fulltext/'+encodeURIComponent(FT.id)+'/'+FT.meta.chapters[i].f,{cache:'default'}).then(r=>{
    if(!r.ok) return; return r.json();
  }).then(d=>{ if(d) FT.cache.set(i,d); }).catch(()=>{});
}
async function ftChapter(i){
  if(FT.legacy) return FT.data.chapters[i];
  if(FT.cache.has(i)) return FT.cache.get(i);
  if(FT.loading&&FT.loading.i===i) return FT.loading.p;
  const c=FT.meta.chapters[i];
  const pr=fetch('data/fulltext/'+encodeURIComponent(FT.id)+'/'+c.f,{cache:'default'}).then(r=>{
    if(!r.ok) throw new Error('ch '+i); return r.json();
  }).then(d=>{ FT.cache.set(i,d); return d; });
  FT.loading={i,p:pr};
  try{ return await pr; } finally { if(FT.loading&&FT.loading.i===i) FT.loading=null; }
}
function ftRender(){
  const body=document.getElementById('ftBody'); if(!body||!ftMeta()) return;
  const ch=(FT.legacy?FT.data.chapters[FT.idx]:FT.cache.get(FT.idx));
  if(!ch){ body.setAttribute('aria-busy','true'); ftLoad(); return; }
  body.removeAttribute('aria-busy');
  const SEP=/^[*\u2022\u2014\u2013\s]{3,}$/;
  body.innerHTML=ch.text.split(/\n{1,}/).filter(p=>p.trim()).map(p=>{
    const t=p.trim();
    if(SEP.test(t)&&/[*\u2022\u2014]/.test(t)) return '<div style="text-align:center;margin:26px 0;color:#c8a24a;letter-spacing:.6em;font-size:13px;line-height:1;user-select:none">\u2022 \u2022 \u2022</div>';
    return '<p style="margin:0 0 18px">'+t+'</p>';
  }).join('');
  const sel=document.getElementById('ftChapters'); if(sel) sel.value=String(FT.idx);
  ftPrefetch(FT.idx+1);
  document.getElementById('ftPrev').disabled=FT.idx===0;
  document.getElementById('ftNext').disabled=FT.idx>=ftCount()-1;
  const s=document.getElementById('ftSource');
  if(s){
    const esc=t=>String(t==null?'':t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
    const d=new Date(ftMeta().retrieved||'');
    const date=isNaN(d)?esc(ftMeta().retrieved):d.toLocaleDateString('ar-EG',{day:'numeric',month:'long',year:'numeric'});
    let host='';
    try{ host=new URL(String(ftMeta().source_url||''),location.href).hostname.replace(/^www\./,''); }catch(e){ host=''; }
    const PROVIDERS=[['gutenberg.org','جوتنبرج'],['mizanalarab.com','ميزان العرب'],['wikisource.org','ويكي مصدر'],['archive.org','أرشيف الإنترنت']];
    let provider='';
    for(const [h,name] of PROVIDERS){ if(host===h||host.endsWith('.'+h)){ provider=name; break; } }
    if(!provider) provider=host||'المصدر';
    const linkText=ftMeta().arabicOriginal?'النص المستخدم':'النص المستخدم للترجمة';
    s.innerHTML=
      '<div dir="rtl" style="text-align:right;margin-bottom:6px">'+linkText+' على <a href="'+esc(ftMeta().source_url)+'" rel="noopener" target="_blank">'+esc(provider)+'</a> · اتجاب في '+date+'</div>'
      +'<div dir="ltr" style="text-align:left;font-size:.82em;line-height:1.9;opacity:.75">'
      +esc(ftMeta().source)
      +(()=>{const L=esc(ftMeta().license).split('\n').map(x=>x.trim()).filter(Boolean);
        if(!L.length) return '';
        const ar='<span dir="rtl" style="display:block;text-align:right;font-size:1.12em;opacity:.95">'+L[0]+'</span>';
        const en=L.slice(1).length?'<span dir="ltr" style="display:block;text-align:left">'+L.slice(1).join('<br>')+'</span>':'';
        return '<br>'+ar+en;})()+'</div>';
  }
}
async function ftInit(){
  const id=(window.BOOK_ID||new URLSearchParams(location.search).get('id')||'').trim();
  FT.id=id; FT.key='ft:'+id;
  // 1) light manifest (metadata + chapter titles only) so the reader opens instantly
  try{
    const r=await fetch('data/fulltext/'+encodeURIComponent(id)+'.idx.json',{cache:'default'});
    if(r.ok){ FT.meta=await r.json(); FT.legacy=false; return true; }
  }catch(e){}
  // 2) legacy fallback: the whole book in one file
  const r2=await fetch('data/fulltext/'+encodeURIComponent(id)+'.json',{cache:'default'});
  if(!r2.ok) return false;
  FT.data=await r2.json(); FT.legacy=true; return true;
}
async function ftLoad(){
  const body=document.getElementById('ftBody');
  try{ await ftChapter(FT.idx); }catch(e){ if(body) body.textContent='مش قادر أحمّل الفصل ده — جرّب تاني.'; return; }
  ftRender();
}
async function ftGo(i,scroll){
  if(i<0||i>=ftCount()) return;
  FT.idx=i;
  if(scroll!==false) window.scrollTo(0,0);
  ftSave();
  await ftLoad();
}
async function ftOpen(){
  const sec=document.getElementById('fullReader'); if(!sec) return;
  if(!ftMeta() && !book){ for(let i=0;i<100 && !book;i++) await new Promise(r=>setTimeout(r,100)); }
  sec.hidden=false;
  if(!ftMeta()){
    if(!(await ftInit())){ sec.hidden=true; return; }
    const ftHead=(document.getElementById('ftTitle')||sec.querySelector('h2'));
    if(ftHead) ftHead.textContent=ftMeta().label||(book&&book.fulltextLabel)||'النص الكامل';
    if(ftMeta().note){
      let n=document.getElementById('ftNote');
      if(!n){ n=document.createElement('div'); n.id='ftNote'; n.style.cssText='margin:0 0 16px;padding:12px 16px;border-radius:12px;background:#fff3cd;color:#5a4300;font-weight:700;line-height:1.8;border:1px solid #f0d48a'; sec.insertBefore(n, sec.firstChild); }
      n.textContent=ftMeta().note;
    }
    const sel=document.getElementById('ftChapters');
    const titles=ftMeta().chapters.map((c,i)=>'<option value="'+i+'">'+(i+1)+'. '+((c&&(c.t||c.title))||'')+'</option>').join('');
    sel.innerHTML=titles;
    sel.addEventListener('change',()=>{ ftGo(parseInt(sel.value,10)||0); });
    document.getElementById('ftPrev').addEventListener('click',()=>{ ftGo(FT.idx-1); });
    document.getElementById('ftNext').addEventListener('click',()=>{ ftGo(FT.idx+1); });
    document.getElementById('ftPlus').addEventListener('click',()=>{ localStorage.setItem('ftFont',Math.min(34,ftFont()+2)); ftApplyFont(); });
    document.getElementById('ftMinus').addEventListener('click',()=>{ localStorage.setItem('ftFont',Math.max(14,ftFont()-2)); ftApplyFont(); });
    let t=null; window.addEventListener('scroll',()=>{ clearTimeout(t); t=setTimeout(ftSave,400); },{passive:true});
    let saved=null;
    try{ saved=JSON.parse(localStorage.getItem(FT.key)||'null'); if(saved&&typeof saved.c==='number'&&saved.c<ftCount()){FT.idx=saved.c;} }catch(e){}
    ftApplyFont();
    await ftLoad();
    if(saved && saved.y) setTimeout(()=>window.scrollTo(0,saved.y),120);
    setTimeout(ftWarm, 1200);
  }
  sec.scrollIntoView({behavior:'smooth',block:'start'});
}
async function ftWarm(){
  // quietly pull the rest of the book in the background so it reads offline later,
  // but only when the connection can take it (never on save-data or a slow link)
  const m=ftMeta(); if(!m||!m.chapters||FT.warmed) return;
  const c=navigator.connection||{};
  if(c.saveData) return;
  if(/^(slow-)?2g$|^3g$/.test(c.effectiveType||'')) return;
  if(typeof c.downlink==='number' && c.downlink>0 && c.downlink<2.5) return; // slow link: don't bulk download
  FT.warmed=true;
  for(let i=0;i<m.chapters.length;i++){
    if(document.hidden && FT.stopped) return;
    const f=m.chapters[i].f; if(!f) continue;
    const url='data/fulltext/'+encodeURIComponent(FT.id)+'/'+f;
    if(FT.cache.has(url)) continue;
    try{ await fetch(url,{cache:'default'}); }catch(e){ return; }
    await new Promise(r=>setTimeout(r,150));
  }
}
window.ftOpen=ftOpen;

load().then(()=>{
  // keep the page the reader actually opened, so it opens again with no network
  try{ if('caches' in window){ fetch(location.pathname).then(r=>{ if(r&&r.ok) return caches.open('pages-v1').then(c=>c.put(location.pathname,r)); }).catch(()=>{}); } }catch(e){}
  // deep link: ?read=1 opens the full-text reader straight away
  try{ if(new URLSearchParams(location.search).get('read')==='1' && book && book.fulltext) ftOpen(); }catch(e){}
});

// cross-link to the tech site (added 21 Dec 2026, restyled same day for contrast)
try{
  if(!document.querySelector('.xlink-tech')){
    if(!document.getElementById('xlink-tech-css')){
      const st=document.createElement('style'); st.id='xlink-tech-css';
      st.textContent=[
        '.xlink-tech{max-width:640px;margin:28px auto 14px;padding:16px 18px;border-radius:16px;',
        'border:1px solid #d8cfbb;background:#fdf6e6;text-align:center;font-size:15px;line-height:1.85;color:#1f1f1f}',
        '.xlink-tech p{margin:0 0 12px;color:#1f1f1f}',
        '.xlink-tech a.xlink-btn{display:inline-block;padding:11px 24px;border-radius:999px;background:#c8880c;',
        'color:#ffffff !important;font-weight:800;text-decoration:none;font-size:16px;line-height:1.2}',
        'html[data-theme="dark"] .xlink-tech{border-color:#3d3a33;background:#221f1a;color:#f4f1e8}',
        'html[data-theme="dark"] .xlink-tech p{color:#f4f1e8}',
        'html[data-theme="dark"] .xlink-tech a.xlink-btn{background:#f0b429;color:#1b1b1b !important}',
        '@media (prefers-color-scheme: dark){',
        'html:not([data-theme="light"]) .xlink-tech{border-color:#3d3a33;background:#221f1a;color:#f4f1e8}',
        'html:not([data-theme="light"]) .xlink-tech p{color:#f4f1e8}',
        'html:not([data-theme="light"]) .xlink-tech a.xlink-btn{background:#f0b429;color:#1b1b1b !important}}'
      ].join('');
      document.head.appendChild(st);
    }
    const f=document.createElement('div');
    f.className='xlink-tech';
    f.innerHTML='<p>بتدوّر على موبايل أو لابتوب؟ موقعنا التاني «تك بالجنيه» بيقارن المواصفات بالعربي من غير أسعار.</p><a class="xlink-btn" href="https://abdelhamedmido87.github.io/">شوف المقارنات على تك بالجنيه</a>';
    document.body.appendChild(f);
  }
}catch(e){}
