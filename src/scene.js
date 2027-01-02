import * as THREE from 'three';
import { BRAND, num } from './brand.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const B = BRAND.colors;
export const C = { cream: num(B.cream), butter: num(B.butter), cocoa: num(B.cocoa), choco: 0x5a3220, berry: num(B.berry), pist: 0x9dbb5a, dough: 0xe0a85c, crust: 0xc47f35, wood: num(B.wood), wall: num(B.wall), white: 0xfffaf2, steel: 0xc9ccd0, leaf: 0x4f8a4b };

/* ---------- natural surfaces: tileable value noise ---------- */
const hash = (x, y, s) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s, 1442695041); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
const vnoise = (u, v, px, py, s) => { const x = u * px, y = v * py, i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, f = a * a * (3 - 2 * a), g = b * b * (3 - 2 * b), h = (p, q) => hash(((p % px) + px) % px, ((q % py) + py) % py, s); return (h(i, j) * (1 - f) + h(i + 1, j) * f) * (1 - g) + (h(i, j + 1) * (1 - f) + h(i + 1, j + 1) * f) * g; };
function surface(fn, size = 256) {
  const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d'), d = x.createImageData(size, size);
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) { const [r, g, b] = fn(i / size, j / size), k = (j * size + i) * 4; d.data[k] = r * 255; d.data[k + 1] = g * 255; d.data[k + 2] = b * 255; d.data[k + 3] = 255; }
  x.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
const SURF = new Map();
const surf = (k) => { if (!SURF.has(k)) SURF.set(k, {
  wood: () => surface((u, v) => { const w = vnoise(u, v, 3, 5, 1) * 2.2, ring = .5 + .5 * Math.sin((v * 9 + w) * 6.283), fine = vnoise(u, v, 6, 90, 2); const l = .83 + ring * .08 + fine * .09; return [l, l * .97, l * .93]; }),
  plaster: () => surface((u, v) => { const l = .9 + vnoise(u, v, 7, 7, 3) * .06 + vnoise(u, v, 64, 64, 4) * .06; return [l, l, l]; }),
  crumb: () => surface((u, v) => { const a = vnoise(u, v, 9, 9, 5), b = vnoise(u, v, 34, 34, 6), p = vnoise(u, v, 60, 60, 7); const l = .72 + a * .2 + b * .14 - (p > .72 ? .14 : 0); return [Math.min(1, l * 1.04), l * .98, l * .9]; }),
  cloth: () => surface((u, v) => { const l = .86 + vnoise(u, v, 100, 4, 8) * .07 + vnoise(u, v, 4, 100, 9) * .07; return [l, l, l]; }),
  stone: () => surface((u, v) => { const a = vnoise(u, v, 5, 5, 10), vein = 1 - Math.min(1, Math.abs(Math.sin((u * 2 + v + a * 1.6) * 6.283)) * 7); const l = .93 + vnoise(u, v, 40, 40, 11) * .07 - vein * .09; return [l, l, l * .99]; }),
}[k]()); return SURF.get(k); };
const kindOf = (c) => ({ [C.wood]: 'wood', [0xb98350]: 'wood', [C.wall]: 'plaster', [C.butter]: 'plaster', [0x7fae9d]: 'plaster', [0xe98f9a]: 'plaster', [0xe7d5b4]: 'plaster', [0x8d8078]: 'crumb', [C.dough]: 'crumb', [C.crust]: 'crumb', [C.choco]: 'crumb', [0xdc9a3a]: 'crumb', [0xc8842d]: 'crumb', [0xe8c48a]: 'crumb', [0xf6e2b8]: 'crumb', [0xe9d7b0]: 'cloth', [C.white]: 'stone' })[c];
const LOOK = { wood: { roughness: .48, bumpScale: .6 }, plaster: { roughness: .92, bumpScale: 1.2 }, crumb: { roughness: .78, bumpScale: 3 }, cloth: { roughness: .95, bumpScale: 1.5 }, stone: { roughness: .22, bumpScale: .1 } };

const mats = new Map();
export const M = (c, o = {}) => { const k = c + JSON.stringify(o); if (!mats.has(k)) { const s = o.plain ? null : kindOf(c), { plain, ...rest } = o; mats.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: .6, ...(s ? { map: surf(s), bumpMap: surf(s), ...LOOK[s] } : {}), ...rest })); } return mats.get(k); };
const geo = new Map();
const G = (k, f) => { if (!geo.has(k)) geo.set(k, f()); return geo.get(k); };
function mesh(p, g, m, x, y, z, cast = true) { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; p.add(o); return o; }
const box = (p, w, h, d, c, x, y, z, r = .03, o) => mesh(p, G(`b${w},${h},${d},${r}`, () => r ? new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2, h / 2, d / 2)) : new THREE.BoxGeometry(w, h, d)), M(c, o), x, y, z);
const cyl = (p, rt, rb, h, c, x, y, z, s = 24, o) => mesh(p, G(`c${rt},${rb},${h},${s}`, () => new THREE.CylinderGeometry(rt, rb, h, s)), M(c, o), x, y, z);
const ball = (p, r, c, x, y, z, o) => mesh(p, G(`s${r}`, () => new THREE.SphereGeometry(r, 14, 10)), M(c, o), x, y, z);
const group = (p, x = 0, y = 0, z = 0, ry = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; p.add(g); return g; };
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

export function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
import logoUrl from './logo.webp';
import makeFood from './food.js';
import makePeople from './people.js';
import { PHOTO } from './photos.js';
import { P } from './data.js';
export const logo = new Image(); logo.src = BRAND.logo || logoUrl;
// brand logo, shared by the sign, the boxes and the flag
export function drawMark(x, cx, cy, r) { x.drawImage(logo, cx - r * 1.15, cy - r * 1.15, r * 2.3, r * 2.3); }
function signTex(bg, fg, sub, mark = true) {
  return canvasTex(1024, 300, (x, w, h) => {
    if (bg) { x.fillStyle = bg; x.beginPath(); x.roundRect(0, 0, w, h, 60); x.fill(); }
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = fg; x.font = '900 italic 110px Archivo'; x.fontStretch = 'condensed'; x.fillText(BRAND.name.en.toUpperCase(), mark ? 180 : 145, 150, mark ? 310 : 245);
    x.direction = 'rtl'; x.font = '700 82px Alexandria'; x.fillStyle = sub; x.fillText(BRAND.name.ar, mark ? 844 : 879, 150, mark ? 310 : 245);
    if (mark) drawMark(x, 512, 150, 128);
  });
}
const plane = (p, w, h, tex, x, y, z, ry = 0, o = {}) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: .8, ...o })); m.position.set(x, y, z); m.rotation.y = ry; p.add(m); return m; };

/* ---------- food ---------- */
const F = makeFood({ G, M, mesh, group, box, cyl, ball, rnd: () => rnd(), C });
const { cookie, biscuit, donut, cinnamon, croissant, cupcake, waffle, pancake, brownie, loaf, swiss, cheesecake, danish, cake, tray } = F;
const PP = makePeople({ group, mesh, M, canvasTex: (...a) => canvasTex(...a), drawMark: (...a) => drawMark(...a) });
function jar(p, x, y, z, c) { const g = group(p, x, y, z); cyl(g, .19, .19, .38, 0xffffff, 0, .19, 0, 20, { transparent: true, opacity: .2, roughness: .03, metalness: .1, envMapIntensity: 2.2, depthWrite: false }).castShadow = false; for (let i = 0; i < 9; i++) ball(g, .065, c, (rnd() - .5) * .2, .06 + i * .028, (rnd() - .5) * .2); cyl(g, .2, .2, .07, C.cocoa, 0, .42, 0); }
function bagBox(p, x, y, z, s = 1) { const g = group(p, x, y, z, (rnd() - .5) * .25); g.scale.setScalar(s); box(g, .46, .24, .4, C.cream, 0, .12, 0, .02); box(g, .48, .07, .42, C.butter, 0, .27, 0, .02); box(g, .07, .32, .43, C.berry, 0, .155, 0, .01); }
const leaves = [];
function plant(p, x, z, s = 1) {
  const g = group(p, x, 0, z); g.scale.setScalar(s); cyl(g, .26, .19, .42, 0xb4603c, 0, .21, 0, 40, { roughness: .9 }); cyl(g, .29, .29, .06, 0xb4603c, 0, .42, 0, 40, { roughness: .9 }); cyl(g, .24, .24, .02, 0x2e1c10, 0, .455, 0, 24);
  const leaf = G('leaf', () => { const e = new THREE.SphereGeometry(1, 10, 6); e.scale(.13, .012, .065); const a = e.attributes.position; for (let i = 0; i < a.count; i++) a.setY(i, a.getY(i) + a.getX(i) ** 2 * 2.2); e.computeVertexNormals(); return e; });
  const n = 150, im = new THREE.InstancedMesh(leaf, M(0xffffff, { roughness: .5, plain: true }), n), o = new THREE.Object3D(), col = new THREE.Color();
  for (let i = 0; i < n; i++) { const a = rnd() * 6.283, u = rnd() * 2 - 1, r = .2 + rnd() * .14, q = Math.sqrt(1 - u * u); o.position.set(Math.cos(a) * q * r, .78 + u * r * 1.05, Math.sin(a) * q * r); o.rotation.set((rnd() - .5) * .9, -a, (rnd() - .3) * .9); o.scale.setScalar(.65 + rnd() * .6); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, col.setHSL(.27 + rnd() * .07, .5, .16 + rnd() * .16)); }
  im.castShadow = im.receiveShadow = true; im.userData.live = true; g.add(im); leaves.push(im);
}
function counter(p, x, z, w, d, ry = 0, top = C.white) { const g = group(p, x, 0, z, ry); box(g, w, .86, d, C.wood, 0, .43, 0, .05); box(g, w + .12, .09, d + .12, top, 0, .905, 0, .04); for (let i = 0; i < Math.floor(w / .35); i++) box(g, .05, .7, .03, 0xb98350, -w / 2 + .25 + i * .35, .43, d / 2 + .005, .01); return g; }
function wallShelf(p, len, y) { box(p, len, .07, .55, C.wood, 0, y, 0, .02); for (let i = -1; i <= 1; i++) box(p, .07, .22, .4, C.cocoa, i * len * .42, y - .14, -.06, .01); }
function frame(p, x, y, z, ry, ar, en) {
  const t = canvasTex(600, 360, (c, w, h) => { c.fillStyle = B.cocoa; c.fillRect(0, 0, w, h); c.strokeStyle = B.butter; c.lineWidth = 10; c.strokeRect(24, 24, w - 48, h - 48); c.textAlign = 'center'; c.fillStyle = B.cream; c.direction = 'rtl'; c.font = '800 80px Alexandria'; c.fillText(ar, w / 2, 170, 500); c.direction = 'ltr'; c.fillStyle = B.butter; c.font = '900 66px Archivo'; c.fillText(en, w / 2, 280, 500); });
  plane(p, 1.5, .9, t, x, y, z, ry, { transparent: false });
}

// بطاقات الأسعار: [المنتج, x, y, z, ركن الكاميرا]
const TAGS = [
  ['butter', 7.42, 1.45, 2.55, 3], ['choc', 7.42, .75, 4.2, 3],
  ['maamoul', -7.42, 1.5, 4.95, 4], ['maamoulg', -7.42, 1.5, 3.65, 4], ['kunafa', -5.17, 1.14, 2.5, 4], ['basbousa', -3.99, 1.14, 2.5, 4], ['baklava', -2.75, 1.14, 2.5, 4],
  ['croissant', -2.2, .33, -5.08, 5], ['donut', -2.2, .83, -5.08, 5], ['cinnamon', -2.2, 1.33, -5.08, 5], ['danish', -2.2, 1.83, -5.08, 5], ['fiteer', -4.65, 1.07, -1.72, 5],
  ['muffin', 1.6, 1.65, -5.4, 6], ['swiss', 2.2, 1.65, -5.4, 6], ['pound', 3.4, 1.65, -5.4, 6], ['cheesecake', 4.6, 1.65, -5.4, 6], ['choccake', 2.2, 1.05, -4.14, 6],
  ['waffle', 3.15, 1.07, -1.76, 6], ['pancake', 3.85, 1.07, -1.76, 6], ['brownie', 4.65, 1.07, -1.76, 6],
];
const EYE = { 3: [.3, 3.3], 4: [-.3, 3.3], 5: [-4, 1.5], 6: [4, 1.5] };
function priceTags(world) {
  const g = group(world); g.userData.keep = true;
  const list = TAGS.filter(t => P[t[0]]).map(([id, x, y, z, room]) => {
    const c = document.createElement('canvas'); c.width = 384; c.height = 192;
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(.46, .23), new THREE.MeshBasicMaterial({ map: t, toneMapped: false, color: 0xe9e2d6 }));
    m.position.set(x, y, z); m.rotation.set(-.22, Math.atan2(EYE[room][0] - x, EYE[room][1] - z), 0, 'YXZ'); m.userData.id = id; g.add(m);
    return { id, c, t, m };
  });
  const write = (text, lang) => { for (const { id, c, t } of list) { const x = c.getContext('2d'), [name, price] = text(id);
    x.fillStyle = '#fffaf2'; x.fillRect(0, 0, 384, 192); x.strokeStyle = B.cocoa; x.lineWidth = 10; x.strokeRect(5, 5, 374, 182); x.fillStyle = B.butter; x.fillRect(10, 10, 364, 20);
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.direction = lang === 'ar' ? 'rtl' : 'ltr';
    x.fillStyle = B.cocoa; x.font = '700 44px Alexandria'; x.fillText(name, 192, 76, 350); x.fillStyle = '#b8321f'; x.font = '800 62px Alexandria'; x.fillText(price, 192, 142, 350); t.needsUpdate = true; } };
  return { meshes: list.map(l => l.m), group: g, write };
}

export function buildScene(scene) {
  seed = 7;
  const swing = [], steam = [];
  const world = group(scene), stock = group(world), neon = [], bulbs = [], points = [];
  const point = (kind, x, y, z, c, i, d) => { const l = new THREE.PointLight(c, i, d, 1.6); l.position.set(x, y, z); world.add(l); points.push({ kind, l, i }); };

  // ground, floors
  box(world, 26, .4, 24, 0xe7d5b4, 0, -.26, 2, 0).castShadow = false;
  box(world, 26, .1, 3.2, 0x8d8078, 0, -.045, 11.4, 0);
  for (let i = -6; i <= 6; i++) box(world, 1.1, .02, .14, C.cream, i * 2, .015, 11.4, 0);
  const tiles = (a, b, n) => { const t = canvasTex(1024, 1024, x => { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.fillStyle = (i + j) % 2 ? b : a; x.fillRect(i * 128, j * 128, 128, 128); const s = hash(i, j, 50) - .5; x.fillStyle = s > 0 ? `rgba(255,255,255,${s * .16})` : `rgba(60,30,10,${-s * .14})`; x.fillRect(i * 128, j * 128, 128, 128); for (let k = 0; k < 260; k++) { x.fillStyle = k % 2 ? 'rgba(90,55,30,.10)' : 'rgba(255,255,255,.16)'; x.fillRect(i * 128 + hash(k, i, j + 60) * 126, j * 128 + hash(k, j, i + 80) * 126, 2, 2); } x.strokeStyle = 'rgba(95,70,50,.45)'; x.lineWidth = 3; x.strokeRect(i * 128, j * 128, 128, 128); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(n, n * .75); return t; };
  const floor = (x, z, tex) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(8, 6), new THREE.MeshStandardMaterial({ map: tex, roughness: .3, envMapIntensity: .8 })); m.rotation.x = -Math.PI / 2; m.position.set(x, .002, z); m.receiveShadow = true; world.add(m); };
  const fl = BRAND.floors; floor(4, 3, tiles(fl[0], fl[1], 1)); floor(-4, 3, tiles(fl[2], fl[3], 1.5)); floor(-4, -3, tiles(fl[4], fl[5], 2)); floor(4, -3, tiles(fl[6], fl[7], 1));

  // outer walls + partitions
  const wall = (w, h, d, x, z, c = C.wall) => { box(world, w, h, d, c, x, h / 2, z, .03); box(world, w + .06, .1, d + .06, C.cocoa, x, h + .05, z, .03); };
  wall(16.4, 3.2, .2, 0, -6.1); wall(.2, 3.2, 12.2, -8.1, 0); wall(.2, 3.2, 12.2, 8.1, 0);
  box(world, 8, 1.2, .04, 0x7fae9d, -4, .6, -5.98, 0); box(world, 8, 1.2, .04, 0xe98f9a, 4, .6, -5.98, 0);
  wall(2.2, 1.05, .16, -6.9, 0); wall(2.6, 1.05, .16, 6.7, 0); wall(3, 1.05, .16, 0, 0);
  wall(.16, 1.05, 2.4, 0, -4.8);
  wall(6.5, .55, .2, -4.85, 6.1, C.butter); wall(6.5, .55, .2, 4.85, 6.1, C.butter);

  // facade (rises only when you stand in the street)
  const facade = group(world, 0, 0, 6.1);
  for (const s of [-1, 1]) {
    box(facade, 1.0, 3.6, .24, C.butter, s * 1.95, 1.8, 0); box(facade, 1.1, 3.6, .24, C.butter, s * 7.65, 1.8, 0);
    box(facade, 4.65, .8, .24, C.butter, s * 4.775, .4, 0); box(facade, 4.65, .8, .24, C.butter, s * 4.775, 3.2, 0);
    for (let i = 0; i < 4; i++) box(facade, .09, 2.0, .16, C.cocoa, s * (2.5 + i * 1.53), 1.8, 0, .02);
    box(facade, 4.65, .09, .5, C.white, s * 4.775, .84, .12, .02);
    for (let i = 0; i < 9; i++) { const a = box(facade, .53, .06, 1.0, i % 2 ? C.cream : C.berry, s * (2.66 + i * .53), 2.98, .5, .02); a.rotation.x = .38; const sc = cyl(facade, .265, .265, .05, i % 2 ? C.cream : C.berry, s * (2.66 + i * .53), 2.77, .98, 20); sc.rotation.x = Math.PI / 2; }
  }
  box(facade, 5.3, 1.6, .26, C.cocoa, 0, 4.0, 0, .08);
  const ring = (r, c, z) => { const m = cyl(facade, r, r, .08, c, 0, 4.0, z, 64, { roughness: .5, plain: true }); m.rotation.x = Math.PI / 2; };
  ring(1.02, C.butter, .1); ring(.96, 0xfbf3e4, .12);
  const sm = plane(facade, 4.4, 1.29, signTex(null, B.cream, B.butter, false), 0, 4.0, .15);
  neon.push({ m: sm.material, map: true });
  const badge = canvasTex(720, 720, x => x.drawImage(logo, 0, 0, 720, 720));
  const bm = new THREE.Mesh(new THREE.PlaneGeometry(1.74, 1.74), new THREE.MeshBasicMaterial({ map: badge, transparent: true, alphaTest: .08, toneMapped: false })); bm.position.set(0, 4.0, .175); facade.add(bm);
  const tube = M(0xff6f86, { emissive: 0xff3f66, emissiveIntensity: 2 });
  const tubes = [];
  for (const [w, h, x, y] of [[2.0, .05, -1.75, 4.88], [2.0, .05, 1.75, 4.88], [5.5, .05, 0, 3.12], [.05, 1.76, -2.75, 4.0], [.05, 1.76, 2.75, 4.0]]) tubes.push(mesh(facade, new THREE.BoxGeometry(w, h, .08), tube, x, y, .16, false));
  neon.push({ m: tube, i: 2 });
  point('neon', 0, 3.7, 7.2, 0xff5a7a, 9, 8);

  // shutter
  const shutter = group(world, 0, 0, 6.08);
  const slats = []; for (let i = 0; i < 13; i++) slats.push(box(shutter, 2.9, .22, .08, i % 2 ? 0xbcc0c4 : 0xd5d8da, 0, .12 + i * .225, 0, .02, { metalness: .5, roughness: .4 }));
  for (const s of [-1, 1]) box(world, .14, 1.0, .3, C.cocoa, s * 1.54, .5, 6.1);
  box(world, 2.6, .025, .9, C.berry, 0, .02, 6.75, .01);

  // street things
  const lamp = (x) => { cyl(world, .07, .1, 3.3, C.cocoa, x, 1.65, 9.4, 12); cyl(world, .28, .12, .2, C.cocoa, x, 3.42, 9.4, 16); const b = M(0xfff0c2, { emissive: 0xffc560, emissiveIntensity: 1.6 }); ball(world, .15, 0xfff0c2, x, 3.22, 9.4, { emissive: 0xffc560, emissiveIntensity: 1.6 }); bulbs.push({ m: b, i: 1.6 }); point('lamp', x, 3.0, 9.4, 0xffbf66, 11, 9); };
  lamp(-5.6); lamp(5.6);
  const bench = group(world, -4.2, 0, 7.5); for (let i = 0; i < 3; i++) box(bench, 2, .07, .17, C.wood, 0, .48, -.2 + i * .2); box(bench, 2, .3, .07, C.wood, 0, .85, -.34); for (const s of [-.85, .85]) box(bench, .09, .48, .55, C.cocoa, s, .24, 0);
  plant(world, -2.6, 6.55); plant(world, 2.3, 6.6); plant(world, 7.4, 6.8, 1.3); plant(world, -7.4, 6.8, 1.2);
  // chalk board
  const ab = group(world, 2.9, 0, 7.3, -.3); box(ab, .8, 1.1, .08, C.wood, 0, .6, 0); plane(ab, .68, .94, canvasTex(340, 470, (x, w, h) => { x.fillStyle = '#2b2320'; x.fillRect(0, 0, w, h); drawMark(x, 170, 120, 75); x.textAlign = 'center'; x.fillStyle = B.cream; x.direction = 'rtl'; x.font = '800 50px Alexandria'; x.fillText(BRAND.signs.board.ar, 170, 320, 310); x.fillStyle = B.butter; x.font = '900 44px Archivo'; x.direction = 'ltr'; x.fillText(BRAND.signs.board.en, 170, 430, 310); }), 0, .6, .05);

  /* ---- cookie wall: x+ ---- */
  const cw = group(world, 7.72, 0, 3, -Math.PI / 2), cws = group(stock, 7.72, 0, 3, -Math.PI / 2);
  for (const y of [.85, 1.55, 2.25]) { const g = group(cw, 0, 0, 0); wallShelf(g, 5.2, y); }
  for (let i = 0; i < 11; i++) { const x = -2.3 + i * .46; if (i % 3 === 0) jar(cws, x, 2.29, 0, C.dough); else if (i % 3 === 1) jar(cws, x, 2.29, 0, C.butter); else jar(cws, x, 2.29, 0, C.choco); }
  for (let i = 0; i < 6; i++) bagBox(cws, -2.15 + i * .86, 1.59, 0, 1.15);
  for (let i = 0; i < 12; i++) { const x = -2.3 + i * .42; cookie(cws, x, .89, .02, i % 4 < 2 ? C.dough : C.choco, i % 4 < 2 ? C.choco : C.cream); cookie(cws, x + .03, .96, .02, i % 4 < 2 ? C.dough : C.choco, i % 4 < 2 ? C.choco : C.cream, .9); }
  frame(cw, 0, 3.22, -.14, 0, BRAND.signs.cookies.ar, BRAND.signs.cookies.en);
  counter(world, 4.2, 2.6, 2.4, 1.1);
  const is = group(stock, 4.2, .95, 2.6);
  for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) cookie(is, -.85 + i * .25, 0, -.28 + j * .28);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) biscuit(is, .45 + i * .2, 0, -.28 + j * .28);
  for (let i = 0; i < 4; i++) cookie(is, -.72 + i * .25, .07, -.14, C.dough, C.choco, .95);
  plant(world, 7.3, .6); plant(world, 1, 5.4, .8);

  /* ---- oriental corner: x- ---- */
  const ow = group(world, -7.7, 0, 3, Math.PI / 2), ows = group(stock, -7.7, 0, 3, Math.PI / 2);
  wallShelf(ow, 5.2, 1.6); wallShelf(ow, 5.2, 2.3);
  for (let i = 0; i < 4; i++) tray(ows, -1.95 + i * 1.3, 1.65, 0, ['maamoul', 'ghoraiba', 'baklava', 'basbousa'][i]);
  for (let i = 0; i < 9; i++) jar(ows, -2.2 + i * .55, 2.34, 0, i % 2 ? C.pist : 0x9a5b2b);
  frame(ow, 0, 3.25, -.14, 0, BRAND.signs.oriental.ar, BRAND.signs.oriental.en);
  counter(world, -4.6, 2.5, 3.6, 1.2, 0, C.cocoa);
  const sw = group(stock, -4.6, .95, 2.5);
  tray(sw, -1.2, 0, 0, 'kunafa'); tray(sw, 0, 0, 0, 'basbousa'); tray(sw, 1.2, 0, 0, 'baklava');
  const lan = (x, z) => { const h = group(world, x, 3.85, z); h.userData.live = true; swing.push(h); cyl(h, .02, .02, .9, C.cocoa, 0, -.45, 0, 6); const g = group(h, 0, -1.1, 0); cyl(g, .05, .19, .16, C.crust, 0, .24, 0, 8, { metalness: .6 }); cyl(g, .17, .17, .28, 0xffd27a, 0, .02, 0, 8, { emissive: 0xffa93a, emissiveIntensity: .9 }); cyl(g, .19, .05, .14, C.crust, 0, -.19, 0, 8, { metalness: .6 }); };
  lan(-6.6, 1); lan(-6.6, 5);
  plant(world, -1, 5.4, .8);

  /* ---- oven room: back left ---- */
  const ov = group(world, -5.2, 0, -5.45);
  box(ov, 2.5, 2.1, 1.0, C.berry, 0, 1.05, 0, .14);
  const glow = M(0xff9a3c, { emissive: 0xff6a12, emissiveIntensity: 1.4 }); bulbs.push({ m: glow, i: 1.4, always: true });
  for (const s of [-.6, .6]) { box(ov, 1.05, 1.0, .06, C.cocoa, s, .95, .5, .06); mesh(ov, new THREE.PlaneGeometry(.85, .72), glow, s, .93, .535, false); box(ov, .9, .06, .08, C.steel, s, 1.55, .56, .02, { metalness: .8, roughness: .3 }); for (let r = 0; r < 2; r++) { box(ov, .8, .025, .04, C.cocoa, s, .7 + r * .36, .55, 0); for (let i = 0; i < 4; i++) ball(ov, .08, C.crust, s - .28 + i * .19, .76 + r * .36, .54).scale.set(1, .6, .4); } }
  for (let i = 0; i < 6; i++) cyl(ov, .08, .08, .06, C.cream, -.9 + i * .36, 1.83, .52, 16).rotation.x = Math.PI / 2;
  box(ov, .8, 1.1, .7, C.steel, 0, 2.65, -.1, .05, { metalness: .7, roughness: .35 });
  point('oven', -5.2, 1.1, -4.2, 0xff7a22, 6, 5);
  // cooling rack
  const rk = group(world, -2.2, 0, -5.4); for (const a of [-.65, .65]) for (const b of [-.25, .25]) cyl(rk, .03, .03, 2, C.steel, a, 1, b, 8, { metalness: .7 });
  for (let r = 0; r < 4; r++) { box(rk, 1.4, .04, .58, C.steel, 0, .35 + r * .5, 0, .01, { metalness: .7, roughness: .35 }); for (let i = 0; i < 5; i++) [croissant, donut, cinnamon, danish][r](rk, -.52 + i * .26, .37 + r * .5, 0); }
  counter(world, -4.2, -2.4, 2.8, 1.25);
  const bd = group(world, -4.2, .95, -2.4);
  box(bd, 1.2, .025, .8, 0xf1e2c4, -.45, .012, 0, .01); cyl(bd, .36, .36, .035, C.dough, -.5, .042, 0, 36);
  const pin = cyl(bd, .075, .075, .8, C.wood, -.45, .12, .12, 20); pin.rotation.z = Math.PI / 2; pin.rotation.y = .5;
  for (const s of [-.5, .5]) { const h = cyl(bd, .035, .035, .16, C.crust, -.45 + Math.cos(.5) * s, .12, .12 - Math.sin(.5) * s, 10); h.rotation.z = Math.PI / 2; h.rotation.y = .5; }
  const mx = group(bd, .75, 0, -.05); box(mx, .42, .09, .34, C.butter, 0, .045, 0, .04); box(mx, .13, .42, .24, C.butter, .14, .27, 0, .05); box(mx, .46, .17, .24, C.butter, -.02, .52, 0, .08); cyl(mx, .15, .1, .2, C.steel, -.1, .19, 0, 24, { metalness: .8, roughness: .25 }); cyl(mx, .015, .015, .16, C.steel, -.1, .36, 0, 8);
  for (let i = 0; i < 3; i++) ball(bd, .06, C.white, .25 + i * .12, .05, .34).scale.y = 1.35;
  const sack = (x, z, s) => { const g = group(world, x, 0, z, rnd()); g.scale.setScalar(s); box(g, .6, .8, .45, 0xe9d7b0, 0, .4, 0, .2); box(g, .3, .14, .2, 0xe9d7b0, 0, .85, 0, .06); plane(g, .34, .34, canvasTex(256, 256, x2 => drawMark(x2, 128, 128, 105)), 0, .42, .231); };
  sack(-7.4, -5.2, 1.15); sack(-7.35, -4.3, .9);
  const st = group(world, -7.7, 0, -3.3, Math.PI / 2); // المخزن
  for (const y of [.45, 1.15, 1.85]) box(st, 2.3, .06, .62, C.wood, 0, y, 0, .01);
  for (const s of [-1.12, 1.12]) box(st, .07, 2.2, .62, C.cocoa, s, 1.1, 0, .01);
  for (let i = 0; i < 4; i++) { const g = group(st, -.78 + i * .52, .48, 0, rnd() * .4 - .2); box(g, .42, .5, .34, 0xe9d7b0, 0, .25, 0, .15); box(g, .2, .1, .14, 0xe9d7b0, 0, .55, 0, .04); plane(g, .24, .24, canvasTex(256, 256, x2 => drawMark(x2, 128, 128, 105)), 0, .26, .176); }
  for (let i = 0; i < 2; i++) { const g = group(st, -.7 + i * .55, 1.18, .02); box(g, .48, .07, .4, 0x9c8a72, 0, .035, 0, .02); for (let a = 0; a < 4; a++) for (let b = 0; b < 3; b++) ball(g, .048, i ? 0xf6ead6 : 0xd9a577, -.17 + a * .113, .095, -.12 + b * .12, { roughness: .5, plain: true }).scale.y = 1.3; }
  for (let i = 0; i < 4; i++) { cyl(st, .08, .08, .34, [0xe0a526, 0x8a4a12, 0xf4efe2, 0xc9341f][i], .38 + i * .2, 1.35, 0, 20, { roughness: .15, plain: true }); cyl(st, .04, .04, .08, C.cocoa, .38 + i * .2, 1.56, 0, 12); }
  for (let i = 0; i < 5; i++) jar(st, -.85 + i * .42, 1.88, 0, [C.choco, C.pist, C.dough, 0xf4e4c1, 0x9a1f2d][i]);
  tray(bd, -.45, .02, -.0, 'fiteer'); bd.children.at(-1).scale.set(.55, .55, .55);
  for (let i = 0; i < 3; i++) croissant(bd, .2 + i * .2, .0, -.3);
  frame(world, -7.98, 2.1, -.9, Math.PI / 2, BRAND.signs.kitchen.ar, BRAND.signs.kitchen.en);

  /* ---- cake studio: back right ---- */
  const back = group(world, 4, 0, -5.7), bs = group(stock, 4, 0, -5.7);
  wallShelf(back, 5.6, 1.75);
  for (let i = 0; i < 9; i++) [cupcake, swiss, cupcake, loaf, cupcake, cheesecake][i % 6](bs, -2.4 + i * .6, 1.79, 0);
  const bt = plane(back, 2.9, .85, signTex(B.cocoa, B.cream, B.butter), 0, 2.65, -.18); neon.push({ m: bt.material, map: true });
  const tube2 = M(0xffd56a, { emissive: 0xffb521, emissiveIntensity: 2 }); for (const y of [2.18, 3.12]) mesh(back, new THREE.BoxGeometry(3.1, .045, .05), tube2, 0, y, -.16, false); neon.push({ m: tube2, i: 2 });
  point('neon', 4, 2.6, -4.6, 0xffc14d, 4, 5);
  counter(world, 4, -4.6, 5, .8);
  const cc = group(stock, 4, .95, -4.6); cake(cc, -1.8, 0, 0, C.choco, C.cocoa, .4); cake(cc, 0, 0, 0, C.cream, C.berry, .48, 3); cake(cc, 1.8, 0, 0, 0xf6b8bf, C.white, .4);
  counter(world, 4, -2.3, 2.4, 1.0, 0, C.butter);
  const t2 = group(stock, 4, .95, -2.3); waffle(t2, -.85, 0, -.1); pancake(t2, -.2, 0, .12);
  for (const [a, b] of [[.35, -.18], [.68, -.18], [.51, .16], [.9, .14]]) brownie(t2, a, 0, b);
  for (let i = 0; i < 5; i++) bagBox(stock, 7.4, .28 * 0 + (i % 3) * .31, -4.6 + Math.floor(i / 3) * .6);
  plant(world, 7.3, -1); plant(world, .8, -5.3, 1.1);

  // لوحات بصور المنتجات
  const poster = (k, x, y, z, ry, w = 1.15) => { const g = group(world, x, y, z, ry); box(g, w + .1, w * .75 + .1, .05, C.cocoa, 0, 0, 0, .02); box(g, w + .04, w * .75 + .04, .03, C.butter, 0, 0, .025, .01);
    const t = canvasTex(640, 480, c => { c.fillStyle = '#e7c9a0'; c.fillRect(0, 0, 640, 480); }), im = new Image(); im.onload = () => { t.image.getContext('2d').drawImage(im, 0, 0, 640, 480); t.needsUpdate = true; }; im.src = PHOTO[k];
    const m = plane(g, w, w * .75, t, 0, 0, .045); m.material.emissive.set(0xffffff); m.material.emissiveMap = t; m.material.emissiveIntensity = .28; };
  poster('croissant', -6.95, 2.3, -5.96, 0, 1.25); poster('cinnamon', -.95, 2.3, -5.96, 0, 1.25);
  poster('waffle', .85, 2.45, -5.96, 0, 1.1); poster('cheesecake', 7.25, 2.45, -5.96, 0, 1.1);
  poster('choc', 7.95, 1.9, .8, -Math.PI / 2); poster('butter', 7.95, 1.9, 5.3, -Math.PI / 2);
  poster('kunafa', -7.95, 2.0, .75, Math.PI / 2); poster('baklava', -7.95, 2.0, 5.3, Math.PI / 2);
  // ترابيزة قدام المحل
  const tb = group(world, 5.6, 0, 7.2); cyl(tb, .55, .55, .05, C.wood, 0, .76, 0, 40); cyl(tb, .04, .04, .76, C.cocoa, 0, .38, 0); cyl(tb, .28, .3, .04, C.cocoa, 0, .02, 0);
  pancake(tb, -.2, .785, 0); cheesecake(tb, .24, .785, .1, .5);

  /* ---- الكاشير ---- */
  const till = counter(world, 5.4, 4.75, 1.9, .7, 0, C.cocoa);
  box(till, .34, .1, .3, 0x2b2320, -.35, 1.0, 0, .02); const scr = box(till, .4, .28, .04, 0x2b2320, -.35, 1.25, .08, .02); scr.rotation.x = .2;
  box(till, .14, .05, .2, 0x2b2320, .12, .975, -.12, .02); box(till, .1, .01, .07, 0x9dbb5a, .12, 1.005, -.15, 0);
  for (const [x, h] of [[.5, .36], [.76, .28]]) { box(till, .22, h, .16, 0xd9b27c, x, .95 + h / 2, .04, .01, { plain: true }); plane(till, .17, .17, canvasTex(256, 256, q => drawMark(q, 128, 128, 105)), x, .95 + h / 2, -.045, Math.PI); }
  const pay = canvasTex(640, 220, (c, w, h) => { c.fillStyle = B.cocoa; c.beginPath(); c.roundRect(0, 0, w, h, 40); c.fill(); c.textAlign = 'center'; c.fillStyle = B.cream; c.direction = 'rtl'; c.font = '800 96px Alexandria'; c.fillText(BRAND.signs.pay.ar, w / 2, 112, 600); c.direction = 'ltr'; c.fillStyle = B.butter; c.font = '900 60px Archivo'; c.fillText(BRAND.signs.pay.en, w / 2, 190, 600); });
  plane(world, 1.3, .45, pay, 5.4, .55, 4.34, Math.PI);
  /* ---- يفط الأقسام وزجاج العرض ---- */
  frame(world, -4.2, 3.0, -5.9, 0, BRAND.signs.pastries.ar, BRAND.signs.pastries.en);
  frame(world, 4, 3.55, -5.9, 0, BRAND.signs.desserts.ar, BRAND.signs.desserts.en);
  const glass = (x, z, w, d) => { const o = { transparent: true, opacity: .13, roughness: .02, metalness: .2, envMapIntensity: 2.5, depthWrite: false, plain: true }; box(world, w, .3, .015, 0xffffff, x, 1.1, z + d / 2, 0, o).castShadow = false; box(world, w, .025, .04, C.butter, x, 1.26, z + d / 2, .01, { metalness: .8, roughness: .25, plain: true }); for (const s of [-1, 1]) box(world, .03, .32, .03, C.butter, x + s * w / 2, 1.11, z + d / 2, .005, { metalness: .8, roughness: .25, plain: true }); };
  glass(-4.6, 2.5, 3.6, 1.1); glass(4, -4.6, 5, .7);
  const tags = priceTags(world);

  /* ---- الفريق ---- */
  const rider = PP.rider(world, -3.25, 8.9, 0);
  // على الشاشة الطولية المكنة تقف قدام الباب علشان تبان
  const placeRider = tall => tall ? rider.home(.15, 10.3) : rider.home(-3.25, 8.9);
  const L = Math.PI / 2;
  const crew = [
    PP.person(world, 'door', [[-1.6, 7, 6, 'welcome', 0], [-1.6, 7, 2, 'stand', .3], [-1.15, 7.5, 4, 'welcome', -.15]], { hat: 'chef' }),
    PP.person(world, 'girl', [[3.2, -3.3, 6, 'work', 0], [4.1, -3.7, 3.5, 'place', Math.PI], [5.0, -3.3, 6, 'work', -.2]], { hat: 'net' }),
    PP.person(world, 'cashier', [[5.2, 5.5, 8, 'offer', Math.PI], [6.75, 5.45, .3, 'stand', L], [6.75, 3.9, 3, 'place', L], [6.75, 5.45, .3, 'stand', -L]], { hat: 'cap', prop: 'box' }),
    PP.person(world, 'baker', [[-4.1, -3.45, 9, 'knead', 0], [-2.35, -4.6, 3.5, 'place', Math.PI], [-3.1, -3.6, 3, 'stand', .1]], { hat: 'skull', prop: 'tray' }),
    PP.person(world, 'server', [[-6.8, 1.9, 4, 'work', L], [-6.8, 3.7, 4, 'welcome', L - .2], [-6.95, 1.1, 3, 'stand', L]], { hat: 'cap', hatColor: 0x5a3418 }),
    rider,
  ];

  // steam over whatever just came out of the oven
  const puff = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(.5, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  for (const [x, y, z, w] of [[4.2, 1.1, 2.6, 1.6], [3.45, 1.15, -2.3, .7], [-5.8, 1.15, 2.5, .7], [-5.2, 2, -4.95, 1.8], [-2.2, 2.05, -5.4, 1]]) for (let i = 0; i < 9; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff, transparent: true, depthWrite: false, opacity: 0 })); world.add(s); steam.push({ s, x: x + (rnd() - .5) * w, y, z: z + (rnd() - .5) * .4, o: i / 9 });
  }
  const glowBase = glow.color.clone();
  const animate = (t, fresh) => {
    for (const p of steam) { const k = (t * .22 + p.o) % 1; p.s.position.set(p.x + Math.sin(t * 1.3 + p.o * 9) * .07 * k, p.y + k * .85, p.z); p.s.scale.setScalar(.12 + k * .34); p.s.material.opacity = Math.sin(k * Math.PI) * .34 * fresh; }
    glow.color.copy(glowBase).multiplyScalar(.9 + Math.sin(t * 7) * .06 + Math.sin(t * 17) * .04);
    swing.forEach((g, i) => g.rotation.z = Math.sin(t * 1.1 + i * 2) * .035);
    crew.forEach(c => c.step(t));
    leaves.forEach((m, i) => { m.rotation.z = Math.sin(t * .9 + i) * .022; m.rotation.x = Math.sin(t * .7 + i * 2) * .018; });
  };

  // one draw call per material in each rigid group, so phones can keep up
  const bake = (root) => {
    const sets = new Map(); root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert();
    const walk = (o) => { for (const c of o.children) { if (c.userData.live || c.userData.keep) continue; if (c.isMesh && !c.isInstancedMesh && !c.material.transparent) { const k = c.material.uuid + c.castShadow; if (!sets.has(k)) sets.set(k, []); sets.get(k).push(c); } else walk(c); } };
    walk(root);
    for (const list of sets.values()) {
      if (list.length < 2) continue;
      const geos = list.map(m => { const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(n) && !(n === 'color' && m.material.vertexColors)) g.deleteAttribute(n); g.clearGroups(); return g.applyMatrix4(inv.clone().multiply(m.matrixWorld)); });
      const merged = mergeGeometries(geos); if (!merged) continue;
      const o = new THREE.Mesh(merged, list[0].material); o.castShadow = list[0].castShadow; o.receiveShadow = true; root.add(o); for (const m of list) m.removeFromParent();
    }
  };
  for (const g of [stock, facade, shutter]) g.userData.keep = true;
  slats.forEach(s => s.userData.keep = true);
  bake(world); stock.children.forEach(bake); bake(facade);
  for (const h of swing) bake(h);
  crew.forEach(c => c.step(0));
  return { animate, placeRider, tags, face: (cam, lit) => crew.forEach(c => c.face(cam, lit)), world, stock, facade, shutter, slats, neon, bulbs, points, tubes };
}
