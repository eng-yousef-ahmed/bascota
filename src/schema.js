// التحقق من أي بيانات جاية من اللوحة أو ملف الهوية (بيشتغل في السيرفر وفي المتصفح)
export const str = (v, max = 100) => String(typeof v === 'string' || typeof v === 'number' ? v : '').replace(/[<>"`\\\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max);
const both = (v, max) => ({ ar: str(v?.ar, max), en: str(v?.en, max) });
const ID = /^[a-z0-9_-]{1,24}$/, BAD = ['__proto__', 'constructor', 'prototype', 'all', 'favs'];
const okId = v => typeof v === 'string' && ID.test(v) && !BAD.includes(v);
const fail = m => { throw new Error(m); };

export function cleanStore(x) {
  if (!x || typeof x !== 'object') fail('البيانات ناقصة');
  if (!Array.isArray(x.cats) || !x.cats.length || x.cats.length > 12) fail('لازم من قسم لـ 12 قسم');
  const seen = new Set();
  const cats = x.cats.map(c => {
    if (!okId(c?.id) || seen.has(c.id)) fail('رقم قسم غلط أو متكرر'); seen.add(c.id);
    const ar = str(c.ar, 30); if (!ar) fail('كل قسم محتاج اسم');
    return { id: c.id, ar, en: str(c.en, 30) || ar, corner: [3, 4, 5, 6].includes(+c.corner) ? +c.corner : 6 };
  });
  if (!Array.isArray(x.products) || x.products.length > 200) fail('أقصى عدد 200 منتج');
  const ids = new Set();
  const products = x.products.map(p => {
    if (!okId(p?.id) || ids.has(p.id)) fail('رقم منتج غلط أو متكرر'); ids.add(p.id);
    if (!seen.has(p.cat)) fail('فيه منتج من غير قسم');
    const name = str(p.ar?.[0], 60), price = Number(p.price); if (!name) fail('كل منتج محتاج اسم');
    if (!Number.isFinite(price) || price < 0 || price > 100000) fail(`سعر غلط: ${name}`);
    const desc = str(p.ar?.[1], 200);
    return { id: p.id, cat: p.cat, price: Math.round(price * 100) / 100, ar: [name, desc], en: [str(p.en?.[0], 60) || name, str(p.en?.[1], 200) || desc], img: /^[a-f0-9]{32}$/.test(p.img) ? p.img : '', hidden: !!p.hidden, soldout: !!p.soldout };
  });
  const s = x.settings || {};
  return {
    cats, products,
    settings: {
      whatsapp: str(s.whatsapp, 20).replace(/\D/g, ''), currency: { ar: str(s.currency?.ar, 8) || 'ج.م', en: str(s.currency?.en, 8) || 'EGP' },
      areas: both(s.areas, 200), fee: both(s.fee, 100), hours: both(s.hours, 100), notice: both(s.notice, 100), payment: both(s.payment, 150),
      instagram: str(s.instagram, 30).replace(/[^\w.]/g, ''), announce: both(s.announce, 140), accepting: s.accepting !== false, closedMsg: both(s.closedMsg, 140),
    },
  };
}

export const COLORS = ['cocoa', 'cream', 'butter', 'berry', 'paper', 'ink', 'wall', 'wood'];
export const SIGNS = ['cookies', 'oriental', 'kitchen', 'pastries', 'desserts', 'pay', 'board'];
export const SECTIONS = ['street', 'cookie', 'sharqi', 'oven', 'cake', 'pay'];
const hex = v => (typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v) ? v.toLowerCase() : undefined);

// ملف الهوية: أي حاجة مش مكتوبة فيه بتفضل على الأصل
export function cleanTheme(x) {
  if (!x || typeof x !== 'object' || x.format !== 'bascota-theme' || x.version !== 1) fail('ده مش ملف هوية بسكوتة (format: bascota-theme, version: 1)');
  const out = { format: 'bascota-theme', version: 1 };
  const name = both(x.name, 24); if (name.ar || name.en) out.name = { ar: name.ar || name.en, en: name.en || name.ar };
  if (x.logo) { if (typeof x.logo !== 'string' || x.logo.length > 500000 || !/^data:image\/(png|webp|jpeg);base64,[A-Za-z0-9+/=]+$/.test(x.logo)) fail('اللوجو لازم صورة PNG أو WEBP أو JPG جوه الملف، وحجمها أقل من 350 كيلو'); out.logo = x.logo; }
  out.colors = {}; for (const k of COLORS) if (x.colors?.[k] !== undefined) out.colors[k] = hex(x.colors[k]) || fail(`لون غلط: ${k}`);
  if (x.floors !== undefined) { if (!Array.isArray(x.floors) || x.floors.length !== 8 || !x.floors.every(hex)) fail('floors لازم 8 ألوان'); out.floors = x.floors.map(hex); }
  out.signs = {}; for (const k of SIGNS) { const v = both(x.signs?.[k], 24); if (v.ar || v.en) out.signs[k] = v; }
  out.sections = {}; for (const k of SECTIONS) { const v = x.sections?.[k]; if (v && ['ar', 'en'].every(l => Array.isArray(v[l]) && v[l].length === 3)) out.sections[k] = { ar: v.ar.map((t, i) => str(t, [30, 30, 140][i])), en: v.en.map((t, i) => str(t, [30, 30, 140][i])) }; }
  return out;
}
