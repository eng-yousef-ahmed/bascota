import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildScene, logo } from './scene.js';
import { P, NODES, FX, NODE_FX, T, CUR, WHATSAPP, CATS, ROOM_CATS, SHOP } from './data.js';
import { BRAND } from './brand.js';
import { PHOTO } from './photos.js';
import makePost from './post.js';
import makeServices, { serviceTitle } from './services.js';
import { X, matches, helper } from './extras.js';

const $ = s => document.querySelector(s), clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t, smooth = t => t * t * (3 - 2 * t);
const reduce = matchMedia('(prefers-reduced-motion:reduce)').matches;
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('bascota.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('bascota.' + k, JSON.stringify(v)); } catch {} } };
let lang = store.get('lang', 'ar') === 'en' ? 'en' : 'ar';
const t = () => T[lang];

/* ---------- 3D ---------- */
const cv = $('#cv');
let renderer, scene, camera, S, sun, hemi, post = null, dirty = true;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
// [position, yaw, pitch, vertical fov]
const look3 = (p, q) => { const d = q.clone().sub(p); return [p, Math.atan2(-d.x, -d.z), Math.atan2(d.y, Math.hypot(d.x, d.z))]; };
const K = [
  { s: 0, ...pose(V(0, 30, 2.01), V(0, 0, 2), 34) },
  { s: 1, ...pose(V(0, 17.5, 20), V(0, 0, 1.2), 36) },
  { s: 2, ...pose(V(0, 2.9, 15.6), V(0, 2.25, 6), 44) },
  { s: 2.5, ...pose(V(0, 2.7, 8), V(1.6, 1.6, 3), 52) },
  { s: 3, ...pose(V(.3, 3.1, 3.3), V(7.6, 1.35, 2.9), 54) },
  { s: 4, ...pose(V(-.3, 3.1, 3.3), V(-7.6, 1.35, 2.9), 54) },
  { s: 5, ...pose(V(-4, 3.3, 1.5), V(-4.2, 1.1, -4.6), 54) },
  { s: 5.5, ...pose(V(0, 3.4, 1.3), V(0, 1.2, -4.6), 56) },
  { s: 6, ...pose(V(4, 3.3, 1.5), V(4.1, 1.2, -4.8), 54) },
  { s: 7, ...pose(V(2.3, 3.1, 1.5), V(5.6, 1.0, 5.0), 52) },
];
function pose(p, q, fov) { const [, yaw, pitch] = look3(p, q); return { p, q, yaw, pitch, fov }; }
function camAt(s) {
  let i = 0; while (i < K.length - 2 && K[i + 1].s <= s) i++;
  const a = K[i], b = K[i + 1], u = clamp((s - a.s) / (b.s - a.s)), e = smooth(u);
  return { p: a.p.clone().lerp(b.p, e), q: a.q.clone().lerp(b.q, e), yaw: a.yaw + Math.atan2(Math.sin(b.yaw - a.yaw), Math.cos(b.yaw - a.yaw)) * e, pitch: mix(a.pitch, b.pitch, e), fov: mix(a.fov, b.fov, e) };
}

/* ---------- state ---------- */
let pos = 1, tw = null, vel = 0, W = 1, H = 1;
const look = { x: 0, y: 0, tx: 0, ty: 0 }, mouse = { x: 0, y: 0 }, keys = {};
const on = {}, val = {}; FX.forEach(f => { on[f.id] = true; val[f.id] = 1; });
const near = () => Math.round(pos);
const settled = () => !tw && Math.abs(vel) < .01 && Math.abs(pos - near()) < .002;

function size() {
  W = innerWidth; H = innerHeight; if (!renderer) return;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, Math.min(W, H) < 700 ? 1.75 : 2)); renderer.setSize(W, H, false); post?.size(W, H, Math.min(renderer.getPixelRatio(), 1.5)); S?.placeRider(W / H < .85); dirty = true;
}
function placeCamera() {
  const c = camAt(pos), asp = W / H, over = clamp(2 - pos);
  camera.aspect = asp;
  // tall screens: overview backs away to fit the house, rooms widen the lens
  let fov = c.fov; const p = c.p;
  if (asp < 1.5) {
    const need = Math.max(1, (pos < 2 ? 1.5 : 1.25) / asp);
    fov = 2 * Math.atan(Math.tan(c.fov * Math.PI / 360) * mix(Math.min(need, 1.75), 1, over)) * 180 / Math.PI;
    p.sub(c.q).multiplyScalar(mix(1, Math.max(1, 1.22 / asp), over)).add(c.q);
  }
  camera.fov = Math.min(fov, 84);
  if (pos < 1.99) { // overview: drag orbits the house
    const d = p.clone().sub(c.q), sph = new THREE.Spherical().setFromVector3(d);
    sph.theta += look.x * over; sph.phi = clamp(sph.phi + look.y * over, .02, 1.3);
    camera.position.setFromSpherical(sph).add(c.q);
    camera.lookAt(c.q);
    if (pos > 1) { const free = camera.quaternion.clone(); camera.rotation.set(c.pitch, c.yaw, 0, 'YXZ'); camera.quaternion.slerp(free, over); }
  } else { camera.position.copy(p); camera.rotation.set(clamp(c.pitch + look.y, -1.2, .5), c.yaw + look.x, 0, 'YXZ'); }
  // shift the picture so the headline does not sit on the house
  if (W > 820 && pos < 2) camera.setViewOffset(W, H, (lang === 'ar' ? 1 : -1) * W * .07 * over, -H * .02, W, H); else camera.clearViewOffset();
  camera.updateProjectionMatrix();
}

const day = new THREE.Color(0xefe3cd), night = new THREE.Color(0x1d1a2b), sky = new THREE.Color();
function applyFx(shadows = true) {
  const L = val.light;
  sky.copy(night).lerp(day, L); scene.background = sky;
  hemi.intensity = mix(.28, .42, L); scene.environmentIntensity = mix(.07, .3, L); hemi.color.set(0x8f9bd0).lerp(new THREE.Color(0xfff4e0), L);
  sun.intensity = mix(.3, 2.0, L); sun.color.set(0x8ea4e8).lerp(new THREE.Color(0xffedd0), L);
  for (const n of S.neon) { const m = n.m; if (n.map) { m.emissive.set(0xffffff); m.emissiveMap = m.map; m.emissiveIntensity = val.neon * mix(.75, .2, L); } else m.emissiveIntensity = n.i * val.neon; if (!n.map) m.color.set(val.neon > .5 ? 0xffc0a0 : 0x8a6a66); }
  for (const b of S.bulbs) b.m.emissiveIntensity = b.i * (b.always ? 1 : val.lamp);
  for (const p of S.points) p.l.intensity = p.i * (p.kind === 'oven' ? mix(1.4, .5, L) : val[p.kind] * mix(1.6, .35, L));
  // shelves empty out when the batch is gone
  S.stock.visible = val.shelf > .02; S.tags.group.visible = val.shelf > .5; S.stock.children.forEach((g, i) => g.scale.setScalar(Math.max(.001, smooth(clamp(val.shelf * 1.6 - (i % 5) * .12)))));
  // shutter rolls up into the lintel
  const open = smooth(val.door); S.slats.forEach((sl, i) => { const y = .12 + i * .225, top = mix(2.95, 1.0, clamp(Math.abs(pos - 2))); const ny = y + open * top; sl.position.y = Math.min(ny, top); sl.visible = ny <= top + .12; });
  const f = smooth(clamp(1 - Math.abs(pos - 2) * 1.9)); S.facade.visible = f > .01; S.facade.scale.y = Math.max(.001, f);
  if (shadows) renderer.shadowMap.needsUpdate = true;
}

/* ---------- moving ---------- */
function go(n) {
  n = clamp(n, 0, 7); closePins(); openBox(false);
  if (tw ? tw.to === n : Math.abs(pos - n) < .002) return;
  const d = Math.abs(n - pos);
  tw = { from: pos, to: n, t: 0, d: reduce ? .01 : Math.min(4.2, .8 + d * .75) }; vel = 0; look.tx = look.ty = 0;
  if (n >= 3 && pos < 3) set('door', true);
}
let wheelT = 0;
function step(dt) {
  const walk = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0), turn = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
  if (turn) { look.tx -= turn * dt * 1.1; dirty = true; }
  const was = pos;
  wheelT = Math.max(0, wheelT - dt);
  if (tw) { tw.t = Math.min(1, tw.t + dt / tw.d); const u = tw.t; pos = mix(tw.from, tw.to, u < .5 ? mix(2 * u * u, smooth(u), .5) : mix(1 - 2 * (1 - u) ** 2, smooth(u), .5)); if (u >= 1) { pos = tw.to; tw = null; } }
  else {
    if (walk && pos >= 1) vel = mix(vel, walk * .65, Math.min(1, dt * 6)); else if (!wheelT) vel *= Math.exp(-dt * 5);
    if (Math.abs(vel) > .02) { pos = clamp(pos + vel * dt, 1, 7); look.tx *= Math.exp(-dt * 3); look.ty *= Math.exp(-dt * 3); if (was < 2.5 && pos >= 2.5) set('door', true); }
    else { vel = 0; if (!walk && !wheelT && Math.abs(pos - near()) > .002) { const d = near() - pos; pos += d * Math.min(1, dt * 4); if (Math.abs(near() - pos) < .002) pos = near(); } }
  }
  let fxMoving = false;
  for (const f of FX) { const g = on[f.id] ? 1 : 0, o = val[f.id]; if (o !== g) { val[f.id] = Math.abs(g - o) < .004 || reduce ? g : o + (g - o) * Math.min(1, dt * 5); fxMoving = true; } }
  const calm = settled() && !reduce && pos < 2.5, px = calm ? mouse.x * .03 : 0, py = calm ? mouse.y * .02 : 0;
  look.tx = clamp(look.tx, pos < 1.5 ? -1.1 : -.8, pos < 1.5 ? 1.1 : .8); look.ty = clamp(look.ty, -.45, .45);
  const k = Math.min(1, dt * 9), ox = look.x, oy = look.y; look.x += (look.tx + px - look.x) * k; look.y += (look.ty + py - look.y) * k;
  if (Math.abs(look.x - ox) + Math.abs(look.y - oy) > 2e-5 || pos !== was) dirty = true;
  if (fxMoving || pos !== was) { applyFx(fxMoving || pos < 3 || was < 3); dirty = true; }
}

/* ---------- pins ---------- */
const to = (i, x, y, z) => ({ to: i, at: V(x, y, z) });
const it = (id, x, y, z) => ({ id, at: V(x, y, z) });
const PINS = [
  [to(2, 0, 0, 7.4), to(3, 4.4, 1, 3), to(4, -4.4, 1, 3), to(5, -4.2, 1, -3.2), to(6, 4.2, 1, -3.2)],
  [to(2, 0, .6, 7), to(3, 5.4, 1.5, 3), to(4, -5.4, 1.5, 3), to(5, -4.8, 2.2, -4.6), to(6, 4, 2.2, -4)],
  [to(3, 0, 1.5, 6.1)],
  [it('butter', 7.6, 1.95, 2.55), it('choc', 3.6, 1.15, 2.6), it('butter', 4.95, 1.1, 2.6), it('choc', 7.6, 1.1, 4.2), to(4, .5, 1.9, -0.6)],
  [it('maamoul', -7.6, 1.85, 4.95), it('maamoulg', -7.6, 1.85, 3.65), it('kunafa', -5.8, 1.2, 2.5), it('basbousa', -4.6, 1.2, 2.5), it('baklava', -3.4, 1.2, 2.5), to(5, -2.4, 1.6, .2)],
  [it('cinnamon', -2.2, 1.55, -5.1), it('donut', -2.2, 1.05, -5.1), it('croissant', -2.2, .55, -5.1), it('fiteer', -4.7, 1.1, -2.4), to(6, -.2, 1.5, -2.2)],
  [it('choccake', 2.2, 1.55, -4.6), it('cheesecake', 4, 2.0, -4.3), it('pound', 5.8, 1.55, -4.6), it('muffin', 5.5, 2.0, -5.7), it('waffle', 3.4, 1.25, -2.3), it('brownie', 4.6, 1.25, -2.3), to(3, 6.6, 1.5, .1), to(7, 6.9, 1.2, -.4)],
  [{ pay: true, at: V(5.05, 1.6, 4.75) }, to(3, 6.9, 1.5, 2.6)],
];
const pinsEl = $('#pins'); const all = [];
PINS.forEach((list, n) => list.filter(p => !p.id || P[p.id]).forEach(p => {
  const e = document.createElement('div'); e.className = 'pin off'; p.el = e; p.n = n; pinsEl.append(e); all.push(p);
}));
const money = n => lang === 'ar' ? `${n.toLocaleString('ar-EG')} ${CUR.ar}` : `${CUR.en} ${n}`;
const num = n => lang === 'ar' ? n.toLocaleString('ar-EG') : String(n);
function pinsText() {
  for (const p of all) {
    if (p.to !== undefined) { p.el.innerHTML = `<button class="tag l">${NODES[p.to][lang][0]}</button>`; p.el.firstChild.onclick = () => go(p.to); continue; }
    if (p.pay) { p.el.innerHTML = `<button class="tag l">${t().pay}</button>`; p.el.firstChild.onclick = () => openBox(true); continue; }
    const [name, desc] = P[p.id][lang];
    p.el.innerHTML = `<button class="dot" aria-label="${name}" aria-expanded="false"></button><div class="card pop"><img src="${PHOTO[p.id]}" alt=""><h3 class="d">${name}</h3><p>${desc}</p><div class="row"><b>${money(P[p.id].e)}</b><button class="cta l" ${on.shelf && !P[p.id].out ? '' : 'disabled'}>${addLabel(p.id)}</button></div></div>`;
    p.el.firstChild.onclick = () => { const o = p.el.classList.contains('open'); closePins(); if (!o) { p.el.classList.add('open'); p.el.firstChild.setAttribute('aria-expanded', 'true'); } dirty = true; };
    const c = p.el.querySelector('.cta');
    c.onclick = () => addTo(p.id, c);
  }
}
/* ---------- menu, room photos, product sheet ---------- */
const menu = $('#menu'), grid = $('#grid'), tabs = $('#tabs'), rail = $('#rail'), sheet = $('#sheet');
let cat = 'all', opener = null, railFor = '', query = '';
const favs = new Set((Array.isArray(store.get('favs', [])) ? store.get('favs', []) : []).filter(id => Object.hasOwn(P, id)));
const svc = $('#svc'), services = makeServices(svc);
function openServices(o) {
  if (o) { opener = document.activeElement; closePins(); openBox(false); services.draw(lang); svc.hidden = false; svc.scrollTop = 0; $('#svcx').focus(); }
  else { svc.hidden = true; opener?.focus?.(); dirty = true; }
  document.body.classList.toggle('inmenu', o);
}
$('#svcbtn').onclick = () => openServices(true);
$('#svcx').onclick = () => openServices(false);
const overlay = () => !menu.hidden || !svc.hidden;
const addLabel = id => P[id].out ? t().out : on.shelf ? t().add : t().soon;
// صورة المنتج بتطير للسلة
function fly(id, from) {
  const target = !menu.hidden ? $('#menubox') : $('#boxbtn'), a = from.getBoundingClientRect(), b = target.getBoundingClientRect();
  const note = $('#toast'); note.textContent = `✓ ${P[id][lang][0]} ${t().added1}`; note.hidden = false; clearTimeout(note.timer); note.timer = setTimeout(() => note.hidden = true, 1800);
  if (reduce || !a.width) return;
  const im = document.createElement('img'); im.src = PHOTO[id]; im.alt = ''; im.className = 'fly'; im.style.left = `${a.left + a.width / 2 - 32}px`; im.style.top = `${a.top + a.height / 2 - 32}px`; document.body.append(im);
  const dx = b.left + b.width / 2 - a.left - a.width / 2, dy = b.top + b.height / 2 - a.top - a.height / 2;
  im.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${dx * .5}px,${dy * .5 - 90}px) scale(.9)`, opacity: 1, offset: .5 }, { transform: `translate(${dx}px,${dy}px) scale(.2)`, opacity: .4 }], { duration: 750, easing: 'ease-in-out' }).onfinish = () => im.remove();
}
function addTo(id, btn) {
  if (!P[id] || P[id].out) return;
  fly(id, btn);
  cart[id] = Math.min(99, (cart[id] || 0) + 1); cartUI(); const k = $('#cnt'); k.classList.remove('hit'); void k.offsetWidth; k.classList.add('hit');
  btn.textContent = t().added; setTimeout(() => btn.textContent = addLabel(id), 900);
}
const card = id => { const [name, desc] = P[id][lang]; return `<article class="item"><button class="pic" data-see="${id}" aria-label="${name}"><img src="${PHOTO[id]}" alt="${name}" loading="lazy" decoding="async"></button><div class="txt"><h3>${name}</h3><p>${desc}</p><div class="row"><b>${money(P[id].e)}</b><span class="acts"><button class="ico" data-fav="${id}" aria-pressed="${favs.has(id)}" aria-label="${X[lang].fav}">♥</button><button class="ico" data-share="${id}" aria-label="${X[lang].share}">↗</button><button class="cta l" data-add="${id}" ${on.shelf && !P[id].out ? '' : 'disabled'}>${addLabel(id)}</button></span></div></div></article>`; };
function drawMenu() {
  const s = t(); $('#menut').textContent = s.menu; $('#mnote').textContent = s.sample; $('#menux').setAttribute('aria-label', s.close);
  const x = X[lang], q = $('#q'); q.placeholder = x.search; q.setAttribute('aria-label', x.search); $('#helpbtn').textContent = x.help;
  tabs.innerHTML = [{ id: 'all', ar: s.all, en: s.all }, ...CATS, { id: 'favs', ar: x.favs, en: x.favs }].map(c => `<button data-cat="${c.id}" aria-pressed="${c.id === cat}">${c[lang]}</button>`).join('');
  const list = Object.keys(P).filter(id => (cat === 'all' || (cat === 'favs' ? favs.has(id) : P[id].c === cat)) && matches(id, query));
  grid.innerHTML = list.map(card).join('') || `<p class="empty">${cat === 'favs' && !query ? x.nofav : x.noresult}</p>`;
}
function openMenu(o, c = 'all') {
  if (o) { opener = document.activeElement; cat = c; query = ''; $('#q').value = ''; closePins(); openBox(false); drawMenu(); menu.hidden = false; menu.scrollTop = 0; $('#menux').focus(); }
  else { menu.hidden = true; opener?.focus?.(); dirty = true; }
  document.body.classList.toggle('inmenu', o);
}
function openSheet(id) {
  if (!id) { sheet.hidden = true; return; }
  sheet.innerHTML = `<div class="inner"><button class="x" aria-label="${t().close}">×</button>${card(id)}</div>`; sheet.hidden = false; sheet.querySelector('.x').focus();
}
function fillRail(r) {
  const cats = ROOM_CATS[r] || [], key = cats.join() + lang;
  if (key === railFor) return; railFor = key;
  rail.innerHTML = Object.keys(P).filter(id => cats.includes(P[id].c)).map(id => `<button class="card" data-see="${id}"><img src="${PHOTO[id]}" alt=""><span>${P[id][lang][0]}</span><b>${money(P[id].e)}</b></button>`).join('');
  rail.hidden = !cats.length; rail.scrollTop = 0; rail.scrollLeft = 0; document.body.classList.toggle('hasrail', !!cats.length);
}
$('#q').oninput = e => { query = e.target.value; if (query) cat = 'all'; drawMenu(); };
const pop = $('#helper');
const openHelper = () => helper(pop, { lang: () => lang, money, addAll: ids => { if (!on.shelf) set('shelf', true); for (const id of ids.filter(k => P[k] && !P[k].out)) cart[id] = Math.min(99, (cart[id] || 0) + 1); cartUI(); if (!menu.hidden) openMenu(false); if (!svc.hidden) openServices(false); openBox(true); } });
$('#helpbtn').onclick = openHelper; $('#svchelp').onclick = openHelper;
pop.onclick = e => { if (e.target === pop || e.target.closest('.x')) pop.hidden = true; };
async function share(id, btn) {
  const url = `${location.protocol === 'https:' && !/claude/.test(location.host) ? location.origin : 'https://bascota.netlify.app'}/#p-${id}`, data = { title: BRAND.name.en, text: P[id][lang][0], url };
  try { if (navigator.share) { await navigator.share(data); return; } } catch (e) { if (e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(url); btn.textContent = '✓'; btn.title = X[lang].linked; setTimeout(() => btn.textContent = '↗', 1200); } catch {}
}
const fromHash = () => { const id = location.hash.startsWith('#p-') ? location.hash.slice(3) : ''; if (Object.hasOwn(P, id)) openSheet(id); };
addEventListener('hashchange', fromHash);
document.addEventListener('click', e => {
  const f = e.target.closest('[data-fav]'), sh = e.target.closest('[data-share]');
  if (f) { const id = f.dataset.fav; favs.has(id) ? favs.delete(id) : favs.add(id); store.set('favs', [...favs]); document.querySelectorAll(`[data-fav="${id}"]`).forEach(b => b.setAttribute('aria-pressed', favs.has(id))); if (cat === 'favs' && !menu.hidden) drawMenu(); return; }
  if (sh) { share(sh.dataset.share, sh); return; }
  const a = e.target.closest('[data-add]'), v = e.target.closest('[data-see]'), c = e.target.closest('[data-cat]');
  if (a) addTo(a.dataset.add, a); else if (v) openSheet(v.dataset.see); else if (c) { cat = c.dataset.cat; drawMenu(); menu.scrollTop = 0; }
});
sheet.onclick = e => { if (e.target === sheet || e.target.closest('.x')) openSheet(null); };
$('#menubtn').onclick = () => openMenu(true);
$('#menux').onclick = () => openMenu(false);
$('#menubox').onclick = () => openBox(true);
$('#next').onclick = () => { const r = tw ? tw.to : near(); r >= 7 ? openBox(true) : go(r + 1); };
$('#headmenu').onclick = () => { const r = tw ? tw.to : near(), c = ROOM_CATS[r]; openMenu(true, c?.length === 1 ? c[0] : 'all'); };

function closePins() { document.querySelectorAll('.pin.open').forEach(p => { p.classList.remove('open'); p.firstChild.setAttribute('aria-expanded', 'false'); }); }
const tmp = V(0, 0, 0);
function placePins() {
  const n = settled() ? near() : -1;
  for (const p of all) {
    let show = p.n === n, x, y;
    if (show) { tmp.copy(p.at).project(camera); x = (tmp.x * .5 + .5) * W; y = (.5 - tmp.y * .5) * H; show = tmp.z < 1 && x > 24 && x < W - 24 && y > 70 && y < H - (W < 821 && ROOM_CATS[n] ? 250 : 100); }
    p.el.classList.toggle('off', !show); if (!show) { p.el.classList.remove('open'); continue; }
    p.el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
    if (p.to === undefined && !p.pay) { const pw = Math.min(290, W - 24); const left = clamp(x - pw / 2, 12, W - pw - 12); const pop = p.el.lastChild; pop.style.left = (left - x) + 'px'; pop.style.width = pw + 'px'; p.el.classList.toggle('down', y < H * .45); }
  }
}

/* ---------- interface ---------- */
const chips = $('#chips'), panel = $('#panel'), head = $('#head'), hint = $('#hint'), map = $('#map');
NODES.forEach((n, i) => { if (i < 2) return; const b = document.createElement('button'); b.onclick = () => go(i); n.chip = b; chips.append(b); });
FX.forEach(f => { const b = document.createElement('button'); b.setAttribute('role', 'switch'); b.onclick = () => set(f.id, !on[f.id]); f.el = b; panel.append(b); });
function set(id, v) { if (on[id] === v) return; on[id] = v; FX.find(f => f.id === id).el.setAttribute('aria-checked', v); document.body.classList.toggle('night', !on.light); if (id === 'shelf') { closePins(); pinsText(); if (!menu.hidden) drawMenu(); } dirty = true; }
let lastRoom = 2;
document.querySelectorAll('.modes button').forEach(b => b.onclick = () => { const m = b.dataset.m; if (m === 'walk') { if (near() < 2 || (tw && tw.to < 2)) go(lastRoom); } else go(+m); });
$('#logo').onclick = e => { e.preventDefault(); go(1); };

// minimap: x -8..8, z -6..8
const mx = x => (x + 8) / 16 * 280 + 10, mz = z => (z + 6) / 14 * 190 + 5;
function drawMap() {
  const room = (i, x, z, c) => `<rect x="${mx(x)}" y="${mz(z)}" width="138" height="79" rx="5" fill="${c}"/><text x="${mx(x) + 70}" y="${mz(z) + 45}" text-anchor="middle">${NODES[i][lang][0]}</text>`;
  map.innerHTML = `<svg viewBox="0 0 300 200">${room(5, -8, -6, '#cfe0d8')}${room(6, 0, -6, '#f6cdd1')}${room(4, -8, 0, '#efc9a6')}${room(3, 0, 0, '#ffe2a0')}<text x="60" y="190" text-anchor="middle">${NODES[2][lang][0]}</text><g id="me"><path d="M0 0 L-22 -40 A46 46 0 0 1 22 -40Z" fill="${BRAND.colors.cocoa}" opacity=".22"/><circle r="8" fill="${BRAND.colors.cocoa}" stroke="${BRAND.colors.butter}" stroke-width="3.5"/></g></svg>`;
}
map.onclick = () => go(0);
function placeMap() { const me = $('#me'); if (me) me.setAttribute('transform', `translate(${mx(clamp(camera.position.x, -8, 8)).toFixed(1)} ${clamp(mz(camera.position.z), 8, 184).toFixed(1)}) rotate(${(-camera.rotation.y * 180 / Math.PI).toFixed(1)})`); }

let headNow = -1, hinted = 0, hintNow;
function ui() {
  const r = tw ? tw.to : near(), n = NODES[r];
  document.body.classList.toggle('walk', pos > 1.4);
  if (r !== headNow) {
    fillRail(r);
    headNow = r; head.classList.remove('sw'); void head.offsetWidth; head.firstElementChild.textContent = n[lang][1]; head.querySelector('p').textContent = n[lang][2]; head.classList.add('sw');
    $('#next').hidden = r < 2; $('#next').textContent = r >= 7 ? t().pay : `${t().next}: ${NODES[r + 1][lang][0]}`; $('#headmenu').hidden = r === 7 || (r === 2 && W < 821);
    if (r > 1) lastRoom = r; NODES.forEach((N, i) => N.chip && N.chip.setAttribute('aria-current', i === r));
    if (W < 821 && n.chip) n.chip.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
    document.querySelectorAll('.modes button').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === 'walk' ? r > 1 : +b.dataset.m === r));
    FX.forEach(f => f.el.hidden = !NODE_FX[r].includes(f.id)); head.style.setProperty('--n', NODE_FX[r].length); panel.hidden = !NODE_FX[r].length;
  }
  const h = r > 1 && hinted < 3 ? (W < 821 ? t().hintTouch : t().hintKey) : '';
  if (h !== hintNow) { hintNow = h; hint.hidden = !h; hint.textContent = h; }
}

/* ---------- order ---------- */
const box = $('#box'), bb = $('#boxbtn');
const cart = {}; for (const [k, q] of Object.entries(store.get('cart', {}))) if (Object.hasOwn(P, k) && !P[k].out && q > 0) cart[k] = Math.min(99, q | 0);
const form = { name: '', phone: '', how: 'pick', addr: '', date: '', notes: '', gift: false, to: '', card: '' };
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const orderNo = 'BS-' + Date.now().toString(36).slice(-5).toUpperCase();
const remember = () => store.set('last', cart);
const lastOrder = () => Object.entries(store.get('last', {}) || {}).filter(([k, q]) => Object.hasOwn(P, k) && !P[k].out && q > 0);
const ids = () => Object.keys(cart).filter(k => cart[k] > 0);
const total = () => ids().reduce((a, k) => a + cart[k] * P[k].e, 0);
function orderText() {
  const s = t();
  return [s.hello, `${s.orderNo}: ${orderNo}`, '', ...ids().map(k => `• ${P[k][lang][0]} × ${num(cart[k])} = ${money(cart[k] * P[k].e)}`), `${s.total}: ${money(total())}`, '', `${s.name}: ${form.name}`, `${s.phone}: ${form.phone}`, `${s.how}: ${form.how === 'pick' ? s.pick : s.deliver}`, ...(form.how === 'deliver' && form.addr ? [`${s.addr}: ${form.addr}`] : []), ...(form.date ? [`${s.date}: ${form.date}`] : []), ...(form.notes ? [`${s.notes}: ${form.notes}`] : []), ...(form.gift ? [`${X[lang].giftLine}: ${form.to}`, ...(form.card ? [`${X[lang].card}: ${form.card}`] : [])] : [])].join('\n');
}
const note = () => !SHOP.accepting ? SHOP.closedMsg[lang] || t().closed : WHATSAPP ? '' : t().nonum;
function cartUI() {
  store.set('cart', cart);
  const s = t(), K = ids(), q = K.reduce((a, k) => a + cart[k], 0); $('#cnt').textContent = num(q); $('#menubox b').textContent = num(q); $('#menubox span').textContent = s.cart;
  const x = `<button class="x" id="x" aria-label="${s.close}">×</button>`;
  if (!K.length) { box.innerHTML = `${x}<h2 class="d">${s.empty}</h2><p>${s.emptyP}</p><button class="cta l wide" id="toc">${s.go}</button>${lastOrder().length ? `<button class="ghost l wide" id="again">${s.again}</button>` : ''}`; $('#toc').onclick = () => go(3); const a = $('#again'); if (a) a.onclick = () => { for (const [k, q] of lastOrder()) cart[k] = Math.min(99, q | 0); cartUI(); }; }
  else {
    const d = new Date(Date.now() + 864e5), min = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const inp = (id, label, type = 'text', extra = '') => `<label for="f-${id}">${label}<input id="f-${id}" type="${type}" value="${esc(form[id])}" ${extra}></label>`;
    box.innerHTML = `${x}<h2 class="d">${s.cart}</h2><ul>${K.map(k => `<li><span>${P[k][lang][0]}</span><span class="qty"><button data-k="${k}" data-d="-1" aria-label="${s.less}">−</button>${num(cart[k])}<button data-k="${k}" data-d="1" aria-label="${s.more}">+</button></span><span>${money(cart[k] * P[k].e)}</span></li>`).join('')}</ul><div class="tot"><span>${s.total}</span><span>${money(total())}</span></div><small>${s.sample}</small>
    <form id="f" novalidate>${inp('name', s.name, 'text', 'autocomplete="name" maxlength="60"')}${inp('phone', s.phone, 'tel', 'autocomplete="tel" dir="ltr" maxlength="20"')}
    <label for="f-how">${s.how}<select id="f-how"><option value="pick">${s.pick}</option><option value="deliver" ${form.how === 'deliver' ? 'selected' : ''}>${s.deliver}</option></select></label>
    ${inp('addr', s.addr, 'text', 'maxlength="200"')}${inp('date', s.date, 'date', `min="${min}"`)}${inp('notes', s.notes, 'text', 'maxlength="300"')}
    <label class="check" for="f-gift"><input id="f-gift" type="checkbox" ${form.gift ? 'checked' : ''}>${X[lang].gift}</label>
    ${inp('to', X[lang].to, 'text', 'maxlength="60"')}${inp('card', X[lang].card, 'text', 'maxlength="150"')}
    <a class="cta l wide" id="send" target="_blank" rel="noopener">${s.send}</a><button type="button" class="ghost l wide" id="copy">${s.copy}</button><p id="msg" role="status">${note()}</p><textarea id="raw" readonly rows="7" hidden></textarea></form>`;
    const send = $('#send'), msg = $('#msg'), ok = () => form.name.trim() && form.phone.trim();
    const sync = () => { $('#f-addr').parentElement.hidden = form.how !== 'deliver'; $('#f-to').parentElement.hidden = $('#f-card').parentElement.hidden = !form.gift; if (SHOP.accepting) send.href = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(orderText())}`; send.classList.toggle('off', !SHOP.accepting); $('#copy').disabled = !SHOP.accepting; };
    $('#f').oninput = e => { form[e.target.id.slice(2)] = e.target.type === 'checkbox' ? e.target.checked : e.target.value; sync(); msg.textContent = note(); };
    $('#f').onsubmit = e => e.preventDefault();
    send.onclick = e => { if (!ok()) { e.preventDefault(); msg.textContent = s.need; } else remember(); };
    $('#copy').onclick = async () => { if (!ok()) { msg.textContent = s.need; return; } try { await navigator.clipboard.writeText(orderText()); remember(); msg.textContent = s.copied; } catch { const r = $('#raw'); r.hidden = false; r.value = orderText(); r.select(); msg.textContent = s.failed; } };
    sync();
    box.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { cart[b.dataset.k] = Math.min(99, cart[b.dataset.k] + +b.dataset.d); cartUI(); });
  }
  $('#x').onclick = () => openBox(false);
}
function openBox(o) { box.classList.toggle('open', o); box.inert = !o; bb.setAttribute('aria-expanded', o); if (o) { closePins(); cartUI(); } }
bb.onclick = () => openBox(!box.classList.contains('open'));

/* ---------- language ---------- */
function setLang(l) {
  lang = l; store.set('lang', l); const s = t();
  const root = document.documentElement; root.lang = l; root.dir = l === 'ar' ? 'rtl' : 'ltr';
  document.querySelectorAll('.modes button').forEach((b, i) => b.textContent = s.view[i]);
  NODES.forEach(n => n.chip && (n.chip.textContent = n[l][0]));
  FX.forEach(f => { f.el.innerHTML = `<span>${f[l]}</span><i></i>`; f.el.setAttribute('aria-checked', on[f.id]); });
  $('#word').textContent = s.brand; const an = $('#announce'); an.textContent = SHOP.announce[l]; an.hidden = !SHOP.announce[l]; $('#boxt').textContent = s.cart; $('#lang').textContent = l === 'ar' ? 'EN' : 'ع';
  headNow = -1; hintNow = undefined; railFor = ''; $('#menubtn').textContent = s.menu; $('#svcbtn').textContent = serviceTitle(l); $('#svchelp').textContent = X[l].help; if (!svc.hidden) services.draw(l); $('#headmenu').textContent = s.see; openSheet(null); pop.hidden = true; S && writeTags(); pinsText(); drawMap(); drawMenu(); cartUI(); dirty = true;
}
$('#lang').onclick = () => setLang(lang === 'ar' ? 'en' : 'ar');

const writeTags = () => S.tags.write(id => [P[id][lang][0], money(P[id].e)], lang);
// الضغط على بطاقة السعر يفتح المنتج
const ray = new THREE.Raycaster();
function pick(e) {
  if (!S || !S.tags.group.visible) return null;
  ray.setFromCamera({ x: e.clientX / W * 2 - 1, y: 1 - e.clientY / H * 2 }, camera);
  return ray.intersectObjects(S.tags.meshes, false)[0]?.object.userData.id;
}

/* ---------- input ---------- */
let drag = null;
cv.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, lx: look.tx, ly: look.ty, m: 0 }; cv.setPointerCapture(e.pointerId); cv.classList.add('drag'); openBox(false); });
cv.addEventListener('pointermove', e => { mouse.x = e.clientX / W - .5; mouse.y = e.clientY / H - .5; if (!drag) { if (e.pointerType === 'mouse') cv.style.cursor = pick(e) ? 'pointer' : ''; return; } drag.m = Math.max(drag.m, Math.hypot(e.clientX - drag.x, e.clientY - drag.y));
  const dx = (e.clientX - drag.x) / W, dy = (e.clientY - drag.y) / H, k = pos < 1.5 ? -2.2 : 1.5; look.tx = drag.lx + dx * k; look.ty = drag.ly + dy * (pos < 1.5 ? -1 : .9); if (drag.m > 30) hinted = 3; });
const end = e => { if (drag && drag.m < 6) { closePins(); const id = e.type === 'pointerup' && pick(e); if (id) openSheet(id); } drag = null; cv.classList.remove('drag'); };
cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
cv.addEventListener('wheel', e => { e.preventDefault(); if (pos < 1 || (tw && tw.to < 1)) return; tw = null; closePins(); vel = clamp(vel + e.deltaY * .0022, -.8, .8); wheelT = .14; hinted++; }, { passive: false });
addEventListener('keydown', e => {
  if (e.code === 'Escape') { if (!pop.hidden) pop.hidden = true; else if (!sheet.hidden) openSheet(null); else if (box.classList.contains('open')) openBox(false); else if (!menu.hidden) openMenu(false); else if (!svc.hidden) openServices(false); else if ($('.pin.open')) closePins(); else go(1); return; }
  if (overlay() || !sheet.hidden || !pop.hidden || e.metaKey || e.ctrlKey || e.altKey || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
  if (/^(Key[WASD]|Arrow)/.test(e.code)) { e.preventDefault(); if (!keys[e.code]) { keys[e.code] = 1; tw = null; closePins(); hinted++; } }
});
addEventListener('keyup', e => keys[e.code] = 0); addEventListener('blur', () => { for (const k in keys) keys[k] = 0; });
addEventListener('resize', size);

/* ---------- run ---------- */
async function start() {
  for (const i of document.querySelectorAll('.brandimg')) i.src = logo.src;
  try { await logo.decode(); } catch {}
  try { await Promise.all([document.fonts.load('900 100px Archivo'), document.fonts.load('800 60px Alexandria', BRAND.name.ar), document.fonts.load('900 60px Archivo')]); } catch {}
  size(); setLang(lang); openBox(false); fromHash();
  try {
    renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
  } catch { document.body.classList.add('nogl'); $('#veil').classList.add('go'); ui(); return; }
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
  renderer.toneMapping = THREE.NeutralToneMapping;
  scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera(40, 1, .1, 200);
  hemi = new THREE.HemisphereLight(0xfff4e0, 0xb08a68, 1.5); scene.add(hemi);
  sun = new THREE.DirectionalLight(0xffedd0, 2); sun.position.set(-7, 16, 10); sun.castShadow = true;
  const sc = sun.shadow.camera; sc.left = sc.bottom = -15; sc.right = sc.top = 15; sun.shadow.mapSize.setScalar(Math.min(innerWidth, innerHeight) < 700 ? 2048 : 4096); sun.shadow.bias = -.0005; sun.shadow.normalBias = .03; sun.shadow.radius = 4; scene.add(sun);
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; pm.dispose();
  S = buildScene(scene); writeTags();
  // المؤثرات التقيلة للكمبيوتر بس؛ وبتتقفل لوحدها لو الجهاز بطيء
  if (matchMedia('(pointer:fine)').matches && Math.min(innerWidth, innerHeight) >= 600) { try { post = makePost(renderer, scene, camera); } catch {} }
  size(); applyFx();
  let t0 = performance.now();
  let lastLive = 0, slow = 0, seen = 0, alive = !reduce;
  const frame = now => { const raw = (now - t0) / 1000, dt = clamp(raw, 0, .1); t0 = now; step(dt); ui();
    if (overlay()) { requestAnimationFrame(frame); return; }
    if (alive && raw < .5 && ++seen > 20) { slow = mix(slow || raw, raw, .05); if (post && seen > 60 && slow > .04) { post.dispose(); post = null; seen = 20; slow = 0; dirty = true; } else if (seen > 90 && slow > .06) { if (renderer.getPixelRatio() > 1) { renderer.setPixelRatio(1); renderer.setSize(W, H, false); seen = 20; slow = 0; dirty = true; } else alive = false; } }
    if (alive && now - lastLive > 32) { lastLive = now; S.animate(now / 1000, val.shelf); dirty = true; } if (dirty) { dirty = false; placeCamera(); S.face(camera, val.light); if (post) post.render(val.light); else renderer.render(scene, camera); placePins(); placeMap(); } requestAnimationFrame(frame); };
  requestAnimationFrame(frame);
  requestAnimationFrame(() => requestAnimationFrame(() => $('#veil').classList.add('go')));
  window.__tour = { openMenu, go, set, setLang, get pos() { return pos; }, get calls() { return renderer.info.render.calls; }, get post() { return !!post; }, jump(n) { pos = n; tw = null; applyFx(); dirty = true; }, openBox, add(k) { cart[k] = (cart[k] || 0) + 1; cartUI(); } };
}
start();
