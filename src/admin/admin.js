// لوحة تحكم المتجر
import { P, CATS, ROOM_CATS, WHATSAPP, CUR, BIZ, SHOP, NODES } from '../data.js';
import { PHOTO } from '../photos.js';
import { BRAND } from '../brand.js';
import { cleanStore, cleanTheme, SECTIONS } from '../schema.js';
import logoUrl from '../logo.webp';

const $ = s => document.querySelector(s), app = $('#app');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ss = { get() { try { return JSON.parse(sessionStorage.getItem('bascota.admin')); } catch { return null; } }, set(v) { try { v ? sessionStorage.setItem('bascota.admin', JSON.stringify(v)) : sessionStorage.removeItem('bascota.admin'); } catch {} } };
let auth = ss.get(), store, rev = 0, theme = null, dirty = false, tab = 'products', editing = null;

const corners = [[3, 'ركن الكوكيز (يمين)'], [4, 'ركن الشرقي (شمال)'], [5, 'ركن المخبوزات (ورا شمال)'], [6, 'ركن الحلويات (ورا يمين)']];
const defaults = () => ({
  cats: CATS.map(c => ({ ...c, corner: +Object.keys(ROOM_CATS).find(k => ROOM_CATS[k].includes(c.id)) || 6 })),
  products: Object.entries(P).map(([id, p]) => ({ id, cat: p.c, price: p.e, ar: p.ar, en: p.en, img: '', hidden: false, soldout: false })),
  settings: { whatsapp: WHATSAPP, currency: { ...CUR }, ...BIZ, announce: SHOP.announce, accepting: true, closedMsg: SHOP.closedMsg },
});

function toast(msg, bad) { const t = $('#toast'); t.textContent = msg; t.className = bad ? 'bad' : ''; t.hidden = false; clearTimeout(t.timer); t.timer = setTimeout(() => t.hidden = true, bad ? 6000 : 3000); }
async function api(path, method = 'GET', body, raw) {
  let r; try { r = await fetch('/api/' + path, { method, headers: { ...(auth ? { authorization: 'Bearer ' + auth.token } : {}), ...(body && !raw ? { 'content-type': 'application/json' } : {}) }, body: body ? (raw ? body : JSON.stringify(body)) : undefined }); }
  catch { throw new Error('مفيش اتصال بالإنترنت'); }
  const d = await r.json().catch(() => null);
  if (!d) throw new Error('السيرفر مش شغال. افتح اللوحة من موقعك على Netlify.');
  if (r.status === 401 && path !== 'login') { auth = null; ss.set(null); login(); }
  if (!r.ok) throw new Error(d.error || 'حصل خطأ');
  return d;
}
const guard = fn => async (...a) => { try { await fn(...a); } catch (e) { toast(e.message, true); } };
const touch = () => { dirty = true; const b = $('#save'); if (b) b.disabled = false; };
addEventListener('beforeunload', e => { if (dirty) e.preventDefault(); });

async function loadData() {
  const c = await api('config'); rev = c.rev; theme = c.theme; store = c.store || defaults(); dirty = false; return c;
}
const src = p => p.img ? '/api/img/' + p.img : PHOTO[p.id] || theme?.logo || logoUrl;

/* ---------- الدخول ---------- */
const field = (id, label, type = 'password', extra = '') => `<label for="${id}">${label}<input id="${id}" type="${type}" ${extra}></label>`;
function login() {
  app.innerHTML = `<div class="login"><form class="card" id="lf"><h2>لوحة تحكم بسكوتة</h2>${field('pw', 'كلمة السر', 'password', 'autocomplete="current-password" dir="ltr" required')}<button class="btn">دخول</button></form></div>`;
  $('#lf').onsubmit = guard(async e => { e.preventDefault(); auth = await api('login', 'POST', { password: $('#pw').value }); ss.set(auth); await loadData(); tab = 'products'; render(); });
}
function setup() {
  app.innerHTML = `<div class="login"><form class="card" id="sf"><h2>أول مرة: اعمل الحسابات</h2><p class="hint">كود التفعيل هو اللي اتبعتلك. كلمة السر 10 حروف على الأقل، والاتنين مختلفين.</p>
  ${field('code', 'كود التفعيل', 'text', 'dir="ltr" autocomplete="off" required')}${field('dp', 'كلمة سر المطوّر (ليك)', 'password', 'dir="ltr" minlength="10" autocomplete="new-password" required')}${field('op', 'كلمة سر صاحب المتجر', 'password', 'dir="ltr" minlength="10" autocomplete="new-password" required')}<button class="btn">فعّل</button></form></div>`;
  $('#sf').onsubmit = guard(async e => { e.preventDefault(); await api('setup', 'POST', { code: $('#code').value, devPassword: $('#dp').value, ownerPassword: $('#op').value }); toast('الحسابات اتعملت. ادخل بكلمة السر.'); login(); });
}

/* ---------- الصور ---------- */
async function shrink(file, size, type = 'image/webp', quality = .84) {
  const bmp = await createImageBitmap(file).catch(() => { throw new Error('الملف ده مش صورة مدعومة (استخدم JPG أو PNG)'); });
  const k = Math.min(1, size / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  const x = c.getContext('2d'); if (type !== 'image/png') { x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); } x.drawImage(bmp, 0, 0, c.width, c.height);
  let blob = await new Promise(r => c.toBlob(r, type, quality));
  if (blob.type !== type && type === 'image/webp') blob = await new Promise(r => c.toBlob(r, 'image/jpeg', quality));
  return blob;
}

/* ---------- المنتجات ---------- */
const uid = p => p + Math.random().toString(36).slice(2, 9);
function products() {
  if (editing) return editor();
  return `<div class="actions"><button class="btn" data-a="new">+ منتج جديد</button></div>` + store.cats.map(c => {
    const list = store.products.filter(p => p.cat === c.id);
    return `<h2>${esc(c.ar)} (${list.length.toLocaleString('ar-EG')})</h2>` + list.map(p => `<div class="prod"><img src="${esc(src(p))}" alt=""><div><b>${esc(p.ar[0])}</b>${p.hidden ? '<span class="tag">مخفي</span>' : ''}${p.soldout ? '<span class="tag">خلص</span>' : ''}<small>${esc(p.price)} ${esc(store.settings.currency.ar)}</small></div><div class="actions"><button class="btn alt" data-a="up" data-id="${p.id}" aria-label="لفوق">↑</button><button class="btn alt" data-a="edit" data-id="${p.id}">تعديل</button></div></div>`).join('');
  }).join('');
}
function editor() {
  const p = editing;
  return `<form class="card edit" id="ef"><h2>${store.products.some(x => x.id === p.id) ? 'تعديل منتج' : 'منتج جديد'}</h2>
  <img id="prev" src="${esc(src(p))}" alt=""><label>صورة المنتج<input type="file" id="pic" accept="image/*"></label>
  <div class="row"><label>الاسم<input name="ar0" maxlength="60" required value="${esc(p.ar[0])}"></label><label>الاسم بالإنجليزي (اختياري)<input name="en0" maxlength="60" dir="ltr" value="${esc(p.en[0])}"></label></div>
  <div class="row"><label>الوصف<textarea name="ar1" maxlength="200" rows="3">${esc(p.ar[1])}</textarea></label><label>الوصف بالإنجليزي<textarea name="en1" maxlength="200" rows="3" dir="ltr">${esc(p.en[1])}</textarea></label></div>
  <div class="row"><label>السعر<input name="price" type="number" min="0" max="100000" step="0.5" required value="${esc(p.price)}"></label><label>القسم<select name="cat">${store.cats.map(c => `<option value="${c.id}" ${c.id === p.cat ? 'selected' : ''}>${esc(c.ar)}</option>`).join('')}</select></label></div>
  <label class="check"><input type="checkbox" name="soldout" ${p.soldout ? 'checked' : ''}>خلص النهارده (يظهر ومينفعش يتطلب)</label>
  <label class="check"><input type="checkbox" name="hidden" ${p.hidden ? 'checked' : ''}>مخفي من الموقع</label>
  <div class="actions"><button class="btn">تم</button><button type="button" class="btn alt" data-a="cancel">رجوع</button><button type="button" class="btn danger" data-a="del">مسح المنتج</button></div></form>`;
}

/* ---------- الأقسام والإعدادات ---------- */
const cats = () => store.cats.map((c, i) => `<div class="card"><div class="row"><label>اسم القسم<input data-cat="${i}" data-f="ar" maxlength="30" value="${esc(c.ar)}"></label><label>بالإنجليزي<input data-cat="${i}" data-f="en" maxlength="30" dir="ltr" value="${esc(c.en)}"></label><label>مكانه في المحل<select data-cat="${i}" data-f="corner">${corners.map(([v, n]) => `<option value="${v}" ${v === c.corner ? 'selected' : ''}>${n}</option>`).join('')}</select></label></div>
  <div class="actions"><button class="btn alt" data-a="catup" data-i="${i}">↑ قدّمه</button><button class="btn danger" data-a="catdel" data-i="${i}">مسح القسم</button></div></div>`).join('') + `<div class="actions"><button class="btn" data-a="catnew">+ قسم جديد</button></div>`;

const two = (key, label, max) => `<div class="row"><label>${label}<input data-set="${key}.ar" maxlength="${max}" value="${esc(store.settings[key].ar)}"></label><label>${label} (إنجليزي)<input data-set="${key}.en" maxlength="${max}" dir="ltr" value="${esc(store.settings[key].en)}"></label></div>`;
const settings = () => { const s = store.settings; return `<div class="card"><h2>الطلبات</h2>
  <label class="check"><input type="checkbox" data-set="accepting" ${s.accepting ? 'checked' : ''}>المتجر بيستقبل طلبات</label>${two('closedMsg', 'رسالة لما المتجر مقفول', 140)}${two('announce', 'إعلان أعلى الموقع (عرض أو خبر)', 140)}
  <label>رقم الواتساب بالكود الدولي<input data-set="whatsapp" dir="ltr" inputmode="numeric" maxlength="20" placeholder="201XXXXXXXXX" value="${esc(s.whatsapp)}"></label></div>
  <div class="card"><h2>التوصيل والدفع</h2>${two('areas', 'مناطق التوصيل', 200)}${two('fee', 'رسوم التوصيل', 100)}${two('hours', 'مواعيد الطلبات', 100)}${two('notice', 'الطلب قبلها بـ', 100)}${two('payment', 'طرق الدفع', 150)}
  <div class="row"><label>حساب انستجرام من غير @<input data-set="instagram" dir="ltr" maxlength="30" value="${esc(s.instagram)}"></label><label>رمز العملة<input data-set="currency.ar" maxlength="8" value="${esc(s.currency.ar)}"></label><label>رمز العملة بالإنجليزي<input data-set="currency.en" maxlength="8" dir="ltr" value="${esc(s.currency.en)}"></label></div></div>`; };

const account = () => `<form class="card" id="pf"><h2>تغيير كلمة السر</h2>${auth.role === 'dev' ? '<label>لمين؟<select id="target"><option value="dev">حسابي (المطوّر)</option><option value="owner">صاحب المتجر</option></select></label>' : ''}${field('cur', 'كلمة سرك الحالية', 'password', 'dir="ltr" autocomplete="current-password" required')}${field('next', 'الجديدة (10 حروف على الأقل)', 'password', 'dir="ltr" minlength="10" autocomplete="new-password" required')}<button class="btn">غيّر</button></form>
  <div class="card"><h2>النسخ</h2><p class="hint">لو حفظت تعديل غلط، ترجع للنسخة اللي قبله.</p><div class="actions"><button class="btn alt" data-a="undo">رجّع آخر نسخة</button><button class="btn alt" data-a="backup">نزّل نسخة احتياطية</button></div><label>استرجاع من ملف نسخة<input type="file" id="restore" accept=".json,application/json"></label></div>`;

/* ---------- المطوّر: الهوية ---------- */
const currentTheme = () => ({
  format: 'bascota-theme', version: 1, name: BRAND.name, logo: '', colors: BRAND.colors, floors: BRAND.floors, signs: BRAND.signs,
  sections: Object.fromEntries(NODES.filter(n => SECTIONS.includes(n.id)).map(n => [n.id, { ar: n.ar, en: n.en }])),
  ...(theme || {}),
});
const dev = () => `<div class="card"><h2>هوية الموقع</h2><p>${theme ? `متطبق دلوقتي: <b>${esc(theme.name?.ar || 'هوية مخصصة')}</b>` : 'متطبق دلوقتي: الهوية الأصلية (بسكوتة)'}</p>
  <div class="swatches">${Object.values({ ...BRAND.colors, ...theme?.colors }).map(c => `<i style="background:${esc(c)}" title="${esc(c)}"></i>`).join('')}</div>
  <label>ارفع ملف هوية (JSON)<input type="file" id="themefile" accept=".json,application/json"></label>
  <label>لوجو جديد بس (اختياري)<input type="file" id="logofile" accept="image/png,image/webp,image/jpeg"></label>
  <div class="actions"><button class="btn alt" data-a="themeget">نزّل ملف الهوية الحالي</button><button class="btn danger" data-a="themereset">رجّع الهوية الأصلية</button><a class="btn alt" href="/" target="_blank" rel="noopener">افتح الموقع</a></div>
  <p class="hint">ملف الهوية بيغيّر: اسم المحل واللوجو والألوان والأرضيات واليفط وعناوين الأركان. أي حاجة مش مكتوبة فيه بتفضل على الأصل. مبيغيرش المنتجات ولا الإعدادات.</p></div>`;

function render() {
  const tabs = [['products', 'المنتجات'], ['cats', 'الأقسام'], ['settings', 'إعدادات المتجر'], ['account', 'الحساب'], ...(auth.role === 'dev' ? [['dev', 'المطوّر']] : [])];
  app.innerHTML = `<header><h1>لوحة تحكم بسكوتة · ${auth.role === 'dev' ? 'المطوّر' : 'صاحب المتجر'}</h1><span><a href="/" target="_blank" rel="noopener">شوف الموقع</a><button data-a="out">خروج</button></span></header>
  <nav>${tabs.map(([id, n]) => `<button data-tab="${id}" aria-selected="${id === tab}">${n}</button>`).join('')}</nav>
  <main>${{ products, cats, settings, account, dev }[tab]()}</main>
  <div class="save"><button class="btn" id="save" data-a="save" ${dirty ? '' : 'disabled'}>احفظ وانشر على الموقع</button><span class="hint">التعديلات متظهرش للعملاء غير لما تحفظ.</span></div>`;
}

const download = (name, data) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
const readJSON = async file => { if (file.size > 900000) throw new Error('الملف كبير'); try { return JSON.parse(await file.text()); } catch { throw new Error('الملف مش JSON سليم'); } };
async function putTheme(t) { theme = (await api('theme', 'PUT', { theme: t })).theme; render(); toast('الهوية اتطبقت. افتح الموقع وشوفها.'); }

async function save() {
  const r = await api('store', 'PUT', { rev, store: cleanStore(store) });
  rev = r.rev; store = r.store; dirty = false; render(); toast('اتحفظ وبقى ظاهر على الموقع ✓');
}

const actions = {
  out: () => { if (dirty && !arm('out', 'فيه تعديلات مش محفوظة. دوس خروج تاني للتأكيد.')) return; dirty = false; auth = null; ss.set(null); login(); },
  save,
  new: () => { editing = { id: uid('p'), cat: store.cats[0].id, price: 0, ar: ['', ''], en: ['', ''], img: '', hidden: false, soldout: false }; render(); },
  edit: id => { editing = structuredClone(store.products.find(p => p.id === id)); render(); scrollTo(0, 0); },
  cancel: () => { editing = null; render(); },
  del: () => { if (!arm('del', 'دوس "مسح المنتج" تاني للتأكيد')) return; store.products = store.products.filter(p => p.id !== editing.id); editing = null; touch(); render(); },
  up: id => { const a = store.products, i = a.findIndex(p => p.id === id); for (let j = i - 1; j >= 0; j--) if (a[j].cat === a[i].cat) { [a[i], a[j]] = [a[j], a[i]]; touch(); render(); return; } },
  catnew: () => { if (store.cats.length >= 12) throw new Error('أقصى عدد 12 قسم'); store.cats.push({ id: uid('c'), ar: 'قسم جديد', en: 'New section', corner: 6 }); touch(); render(); },
  catup: (_, i) => { if (i > 0) { [store.cats[i - 1], store.cats[i]] = [store.cats[i], store.cats[i - 1]]; touch(); render(); } },
  catdel: (_, i) => { const c = store.cats[i], n = store.products.filter(p => p.cat === c.id).length; if (n) throw new Error(`القسم فيه ${n} منتج. انقلهم أو امسحهم الأول.`); if (store.cats.length === 1) throw new Error('لازم قسم واحد على الأقل'); store.cats.splice(i, 1); touch(); render(); },
  undo: async () => { if (!arm('undo', 'دوس تاني علشان ترجع للنسخة اللي قبل آخر حفظ')) return; const r = await api('undo', 'POST', {}); rev = r.rev; store = r.store; dirty = false; render(); toast('رجعنا للنسخة اللي قبلها'); },
  backup: () => download('bascota-store.json', store),
  themeget: () => download('bascota-theme.json', currentTheme()),
  themereset: async () => { if (!arm('themereset', 'دوس تاني علشان ترجع الهوية الأصلية')) return; await putTheme(null); },
};
let armed = '';
function arm(k, msg) { if (armed === k) { armed = ''; return true; } armed = k; toast(msg, true); setTimeout(() => armed = '', 5000); return false; }

app.addEventListener('click', guard(async e => {
  const t = e.target.closest('[data-tab]'), a = e.target.closest('[data-a]');
  if (t) { tab = t.dataset.tab; editing = null; render(); }
  else if (a) { const b = a.tagName === 'BUTTON' && a.dataset.a === 'save'; if (b) a.disabled = true; try { await actions[a.dataset.a](a.dataset.id, +a.dataset.i); } finally { if (b && dirty) a.disabled = false; } }
}));
app.addEventListener('input', e => {
  const t = e.target;
  if (t.dataset.cat !== undefined) { const c = store.cats[+t.dataset.cat]; c[t.dataset.f] = t.dataset.f === 'corner' ? +t.value : t.value; touch(); }
  if (t.dataset.set) { const [k, sub] = t.dataset.set.split('.'), v = t.type === 'checkbox' ? t.checked : t.value; if (sub) store.settings[k] = { ...store.settings[k], [sub]: v }; else store.settings[k] = v; touch(); }
});
app.addEventListener('change', guard(async e => {
  const t = e.target, file = t.files?.[0]; if (!file) return;
  if (t.id === 'pic') { const p = editing; toast('برفع الصورة…'); const blob = await shrink(file, 900); const { id } = await api('image', 'POST', blob, true); p.img = id; const im = $('#prev'); if (editing === p && im) im.src = '/api/img/' + id; toast('الصورة اترفعت. دوس "تم" وبعدين احفظ.'); }
  if (t.id === 'themefile') { const data = await readJSON(file); cleanTheme(data); t.value = ''; await putTheme(data); }
  if (t.id === 'logofile') { const blob = await shrink(file, 500, 'image/png'); const logo = await new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(blob); }); t.value = ''; await putTheme({ ...(theme || { format: 'bascota-theme', version: 1 }), logo }); }
  if (t.id === 'restore') { store = cleanStore(await readJSON(file)); t.value = ''; touch(); render(); toast('النسخة اتفتحت. راجعها ودوس احفظ.'); }
}));
app.addEventListener('submit', guard(async e => {
  e.preventDefault(); const f = e.target;
  if (f.id === 'ef') { const d = new FormData(f), p = editing; p.ar = [d.get('ar0').trim(), d.get('ar1').trim()]; p.en = [d.get('en0').trim(), d.get('en1').trim()]; p.price = +d.get('price'); p.cat = d.get('cat'); p.soldout = !!d.get('soldout'); p.hidden = !!d.get('hidden'); if (!p.ar[0]) throw new Error('اكتب اسم المنتج');
    const i = store.products.findIndex(x => x.id === p.id); if (i < 0) store.products.push(p); else store.products[i] = p; editing = null; touch(); render(); toast('تمام. متنساش تحفظ.'); }
  if (f.id === 'pf') { const r = await api('password', 'POST', { current: $('#cur').value, next: $('#next').value, target: $('#target')?.value }); if (r.token) { auth.token = r.token; ss.set(auth); } f.reset(); toast('كلمة السر اتغيرت ✓'); }
}));

guard(async () => {
  const c = await api('config');
  if (!c.ready) return setup();
  if (!auth) return login();
  await loadData(); render();
})().then(() => { if (!app.innerHTML) login(); });
