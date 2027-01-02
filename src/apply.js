// تطبيق بيانات المتجر وملف الهوية على بيانات الموقع
import { BRAND } from './brand.js';
import { P, CATS, ROOM_CATS, CUR, BIZ, SHOP, NODES, T, setWhatsapp } from './data.js';
import { PHOTO } from './photos.js';
import logoUrl from './logo.webp';
import { cleanStore, cleanTheme } from './schema.js';

function applyTheme(raw) {
  const th = cleanTheme(raw);
  if (th.name) { BRAND.name = th.name; T.ar.brand = th.name.ar; T.en.brand = th.name.en; T.ar.hello = `طلب جديد من موقع ${th.name.ar}`; T.en.hello = `New order from the ${th.name.en} site`; document.title = `${th.name.ar} ${th.name.en}`; }
  if (th.logo) BRAND.logo = th.logo;
  Object.assign(BRAND.colors, th.colors); Object.assign(BRAND.signs, th.signs);
  if (th.floors) BRAND.floors = th.floors;
  for (const n of NODES) if (th.sections[n.id]) { n.ar = th.sections[n.id].ar; n.en = th.sections[n.id].en; }
}

function applyStore(raw) {
  const s = cleanStore(raw), set = s.settings;
  CATS.splice(0, CATS.length, ...s.cats.map(({ id, ar, en }) => ({ id, ar, en })));
  for (const k of Object.keys(ROOM_CATS)) delete ROOM_CATS[k];
  for (const c of s.cats) (ROOM_CATS[c.corner] ||= []).push(c.id);
  for (const k of Object.keys(P)) delete P[k];
  for (const p of s.products) {
    if (p.hidden) continue;
    P[p.id] = { c: p.cat, e: p.price, ar: p.ar, en: p.en, out: p.soldout };
    if (p.img) PHOTO[p.id] = '/api/img/' + p.img; else if (!PHOTO[p.id]) PHOTO[p.id] = BRAND.logo || logoUrl;
  }
  setWhatsapp(set.whatsapp); Object.assign(CUR, set.currency);
  for (const k of ['areas', 'fee', 'hours', 'notice', 'payment']) BIZ[k] = set[k];
  BIZ.instagram = set.instagram; Object.assign(SHOP, { announce: set.announce, accepting: set.accepting, closedMsg: set.closedMsg });
}

export function apply(cfg) {
  if (cfg.theme) try { applyTheme(cfg.theme); } catch (e) { console.error(e); }
  if (cfg.store) applyStore(cfg.store);
}
