'use strict';
const PI = Math.PI;
const AL = 2.71;      // g/cm3
const ST37 = 7.85;    // g/cm3

/* ---- calculators ---- */
const CALCS = [
  { id:'navard-foil', group:'آلومینیوم', metal:'al', tag:'235', title:'نورد فویل', sub:'قطر لوله ۲۳۵ میلی‌متر',
    type:'coil', od:235, density:AL },
  { id:'navard-sard', group:'آلومینیوم', metal:'al', tag:'510', title:'نورد سرد', sub:'قطر لوله ۵۱۰ میلی‌متر',
    type:'coil', od:510, density:AL },
  { id:'boresh-76', group:'آلومینیوم', metal:'al', tag:'76', title:'برش ۷۶', sub:'قطر لوله ۷۶ میلی‌متر',
    type:'coil', od:76, density:AL },
  { id:'boresh-152', group:'آلومینیوم', metal:'al', tag:'152', title:'برش ۱۵۲', sub:'قطر لوله ۱۵۲ میلی‌متر',
    type:'coil', od:152, density:AL },
  { id:'pipe-steel', group:'لوله آهنی', metal:'fe', tag:'ST37', title:'وزن لوله آهنی', sub:'قطر داخلی ۷۶ یا ۱۵۲، فولاد ST37',
    type:'pipe' },
  { id:'backup-plate', group:'شین', metal:'plate', tag:'شین', title:'ضخامت شین زیر یک‌آپ‌رول', sub:'قطر بک‌آپ پایین و ورک رول',
    type:'plate' },
];

/* ---- helpers ---- */
const $ = (s, r=document) => r.querySelector(s);
const fa = new Intl.NumberFormat('fa-IR', {maximumFractionDigits:2});
function parseNum(v){
  if (v == null) return NaN;
  const map = {'۰':0,'۱':1,'۲':2,'۳':3,'۴':4,'۵':5,'۶':6,'۷':7,'۸':8,'۹':9,'٠':0,'١':1,'٢':2,'٣':3,'٤':4,'٥':5,'٦':6,'٧':7,'٨':8,'٩':9};
  let s = String(v).trim().replace(/[۰-۹٠-٩]/g, d => map[d]).replace(/[٫,،]/g, '.');
  if (s === '' || !/^\d*\.?\d+$|^\d+\.$/.test(s)) return NaN;
  return parseFloat(s);
}
const fmt = (n, d) => n.toLocaleString('en-US', {minimumFractionDigits:d, maximumFractionDigits:d});
const store = {
  get(k, def){ try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : def; } catch { return def; } },
  set(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
};

/* ---- calculation functions (mm in, kg out) ---- */
// annular cylinder: pi * t * (D + t) * width * density
function ring(widthMm, tMm, dMm, density){ return PI * tMm * (dMm + tMm) * widthMm * density / 1e6; }

/* ---- history ---- */
function addHistory(entry){
  const h = store.get('history', []);
  h.unshift({ ...entry, at: Date.now() });
  store.set('history', h.slice(0, 50));
}
function renderHistory(){
  const h = store.get('history', []);
  const ul = $('#hist-list'); ul.innerHTML = '';
  if (!h.length){ ul.innerHTML = '<li class="empty-hist">هنوز محاسبه‌ای ثبت نشده. در هر صفحه دکمه «محاسبه» را بزنید.</li>'; return; }
  const dt = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {dateStyle:'short', timeStyle:'short'});
  for (const e of h){
    const li = document.createElement('li');
    li.innerHTML = `<div class="row1"><span></span><span class="res"></span></div><div class="row2"></div>`;
    li.querySelector('.row1 span').textContent = e.title;
    li.querySelector('.res').textContent = e.result;
    li.querySelector('.row2').textContent = `${e.inputs} · ${dt.format(e.at)}`;
    ul.appendChild(li);
  }
}

/* ---- views ---- */
const app = $('#app'), title = $('#title'), back = $('#back');

function home(){
  title.textContent = 'ماشین‌حساب خط تولید';
  back.hidden = true;
  let html = '', last = '';
  for (const c of CALCS){
    if (c.group !== last){ html += `<h2 class="group">${c.group}</h2><ul class="menu">`.replace(/^/, last ? '</ul>' : ''); last = c.group; }
    html += `<li><a href="#/${c.id}" data-metal="${c.metal}"><span class="tag">${c.tag}</span><span class="name">${c.title}<span class="sub">${c.sub}</span></span></a></li>`;
  }
  html += '</ul><p class="foot">Developed by Sam Sakian · <a href="https://t.me/Samsakian" target="_blank" rel="noopener">تلگرام</a></p>';
  app.innerHTML = html;
  document.title = 'ماشین‌حساب خط تولید';
}

function field(id, label, unit, hint, value){
  return `<div class="field"><label for="${id}">${label}${hint ? ` <span class="hint">${hint}</span>` : ''}</label>
    <div class="input-wrap"><input id="${id}" inputmode="decimal" autocomplete="off" value="${value ?? ''}"><span class="unit">${unit}</span></div></div>`;
}

function calcPage(c){
  title.textContent = c.title; back.hidden = false; document.title = c.title;
  const saved = store.get('in:' + c.id, {});
  let body = '';
  if (c.type === 'coil'){
    body = `<p class="note">لوله با قطر بیرونی ${c.od} میلی‌متر، فویل آلومینیوم روی آن پیچیده شده است.</p>` +
      field('w', 'عرض فویل', 'میلی‌متر', '', saved.w) +
      field('t', 'ضخامت لایه', 'میلی‌متر', '(از سطح لوله تا سطح کویل)', saved.t);
  } else if (c.type === 'pipe'){
    const d = saved.d || '76';
    const def = d === '152' ? 4 : 2;
    body = `<p class="note">وزن لوله آهنی ST37 با چگالی ۷٫۸۵ گرم بر سانتی‌متر مکعب.</p>
      <div class="field"><label for="d">قطر داخلی لوله</label><div class="input-wrap"><select id="d">
        <option value="76"${d==='76'?' selected':''}>۷۶ میلی‌متر</option><option value="152"${d==='152'?' selected':''}>۱۵۲ میلی‌متر</option></select></div></div>` +
      field('w', 'عرض', 'میلی‌متر', '', saved.w) +
      field('t', 'ضخامت', 'میلی‌متر', '(پیش‌فرض ۲ برای ۷۶ و ۴ برای ۱۵۲)', saved.t ?? def);
  } else {
    body = `<p class="note">قطر ایده‌آل بک‌آپ پایین ۵۵۰ و قطر ایده‌آل ورک رول ۲۳۰ میلی‌متر است.</p>` +
      field('b', 'قطر بک‌آپ پایین', 'میلی‌متر', '', saved.b) +
      field('r', 'قطر ورک رول', 'میلی‌متر', '', saved.r);
  }
  app.innerHTML = `<form class="panel" novalidate>${body}
    <div class="actions"><button class="btn" type="submit">محاسبه</button><button class="btn ghost" type="button" id="reset">پاک کردن</button></div></form>
    <section class="readout empty" aria-live="polite"><div class="lbl">نتیجه</div><div class="val">—</div><div class="eq"></div></section>`;

  const form = $('form'), out = $('.readout');
  const val = id => parseNum($('#' + id)?.value);
  const showErr = msg => { out.className = 'readout bad'; $('.val', out).textContent = msg; $('.eq', out).textContent = ''; };

  if (c.type === 'pipe'){
    $('#d').addEventListener('change', e => { $('#t').value = e.target.value === '152' ? 4 : 2; });
  }

  form.addEventListener('submit', ev => {
    ev.preventDefault();
    let result, unit, inputs, eq, keep;
    if (c.type === 'coil'){
      const w = val('w'), t = val('t');
      if (isNaN(w) || isNaN(t) || w <= 0 || t <= 0) return showErr('لطفاً عرض و ضخامت را به‌صورت عدد مثبت وارد کنید');
      result = fmt(ring(w, t, c.od, c.density), 1); unit = 'کیلوگرم';
      inputs = `عرض ${fa.format(w)} · ضخامت ${fa.format(t)}`;
      eq = `π × ${c.density} × (${c.od} + t) × t × عرض ÷ 1,000,000`; keep = {w:$('#w').value, t:$('#t').value};
    } else if (c.type === 'pipe'){
      const d = parseInt($('#d').value, 10), w = val('w'), t = val('t');
      if (isNaN(w) || isNaN(t) || w <= 0 || t <= 0) return showErr('لطفاً عرض و ضخامت را به‌صورت عدد مثبت وارد کنید');
      result = fmt(ring(w, t, d, ST37), 1); unit = 'کیلوگرم';
      inputs = `قطر داخلی ${fa.format(d)} · عرض ${fa.format(w)} · ضخامت ${fa.format(t)}`;
      eq = `π × ${ST37} × (${d} + t) × t × عرض ÷ 1,000,000`; keep = {d:String(d), w:$('#w').value, t:$('#t').value};
    } else {
      const b = val('b'), r = val('r');
      if (isNaN(b) || isNaN(r)) return showErr('لطفاً مقادیر عددی معتبر وارد کنید');
      const n = (550 - b) / 2 + (230 - r);
      result = fmt(n, 2); unit = 'میلی‌متر';
      inputs = `بک‌آپ ${fa.format(b)} · ورک رول ${fa.format(r)}`;
      eq = '(550 − بک‌آپ) ÷ 2 + (230 − ورک رول)'; keep = {b:$('#b').value, r:$('#r').value};
    }
    out.className = 'readout';
    $('.val', out).innerHTML = `${result}<small>${unit}</small>`;
    $('.eq', out).textContent = eq;
    store.set('in:' + c.id, keep);
    addHistory({ id:c.id, title:c.title, inputs, result:`${result} ${unit === 'کیلوگرم' ? 'kg' : 'mm'}` });
  });

  $('#reset').addEventListener('click', () => {
    form.querySelectorAll('input').forEach(i => i.value = '');
    if (c.type === 'pipe') $('#t').value = $('#d').value === '152' ? 4 : 2;
    store.set('in:' + c.id, {});
    out.className = 'readout empty'; $('.val', out).textContent = '—'; $('.eq', out).textContent = '';
  });
}

function route(){
  const id = location.hash.replace(/^#\//, '');
  const c = CALCS.find(x => x.id === id);
  c ? calcPage(c) : home();
  window.scrollTo(0, 0);
}
back.addEventListener('click', () => { location.hash = ''; });
window.addEventListener('hashchange', route);

/* history drawer */
const drawer = $('#hist');
$('#hist-btn').addEventListener('click', () => { renderHistory(); drawer.hidden = false; $('#hist-close').focus(); });
$('#hist-close').addEventListener('click', () => { drawer.hidden = true; });
$('#hist-clear').addEventListener('click', () => { if (confirm('تاریخچه پاک شود؟')) { store.set('history', []); renderHistory(); } });
document.addEventListener('keydown', e => { if (e.key === 'Escape') drawer.hidden = true; });

route();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
