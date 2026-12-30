import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const C = { cream: 0xfbf3e4, butter: 0xe8a22e, cocoa: 0x4a1e0c, choco: 0x5a3220, berry: 0xd2452f, pist: 0x9dbb5a, dough: 0xe0a85c, crust: 0xc47f35, wood: 0xc99663, wall: 0xf3e3c6, white: 0xfffaf2, steel: 0xc9ccd0, leaf: 0x4f8a4b };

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
export const logo = new Image(); logo.src = logoUrl;
// brand logo, shared by the sign, the boxes and the flag
export function drawMark(x, cx, cy, r) { x.drawImage(logo, cx - r * 1.15, cy - r * 1.15, r * 2.3, r * 2.3); }
function signTex(bg, fg, sub, mark = true) {
  return canvasTex(1024, 300, (x, w, h) => {
    if (bg) { x.fillStyle = bg; x.beginPath(); x.roundRect(0, 0, w, h, 60); x.fill(); }
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = fg; x.font = '900 italic 110px Archivo'; x.fontStretch = 'condensed'; x.fillText('BASCOTA', mark ? 180 : 145, 150, mark ? 310 : 245);
    x.direction = 'rtl'; x.font = '700 82px Alexandria'; x.fillStyle = sub; x.fillText('بسكوتة', mark ? 844 : 879, 150, mark ? 310 : 245);
    if (mark) drawMark(x, 512, 150, 128);
  });
}
const plane = (p, w, h, tex, x, y, z, ry = 0, o = {}) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: .8, ...o })); m.position.set(x, y, z); m.rotation.y = ry; p.add(m); return m; };

/* ---------- food ---------- */
function waffle(p, x, y, z) {
  const g = group(p, x, y, z); cyl(g, .25, .25, .05, C.dough, 0, .025, 0, 48);
  for (const d of [-.16, -.08, 0, .08, .16]) { const l = 2 * Math.sqrt(.062 - d * d); box(g, l, .045, .02, C.dough, 0, .062, d, .009); box(g, .02, .045, l, C.dough, d, .062, 0, .009); }
  const ring = mesh(g, G('wrim', () => new THREE.TorusGeometry(.238, .022, 10, 48)), M(C.crust), 0, .058, 0); ring.rotation.x = Math.PI / 2;
  const zz = new THREE.CatmullRomCurve3([[-.17, -.09], [.12, -.11], [-.13, -.01], [.16, 0], [-.11, .09], [.13, .11]].map(([a, b]) => new THREE.Vector3(a, .094, b)));
  mesh(g, G('drizzle', () => new THREE.TubeGeometry(zz, 90, .011, 8)), M(0x32150a, gloss()), 0, 0, 0);
  berry(g, .02, .085, .01, 1.15);
}
function brownie(p, x, y, z) {
  const g = group(p, x, y, z, .2);
  box(g, .26, .14, .26, 0x4a2010, 0, .07, 0, .02, { map: surf('crumb'), bumpMap: surf('crumb'), bumpScale: 4, roughness: .8 });
  box(g, .255, .025, .255, 0x35150a, 0, .148, 0, .01, gloss(0, { roughness: .3 }));
  for (let i = 0; i < 5; i++) chunk(g, .028, 0xc9955a, (rnd() - .5) * .18, .172, (rnd() - .5) * .18);
}
// lumpy baked dough: browned rim, cracked top
function bakedGeo(variant) {
  return G('dough' + variant, () => {
    const g = new THREE.SphereGeometry(1, 36, 22), a = g.attributes.position, col = [];
    for (let i = 0; i < a.count; i++) {
      let x = a.getX(i), y = a.getY(i), z = a.getZ(i); const r = Math.hypot(x, z), th = Math.atan2(z, x) / 6.283 + .5;
      const edge = 1 + (vnoise(th, .5, 9, 1, 20 + variant) - .5) * .16 * r;
      const bump = (vnoise(x * .5 + .5, z * .5 + .5, 7, 7, 30 + variant) - .5) * .5 + (vnoise(x * .5 + .5, z * .5 + .5, 17, 17, 40 + variant) - .5) * .28;
      a.setXYZ(i, x * edge, y > 0 ? Math.pow(y, .55) + bump * (.3 + r * .4) : y * .5, z * edge);
      const toast = 1.12 - Math.pow(r, 3) * .42 + bump * .35; col.push(toast, toast * (1 - r * r * .08), toast * (1 - r * r * .16));
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
  });
}
const baked = (p, base, x, y, z, sx, sy, sz, v = 0) => { const o = mesh(p, bakedGeo(v), M(base, { vertexColors: true }), x, y, z); o.scale.set(sx, sy, sz); o.rotation.y = rnd() * 6.3; return o; };
const chunk = (p, r, c, x, y, z) => { const o = mesh(p, G(`k${r}`, () => new THREE.DodecahedronGeometry(r, 0)), M(c, { roughness: .28, plain: true }), x, y, z, false); o.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3); o.scale.y = .65; return o; };
const gloss = (c, o = {}) => ({ roughness: .18, envMapIntensity: 1.3, plain: true, ...o });
function berry(p, x, y, z, s = 1) {
  const g = group(p, x, y, z, rnd() * 6); g.scale.setScalar(s);
  mesh(g, G('straw', () => new THREE.LatheGeometry([[0, 0], [.022, .008], [.048, .035], [.06, .062], [.052, .084], [.028, .095], [0, .09]].map(([a, b]) => new THREE.Vector2(a, b)), 18)), M(0xc8141c, gloss()), 0, 0, 0);
  for (let i = 0; i < 16; i++) { const a = i * 2.4, h = .025 + (i % 5) * .012, r = h < .06 ? .025 + h * .6 : .058 - (h - .06) * .2; ball(g, .0045, 0xf2d36b, Math.cos(a) * r, h, Math.sin(a) * r).castShadow = false; }
  for (let i = 0; i < 5; i++) { const l = ball(g, .022, C.leaf, Math.cos(i * 1.26) * .022, .096, Math.sin(i * 1.26) * .022); l.scale.set(1.4, .25, .6); l.rotation.y = -i * 1.26; }
}
function donut(p, x, y, z) {
  const g = group(p, x, y, z);
  const d = mesh(g, G('donut', () => new THREE.TorusGeometry(.075, .042, 16, 32)), M(0xd8892f, { roughness: .2, plain: true }), 0, .038, 0); d.rotation.x = Math.PI / 2;
}
function cinnamon(p, x, y, z) {
  const g = group(p, x, y, z, rnd() * 6);
  const path = new THREE.CatmullRomCurve3(Array.from({ length: 40 }, (_, i) => { const a = i / 39 * 16, r = .012 + i / 39 * .1; return new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r); }));
  mesh(g, G('roll', () => new THREE.TubeGeometry(path, 120, .026, 8)), M(C.crust), 0, .03, 0);
  mesh(g, G('icing', () => new THREE.TubeGeometry(path, 120, .01, 6)), M(0xfff6e6, { roughness: .25, plain: true }), 0, .056, 0);
}
function croissant(p, x, y, z) {
  const g = group(p, x, y, z, (rnd() - .5) * .5);
  for (let i = -3; i <= 3; i++) { const k = 1 - Math.abs(i) * .2, s = ball(g, .06, i % 2 ? C.crust : C.dough, i * .037, .05 * k, i * i * .007); s.scale.set(.75, k, k * 1.25); s.rotation.y = -i * .25; }
}
function cookie(p, x, y, z, base = C.dough, chip = C.choco, s = 1) {
  const g = group(p, x, y, z); g.scale.setScalar(s);
  baked(g, base, 0, .028, 0, .165, .05, .165, (rnd() * 4) | 0);
  for (let i = 0; i < 7; i++) { const a = rnd() * 6.3, r = Math.sqrt(rnd()) * .115; chunk(g, .03, chip === C.cream ? 0xf4e4c1 : 0x3a190b, Math.cos(a) * r, .074 - r * .12, Math.sin(a) * r); }
}
function biscuit(p, x, y, z) {
  const g = group(p, x, y, z, rnd());
  const geom = G('biscuit', () => { const sh = new THREE.Shape(); for (let i = 0; i <= 96; i++) { const a = i / 96 * 6.283, r = .105 + Math.abs(Math.sin(a * 7)) * .014; i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(r, 0); } const e = new THREE.ExtrudeGeometry(sh, { depth: .025, bevelEnabled: true, bevelSize: .008, bevelThickness: .012, bevelSegments: 3, curveSegments: 4 }); e.rotateX(-Math.PI / 2); const u = e.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 3 + .5, u.getY(i) * 3 + .5); return e; });
  mesh(g, geom, M(C.dough), 0, .012, 0);
  for (const [a, b] of [[0, 0], [.045, .02], [-.045, -.02], [.015, -.048], [-.015, .048]]) ball(g, .008, 0x8a5522, a, .049, b).scale.y = .4;
}
function cupcake(p, x, y, z, top) {
  const g = group(p, x, y, z);
  mesh(g, G('liner', () => { const e = new THREE.CylinderGeometry(.11, .082, .13, 56, 1), a = e.attributes.position; for (let i = 0; i < a.count; i++) { const t = Math.atan2(a.getZ(i), a.getX(i)), k = 1 + Math.abs(Math.sin(t * 14)) * .07; a.setX(i, a.getX(i) * k); a.setZ(i, a.getZ(i) * k); } e.computeVertexNormals(); return e; }), M(C.crust, { roughness: .9 }), 0, .065, 0);
  mesh(g, G('swirl', () => { const e = new THREE.LatheGeometry([[0, 0], [.118, 0], [.128, .022], [.092, .042], [.102, .062], [.066, .082], [.072, .1], [.036, .12], [.03, .14], [0, .17]].map(([a, b]) => new THREE.Vector2(a, b)), 40), a = e.attributes.position; for (let i = 0; i < a.count; i++) { const t = Math.atan2(a.getZ(i), a.getX(i)), k = 1 + Math.sin(t * 8 + a.getY(i) * 70) * .09; a.setX(i, a.getX(i) * k); a.setZ(i, a.getZ(i) * k); } e.computeVertexNormals(); return e; }), M(top, { roughness: .42, plain: true }), 0, .128, 0);
  berry(g, 0, .27, 0, .55);
}
function cake(p, x, y, z, side, top, r = .42, tiers = 1) {
  const g = group(p, x, y, z); let h = 0;
  cyl(g, r * .5, r * .65, .12, C.white, 0, .06, 0); h = .12; cyl(g, r * 1.18, r * 1.18, .04, C.white, 0, h + .02, 0, 36); h += .04;
  for (let t = 0; t < tiers; t++) {
    const rr = r * (1 - t * .32), th = .34;
    cyl(g, rr, rr, th, side, 0, h + th / 2, 0, 56, { roughness: .45, plain: true }); cyl(g, rr * 1.02, rr * 1.02, .06, top, 0, h + th, 0, 56, gloss());
    for (let i = 0; i < 13; i++) { const a = i / 13 * 6.283; const dl = .05 + rnd() * .14; box(g, .07, dl, .07, top, Math.cos(a) * rr, h + th - dl / 2, Math.sin(a) * rr, .035, gloss()); }
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; const bx = Math.cos(a) * rr * .72, bz = Math.sin(a) * rr * .72; if (top === C.white || top === C.berry) berry(g, bx, h + th + .025, bz, 1 - t * .2); else ball(g, .045 * (1 - t * .2), 0xd9902a, bx, h + th + .055, bz, gloss()); }
    h += th + .02;
  }
}
function tray(p, x, y, z, kind) {
  const g = group(p, x, y, z);
  if (kind === 'kunafa') {
    cyl(g, .55, .52, .07, C.steel, 0, .035, 0, 36, { metalness: .6, roughness: .35 }); cyl(g, .5, .5, .1, 0xe98a24, 0, .1, 0, 36);
    for (let i = 0; i < 160; i++) { const a = rnd() * 6.3, r = Math.sqrt(rnd()) * .47; const s = box(g, .09, .012, .014, rnd() > .5 ? 0xf3a63a : 0xd9741b, Math.cos(a) * r, .155, Math.sin(a) * r, 0); s.rotation.y = rnd() * 6; s.castShadow = false; }
    cyl(g, .14, .14, .02, C.pist, 0, .165, 0); return;
  }
  box(g, 1.1, .07, .8, C.steel, 0, .035, 0, .03, { metalness: .6, roughness: .35 });
  for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) {
    const px = -.4 + i * .2, pz = -.27 + j * .18;
    if (kind === 'basbousa') { box(g, .17, .09, .15, 0xdc9a3a, px, .115, pz, .02, { roughness: .24 }); const n = ball(g, .028, 0xf1dcae, px, .17, pz); n.scale.set(1.3, .55, .8); n.rotation.y = rnd() * 3; }
    else if (kind === 'baklava') { const d = group(g, px, .07, pz, Math.PI / 4); for (let k = 0; k < 6; k++) box(d, .12 - (k % 2) * .006, .016, .12 - (k % 2) * .006, k % 2 ? 0xc8842d : 0xdc9a3a, 0, .01 + k * .019, 0, .004, { roughness: .25 }); box(d, .06, .015, .06, C.pist, 0, .117, 0, .005); }
    else if (kind === 'maamoul') { baked(g, 0xe8c48a, px, .095, pz, .082, .055, .082, (i + j) % 4); }
    else if (kind === 'ghoraiba') { cyl(g, .07, .085, .07, 0xf6e2b8, px, .105, pz, 14); ball(g, .024, C.pist, px, .15, pz); }
  }
}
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
  const t = canvasTex(600, 360, (c, w, h) => { c.fillStyle = '#4a1e0c'; c.fillRect(0, 0, w, h); c.strokeStyle = '#e8a22e'; c.lineWidth = 10; c.strokeRect(24, 24, w - 48, h - 48); c.textAlign = 'center'; c.fillStyle = '#fbf3e4'; c.direction = 'rtl'; c.font = '800 80px Alexandria'; c.fillText(ar, w / 2, 170, 500); c.direction = 'ltr'; c.fillStyle = '#e8a22e'; c.font = '900 66px Archivo'; c.fillText(en, w / 2, 280, 500); });
  plane(p, 1.5, .9, t, x, y, z, ry, { transparent: false });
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
  floor(4, 3, tiles('#f8ecd4', '#eed7a8', 1)); floor(-4, 3, tiles('#f6e6d0', '#d99a72', 1.5)); floor(-4, -3, tiles('#efe9df', '#c9bdae', 2)); floor(4, -3, tiles('#fbeae6', '#efc3c0', 1));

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
  box(facade, 4.9, 1.45, .26, C.cocoa, 0, 3.85, 0, .06);
  const sm = plane(facade, 4.4, 1.29, signTex(null, '#fbf3e4', '#e8a22e', false), 0, 3.85, .15);
  neon.push({ m: sm.material, map: true });
  const badge = canvasTex(720, 720, x => x.drawImage(logo, 0, 0, 720, 720));
  const bm = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: badge, transparent: true, alphaTest: .4, toneMapped: false })); bm.position.set(0, 3.95, .24); facade.add(bm);
  const tube = M(0xff6f86, { emissive: 0xff3f66, emissiveIntensity: 2 });
  const tubes = [];
  for (const [w, h, x, y] of [[5.1, .06, 0, 4.62], [5.1, .06, 0, 3.08], [.06, 1.54, -2.55, 3.85], [.06, 1.54, 2.55, 3.85]]) tubes.push(mesh(facade, new THREE.BoxGeometry(w, h, .08), tube, x, y, .16, false));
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
  plant(world, -2.2, 6.6); plant(world, 2.2, 6.6); plant(world, 7.4, 6.8, 1.3); plant(world, -7.4, 6.8, 1.2);
  // delivery scooter
  const sc = group(world, 4.4, 0, 8, -.25);
  for (const s of [-.55, .55]) { const w = mesh(sc, new THREE.TorusGeometry(.24, .09, 10, 24), M(C.cocoa), s, .33, 0); cyl(sc, .09, .09, .2, C.steel, s, .33, 0, 12).rotation.x = Math.PI / 2; }
  box(sc, .9, .14, .34, C.berry, 0, .4, 0, .07); box(sc, .5, .4, .36, C.berry, -.35, .62, 0, .14); box(sc, .5, .1, .3, C.cocoa, -.3, .88, 0, .05); box(sc, .12, .75, .36, C.berry, .52, .72, 0, .06).rotation.z = .18; box(sc, .06, .06, .6, C.cocoa, .46, 1.14, 0, .02);
  box(sc, .6, .5, .55, C.butter, -.75, 1.12, 0, .07);
  for (const s of [.281, -.281]) plane(sc, .42, .42, canvasTex(256, 256, x => drawMark(x, 128, 128, 105, '#fbf3e4')), -.75, 1.12, s, s > 0 ? 0 : Math.PI);
  // chalk board
  const ab = group(world, 2.9, 0, 7.3, -.3); box(ab, .8, 1.1, .08, C.wood, 0, .6, 0); plane(ab, .68, .94, canvasTex(340, 470, (x, w, h) => { x.fillStyle = '#2b2320'; x.fillRect(0, 0, w, h); drawMark(x, 170, 120, 75); x.textAlign = 'center'; x.fillStyle = '#fbf3e4'; x.direction = 'rtl'; x.font = '800 50px Alexandria'; x.fillText('طالع من', 170, 280); x.fillText('الفرن', 170, 350); x.fillStyle = '#e8a22e'; x.font = '900 44px Archivo'; x.direction = 'ltr'; x.fillText('FRESH TODAY', 170, 430); }), 0, .6, .05);

  /* ---- cookie wall: x+ ---- */
  const cw = group(world, 7.72, 0, 3, -Math.PI / 2), cws = group(stock, 7.72, 0, 3, -Math.PI / 2);
  for (const y of [.85, 1.55, 2.25]) { const g = group(cw, 0, 0, 0); wallShelf(g, 5.2, y); }
  for (let i = 0; i < 11; i++) { const x = -2.3 + i * .46; if (i % 3 === 0) jar(cws, x, 2.29, 0, C.dough); else if (i % 3 === 1) jar(cws, x, 2.29, 0, C.butter); else jar(cws, x, 2.29, 0, C.choco); }
  for (let i = 0; i < 6; i++) bagBox(cws, -2.15 + i * .86, 1.59, 0, 1.15);
  for (let i = 0; i < 12; i++) { const x = -2.3 + i * .42; cookie(cws, x, .89, .02, i % 4 < 2 ? C.dough : C.choco, i % 4 < 2 ? C.choco : C.cream); cookie(cws, x + .03, .96, .02, i % 4 < 2 ? C.dough : C.choco, i % 4 < 2 ? C.choco : C.cream, .9); }
  frame(cw, 0, 3.22, -.14, 0, 'طازة كل يوم', 'BAKED DAILY');
  counter(world, 4.2, 2.6, 2.4, 1.1);
  const is = group(stock, 4.2, .95, 2.6);
  for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) cookie(is, -.85 + i * .25, 0, -.28 + j * .28);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) biscuit(is, .45 + i * .2, 0, -.28 + j * .28);
  plant(world, 7.3, .6); plant(world, 1, 5.4, .8);

  /* ---- oriental corner: x- ---- */
  const ow = group(world, -7.7, 0, 3, Math.PI / 2), ows = group(stock, -7.7, 0, 3, Math.PI / 2);
  wallShelf(ow, 5.2, 1.6); wallShelf(ow, 5.2, 2.3);
  for (let i = 0; i < 4; i++) tray(ows, -1.95 + i * 1.3, 1.65, 0, ['maamoul', 'ghoraiba', 'baklava', 'basbousa'][i]);
  for (let i = 0; i < 9; i++) jar(ows, -2.2 + i * .55, 2.34, 0, i % 2 ? C.pist : 0x9a5b2b);
  frame(ow, 0, 3.25, -.14, 0, 'حلويات شرقي', 'ORIENTAL');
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
  for (let r = 0; r < 4; r++) { box(rk, 1.4, .04, .58, C.steel, 0, .35 + r * .5, 0, .01, { metalness: .7, roughness: .35 }); for (let i = 0; i < 5; i++) [croissant, donut, cinnamon, cookie][r](rk, -.52 + i * .26, .37 + r * .5, 0); }
  counter(world, -4.2, -2.4, 2.8, 1.25);
  const bd = group(world, -4.2, .95, -2.4);
  box(bd, 1.2, .025, .8, 0xf1e2c4, -.45, .012, 0, .01); cyl(bd, .36, .36, .035, C.dough, -.5, .042, 0, 36);
  const pin = cyl(bd, .075, .075, .8, C.wood, -.45, .12, .12, 20); pin.rotation.z = Math.PI / 2; pin.rotation.y = .5;
  for (const s of [-.5, .5]) { const h = cyl(bd, .035, .035, .16, C.crust, -.45 + Math.cos(.5) * s, .12, .12 - Math.sin(.5) * s, 10); h.rotation.z = Math.PI / 2; h.rotation.y = .5; }
  const mx = group(bd, .75, 0, -.05); box(mx, .42, .09, .34, C.butter, 0, .045, 0, .04); box(mx, .13, .42, .24, C.butter, .14, .27, 0, .05); box(mx, .46, .17, .24, C.butter, -.02, .52, 0, .08); cyl(mx, .15, .1, .2, C.steel, -.1, .19, 0, 24, { metalness: .8, roughness: .25 }); cyl(mx, .015, .015, .16, C.steel, -.1, .36, 0, 8);
  for (let i = 0; i < 3; i++) ball(bd, .06, C.white, .25 + i * .12, .05, .34).scale.y = 1.35;
  const sack = (x, z, s) => { const g = group(world, x, 0, z, rnd()); g.scale.setScalar(s); box(g, .6, .8, .45, 0xe9d7b0, 0, .4, 0, .2); box(g, .3, .14, .2, 0xe9d7b0, 0, .85, 0, .06); plane(g, .34, .34, canvasTex(256, 256, x2 => drawMark(x2, 128, 128, 105)), 0, .42, .231); };
  sack(-7.4, -5.2, 1.15); sack(-7.35, -4.3, .9);
  frame(world, -7.98, 2.1, -2.4, Math.PI / 2, 'مطبخ البيت', 'HOME KITCHEN');

  /* ---- cake studio: back right ---- */
  const back = group(world, 4, 0, -5.7), bs = group(stock, 4, 0, -5.7);
  wallShelf(back, 5.6, 1.75);
  for (let i = 0; i < 9; i++) cupcake(bs, -2.4 + i * .6, 1.79, 0, [C.cream, C.berry, C.choco, C.butter][i % 4]);
  const bt = plane(back, 2.9, .85, signTex('#4a1e0c', '#fbf3e4', '#e8a22e'), 0, 2.65, -.18); neon.push({ m: bt.material, map: true });
  const tube2 = M(0xffd56a, { emissive: 0xffb521, emissiveIntensity: 2 }); for (const y of [2.18, 3.12]) mesh(back, new THREE.BoxGeometry(3.1, .045, .05), tube2, 0, y, -.16, false); neon.push({ m: tube2, i: 2 });
  point('neon', 4, 2.6, -4.6, 0xffc14d, 4, 5);
  counter(world, 4, -4.6, 5, .8);
  const cc = group(stock, 4, .95, -4.6); cake(cc, -1.8, 0, 0, C.choco, C.cocoa, .4); cake(cc, 0, 0, 0, C.cream, C.berry, .48, 3); cake(cc, 1.8, 0, 0, 0xf6b8bf, C.white, .4);
  counter(world, 4, -2.3, 2.4, 1.0, 0, C.butter);
  const t2 = group(stock, 4, .95, -2.3); for (const [a, b] of [[-.85, -.15], [-.3, .15]]) waffle(t2, a, 0, b);
  for (const [a, b] of [[.35, -.18], [.68, -.18], [.51, .16], [.9, .14]]) brownie(t2, a, 0, b);
  for (let i = 0; i < 5; i++) bagBox(stock, 7.4, .28 * 0 + (i % 3) * .31, -4.6 + Math.floor(i / 3) * .6);
  plant(world, 7.3, -1); plant(world, .8, -5.3, 1.1);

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
  return { animate, world, stock, facade, shutter, slats, neon, bulbs, points, tubes };
}
