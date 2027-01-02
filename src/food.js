// أكل بخامات مقصوصة من صور المنتجات نفسها، علشان يبان حقيقي
import * as THREE from 'three';
import { ART as PHOTO } from './photos.js';

export default function makeFood({ G, M, mesh, group, box, cyl, ball, rnd, C }) {
  const imgs = {};
  const img = k => imgs[k] || (imgs[k] = Object.assign(new Image(), { src: PHOTO[k] }));
  const texes = new Map();
  // crop [x0,y0,x1,y1] as fractions of the product photo
  const tex = (k, c, base = '#c98a3c') => {
    const id = k + c; if (texes.has(id)) return texes.get(id);
    const cv = document.createElement('canvas'); cv.width = cv.height = 256;
    const x = cv.getContext('2d'); x.fillStyle = base; x.fillRect(0, 0, 256, 256);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const im = img(k), draw = () => { const W = im.naturalWidth, H = im.naturalHeight; x.drawImage(im, c[0] * W, c[1] * H, (c[2] - c[0]) * W, (c[3] - c[1]) * H, 0, 0, 256, 256); t.needsUpdate = true; };
    im.complete && im.naturalWidth ? draw() : im.addEventListener('load', draw);
    texes.set(id, t); return t;
  };
  const mats = new Map();
  const P = (k, c, o = {}) => { const id = k + c + JSON.stringify(o); if (!mats.has(id)) { const t = tex(k, c); mats.set(id, new THREE.MeshStandardMaterial({ map: t, bumpMap: t, bumpScale: 2.5, roughness: .55, envMapIntensity: .9, ...o })); } return mats.get(id); };

  const CR = {
    choc: [.19, .32, .53, .74], donut: [.18, .08, .82, .93], brTop: [.43, .235, .555, .335], brSide: [.33, .55, .45, .68],
    kunafa: [.04, .43, .4, .7], bkTop: [.28, .2, .56, .42], bkSide: [.26, .5, .54, .72], bsTop: [.28, .43, .58, .55], bsSide: [.32, .62, .5, .73],
    mmg: [.28, .15, .71, .55], mm: [.15, .65, .39, .9], cin: [.31, .45, .65, .89], crs: [.25, .66, .5, .88], fit: [.2, .42, .85, .93],
    waf: [.27, .45, .57, .65], rosC: [.29, .39, .385, .51], rosK: [.67, .06, .765, .19], cake: [.2, .43, .8, .66], cheese: [.33, .4, .62, .6], cheeseTop: [.38, .2, .62, .32],
    loaf: [.43, .22, .8, .34], crumb: [.26, .46, .48, .57], swiss: [.255, .15, .625, .69], swSide: [.29, .2, .4, .45], pan: [.22, .2, .7, .8], danish: [.28, .16, .68, .57],
  };
  // flat top (circle mapped) on a textured side
  const disc = (g, r, h, top, side, y = 0, s = 48, rb = r) => {
    mesh(g, G(`side${r},${rb},${h},${s}`, () => new THREE.CylinderGeometry(r, rb, h, s, 1, true)), side, 0, y + h / 2, 0);
    const t = mesh(g, G(`cap${r},${s}`, () => new THREE.CircleGeometry(r, s)), top, 0, y + h, 0); t.rotation.x = -Math.PI / 2; return t;
  };
  const topUV = (geo, r) => { const p = geo.attributes.position, u = geo.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / r / 2 + .5, -p.getZ(i) / r / 2 + .5); return geo; };
  // soft mound with the photo projected from above
  const dome = (g, key, r, h, m, y = 0, flute = 0) => mesh(g, G(`dome${key}`, () => {
    const e = new THREE.SphereGeometry(r, 40, 18), p = e.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), yy = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), k = 1 + Math.sin(a * (flute || 7)) * (flute ? .05 : .025); p.setXYZ(i, x * k, yy > 0 ? h * Math.pow(yy / r, .6) + Math.sin(x * 90) * Math.sin(z * 80) * h * .03 : yy * h / r * .25, z * k); }
    e.computeVertexNormals(); return topUV(e, r * 1.05);
  }), m, 0, y + h * .25, 0);

  function cookie(p, x, y, z, base, chip, s = 1) {
    const dark = base === C.choco, g = group(p, x, y, z, rnd() * 6.3); g.scale.setScalar(s);
    dome(g, 'cookie', .165, .065, P('choc', CR.choc, dark ? { color: 0x8a5a40 } : {}));
    for (let i = 0; i < 4; i++) { const a = rnd() * 6.3, r = Math.sqrt(rnd()) * .11, c = ball(g, .022, chip === C.cream ? 0xf4e4c1 : 0x2c1208, Math.cos(a) * r, .066 - r * .2, Math.sin(a) * r, { roughness: .25, plain: true }); c.scale.y = .55; }
  }
  function biscuit(p, x, y, z) { // بيتي فور
    const g = group(p, x, y, z, rnd() * 6.3), k = rnd() > .5;
    dome(g, 'rosette', .095, .06, P('butter', k ? CR.rosK : CR.rosC), 0, 9);
  }
  function donut(p, x, y, z) {
    const g = group(p, x, y, z, rnd() * 6.3);
    const d = mesh(g, G('donutP', () => { const e = new THREE.TorusGeometry(.078, .045, 20, 40), a = e.attributes.position, u = e.attributes.uv; for (let i = 0; i < a.count; i++) u.setXY(i, a.getX(i) / .25 + .5, a.getY(i) / .25 + .5); return e; }), P('donut', CR.donut, { roughness: .22 }), 0, .036, 0); d.rotation.x = -Math.PI / 2; d.scale.z = .85;
  }
  function cinnamon(p, x, y, z) {
    const g = group(p, x, y, z, rnd() * 6.3);
    disc(g, .115, .07, P('cinnamon', CR.cin, { roughness: .35 }), P('cinnamon', CR.crs ? CR.cin : CR.cin, { color: 0xd9a066 }), 0, 40, .105);
  }
  function croissant(p, x, y, z) {
    const g = group(p, x, y, z, (rnd() - .5) * .6), m = P('croissant', CR.crs, { roughness: .38, bumpScale: 5 });
    for (let i = -4; i <= 4; i++) { const k = 1 - Math.abs(i) * .17, o = mesh(g, G('crs', () => new THREE.SphereGeometry(.062, 24, 16)), m, i * .033, .052 * k, i * i * .0062); o.scale.set(.5, k, k * 1.2); o.rotation.y = -i * .24; }
  }
  function cupcake(p, x, y, z) { // مافن
    const g = group(p, x, y, z, rnd() * 6.3);
    mesh(g, G('tulip', () => { const e = new THREE.CylinderGeometry(.115, .08, .15, 48, 1, true), a = e.attributes.position; for (let i = 0; i < a.count; i++) if (a.getY(i) > 0) a.setY(i, a.getY(i) + Math.abs(Math.sin(Math.atan2(a.getZ(i), a.getX(i)) * 2)) * .06); e.computeVertexNormals(); return e; }), M(0x4a2a18, { roughness: .8, side: THREE.DoubleSide, plain: true }), 0, .075, 0);
    dome(g, 'muffin', .108, .11, P('muffin', [.47, .24, .72, .5]), .12);
    for (const [a, b] of [[0, 0], [.04, .025], [-.02, .045]]) ball(g, .027, 0x35406e, a, .25, b, { roughness: .35, plain: true });
  }
  function berry(p, x, y, z, s = 1) {
    const g = group(p, x, y, z, rnd() * 6); g.scale.setScalar(s);
    mesh(g, G('straw', () => new THREE.LatheGeometry([[0, 0], [.022, .008], [.048, .035], [.06, .062], [.052, .084], [.028, .095], [0, .09]].map(([a, b]) => new THREE.Vector2(a, b)), 18)), M(0xb80f18, { roughness: .2, plain: true }), 0, 0, 0);
    for (let i = 0; i < 16; i++) { const a = i * 2.4, h = .025 + (i % 5) * .012, r = h < .06 ? .025 + h * .6 : .058 - (h - .06) * .2; ball(g, .0045, 0xf2d36b, Math.cos(a) * r, h, Math.sin(a) * r).castShadow = false; }
    for (let i = 0; i < 5; i++) { const l = ball(g, .022, C.leaf, Math.cos(i * 1.26) * .022, .096, Math.sin(i * 1.26) * .022); l.scale.set(1.4, .25, .6); l.rotation.y = -i * 1.26; }
  }
  const plate = (g, r) => { cyl(g, r, r * .8, .025, 0xfdfcf8, 0, .012, 0, 40, { roughness: .12, plain: true }); };
  function waffle(p, x, y, z) {
    const g = group(p, x, y, z); plate(g, .31); const m = P('waffle', CR.waf, { roughness: .45 });
    for (const [lv, rot] of [[0, 0], [1, .5]]) { const w = group(g, lv * .02, .028 + lv * .062, 0, rot);
      mesh(w, G('wbase', () => new THREE.BoxGeometry(.36, .035, .36)), m, 0, .018, 0);
      for (let i = -2; i <= 2; i++) { mesh(w, G('wbar', () => new THREE.BoxGeometry(.36, .026, .024)), m, 0, .046, i * .084); mesh(w, G('wbar2', () => new THREE.BoxGeometry(.024, .026, .36)), m, i * .084, .047, 0); } }
    berry(g, .03, .15, .02, 1.1); berry(g, -.09, .145, .07, .8);
    for (let i = 0; i < 5; i++) ball(g, .022, 0x2c3766, (rnd() - .5) * .25, .165, (rnd() - .5) * .25, { roughness: .35, plain: true });
  }
  function pancake(p, x, y, z) {
    const g = group(p, x, y, z, rnd() * 6); plate(g, .26);
    for (let i = 0; i < 6; i++) disc(g, .17 - (i % 2) * .008, .032, P('pancake', CR.pan, { roughness: .35 }), P('pancake', CR.pan), .026 + i * .034, 40);
    box(g, .06, .03, .06, 0xffe39a, 0, .245, 0, .008, { roughness: .3, plain: true });
  }
  function brownie(p, x, y, z) {
    const g = group(p, x, y, z, rnd() * .6 - .3), side = P('brownie', CR.brSide, { roughness: .8 });
    mesh(g, G('brw', () => new THREE.BoxGeometry(.25, .14, .25)), side, 0, .07, 0);
    const t = mesh(g, G('brwt', () => new THREE.PlaneGeometry(.25, .25)), P('brownie', CR.brTop), 0, .141, 0); t.rotation.x = -Math.PI / 2;
  }
  function loaf(p, x, y, z, ry = 0) { // كيك إنجليزي
    const g = group(p, x, y, z, ry);
    box(g, .56, .2, .26, C.crust, -.08, .1, 0, .07, { map: tex('pound', CR.loaf), bumpMap: tex('pound', CR.loaf) });
    for (let i = 0; i < 2; i++) { const s = group(g, .27 + i * .08, 0, 0); s.rotation.z = -.3 - i * .25; mesh(s, G('slice', () => new THREE.BoxGeometry(.045, .2, .24)), P('pound', CR.crumb), 0, .1, 0); }
  }
  function swiss(p, x, y, z, ry = 0) {
    const g = group(p, x, y, z, ry), side = P('swiss', CR.swSide), face = P('swiss', CR.swiss);
    mesh(g, G('swc', () => new THREE.CylinderGeometry(.14, .14, .5, 40, 1, true)), side, 0, .14, 0).rotation.x = Math.PI / 2;
    for (const s of [1, -1]) { const f = mesh(g, G('swf', () => new THREE.CircleGeometry(.14, 40)), face, 0, .14, s * .251); if (s < 0) f.rotation.y = Math.PI; }
  }
  function cheesecake(p, x, y, z, ry = 0) {
    const g = group(p, x, y, z, ry); plate(g, .27);
    const sh = new THREE.Shape([new THREE.Vector2(-.2, -.13), new THREE.Vector2(.2, 0), new THREE.Vector2(-.2, .13)]);
    const w = mesh(g, G('wedge', () => { const e = new THREE.ExtrudeGeometry(sh, { depth: .15, bevelEnabled: false }); const u = e.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 2.5 + .5, u.getY(i) * 4); e.rotateX(-Math.PI / 2); return e; }), P('cheesecake', CR.cheese), 0, .026, 0);
    const t = mesh(g, G('wtop', () => new THREE.ShapeGeometry(sh)), M(0xd9902f, { roughness: .3, plain: true }), 0, .178, 0); t.rotation.x = -Math.PI / 2; return w;
  }
  function danish(p, x, y, z) {
    const g = group(p, x, y, z, rnd() * 6.3);
    disc(g, .12, .045, P('danish', CR.danish, { roughness: .3 }), P('croissant', CR.crs), 0, 40, .13);
    for (let i = 0; i < 4; i++) ball(g, .022, i % 2 ? 0x9b1230 : 0x2c3766, Math.cos(i * 1.6) * .03, .056, Math.sin(i * 1.6) * .03, { roughness: .25, plain: true });
  }
  function cake(p, x, y, z, side, top, r = .42, tiers = 1) {
    const g = group(p, x, y, z); let h = 0;
    cyl(g, r * .5, r * .65, .12, C.white, 0, .06, 0); h = .12; cyl(g, r * 1.18, r * 1.18, .04, C.white, 0, h + .02, 0, 48); h += .04;
    const chocolate = side === C.choco;
    const skin = chocolate ? P('choccake', CR.cake, { roughness: .4 }) : M(side, { roughness: .5, plain: true });
    const glaze = { roughness: .12, envMapIntensity: 1.4, plain: true };
    for (let t = 0; t < tiers; t++) {
      const rr = r * (1 - t * .32), th = .34;
      mesh(g, G(`ck${rr}`, () => new THREE.CylinderGeometry(rr, rr, th, 64)), skin, 0, h + th / 2, 0);
      cyl(g, rr * 1.015, rr * 1.015, .045, top, 0, h + th, 0, 64, glaze);
      for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283, dl = .05 + rnd() * .13; const d = mesh(g, G('drip', () => new THREE.CapsuleGeometry(.022, 1, 3, 8)), M(top, glaze), Math.cos(a) * rr, h + th - dl / 2, Math.sin(a) * rr); d.scale.y = dl / 1.04; }
      for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283; ball(g, .035, chocolate ? 0x6b3a22 : C.white, Math.cos(a) * rr, h + .02, Math.sin(a) * rr, { roughness: .45, plain: true }).scale.y = .7; }
      for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283, bx = Math.cos(a) * rr * .76, bz = Math.sin(a) * rr * .76;
        if (top === C.white || top === C.berry) berry(g, bx, h + th + .022, bz, 1 - t * .2);
        else mesh(g, G('rosette3', () => new THREE.LatheGeometry([[0, 0], [.058, 0], [.064, .014], [.042, .028], [.047, .04], [.022, .058], [0, .085]].map(([a, b]) => new THREE.Vector2(a, b)), 20)), M(0x6b3a22, { roughness: .4, plain: true }), bx, h + th + .02, bz); }
      h += th + .02;
    }
  }
  function tray(p, x, y, z, kind) {
    const g = group(p, x, y, z), steel = { metalness: .85, roughness: .22 };
    if (kind === 'kunafa' || kind === 'fiteer') {
      cyl(g, .56, .52, .07, C.steel, 0, .035, 0, 48, steel);
      disc(g, .5, .07, P(kind, kind === 'kunafa' ? CR.kunafa : CR.fit, { roughness: .35, bumpScale: 4 }), P(kind, kind === 'kunafa' ? CR.kunafa : CR.fit), .06, 56);
      if (kind === 'kunafa') for (let i = 0; i < 70; i++) { const a = rnd() * 6.3, r = Math.sqrt(rnd()) * .15; box(g, .022, .012, .016, rnd() > .5 ? 0x8fb04a : 0xaac765, Math.cos(a) * r, .138 + rnd() * .02 * (1 - r * 5), Math.sin(a) * r, 0).rotation.y = rnd() * 6; }
      return;
    }
    box(g, 1.1, .05, .8, C.steel, 0, .025, 0, .02, steel);
    for (const s of [-1, 1]) { box(g, 1.1, .04, .025, C.steel, 0, .065, s * .39, .01, steel); box(g, .025, .04, .8, C.steel, s * .54, .065, 0, .01, steel); }
    for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) {
      const px = -.4 + i * .2, pz = -.27 + j * .18, q = group(g, px, .05, pz, (rnd() - .5) * .12);
      if (kind === 'basbousa' || kind === 'baklava') {
        const b = kind === 'baklava'; if (b) q.rotation.y += Math.PI / 4; const w = b ? .12 : .17, d = b ? .12 : .15, h = b ? .1 : .085;
        mesh(q, G(`sq${kind}`, () => new THREE.BoxGeometry(w, h, d)), P(kind, b ? CR.bkSide : CR.bsSide), 0, h / 2, 0);
        const t = mesh(q, G(`sqt${kind}`, () => new THREE.PlaneGeometry(w, d)), P(kind, b ? CR.bkTop : CR.bsTop, { roughness: .16 }), 0, h + .001, 0); t.rotation.x = -Math.PI / 2;
        if (!b) { const n = ball(q, .026, 0xc98d55, 0, h + .008, 0, { roughness: .5, plain: true }); n.scale.set(1.4, .5, .8); n.rotation.y = rnd() * 3; }
        else for (let k = 0; k < 6; k++) box(q, .016, .01, .014, 0x93b34c, (rnd() - .5) * .05, h + .006, (rnd() - .5) * .05, 0);
      } else if (kind === 'maamoul') dome(q, 'mm', .082, .075, P('maamoul', CR.mm, { roughness: .85 }), 0, 16);
      else { disc(q, .075, .06, P('maamoulg', CR.mmg, { roughness: .45 }), P('maamoulg', CR.mmg, { color: 0xe8b765 }), 0, 32, .085); }
    }
  }
  return { cookie, biscuit, donut, cinnamon, croissant, cupcake, berry, waffle, pancake, brownie, loaf, swiss, cheesecake, danish, cake, tray, tex };
}
