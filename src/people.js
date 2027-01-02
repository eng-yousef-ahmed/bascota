// موظفين 3D بمفاصل: الجسم من MakeHuman (CC0) والوش من صورهم. شوف tools/build_people.py
import * as THREE from 'three';
import { BRAND, num } from './brand.js';
import DATA from './people/people.json';

const V = THREE.Vector3, Q = THREE.Quaternion;
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const [HIPS, SPINE, CHEST, NECK, HEAD, UAL, FAL, HAL, UAR, FAR, HAR, THL, SHL, FTL, THR, SHR, FTR] = Array.from({ length: 17 }, (_, i) => i);
const dec = (s, T) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new T(u.buffer); };
const lerpA = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
const HAIR = { baker: 0x8d857c, door: 0x1c120c, rider: 0x1c120c, girl: 0x23150d, cashier: 0x23150d, server: 0x17100b };

export default function makePeople({ group, mesh, M, canvasTex, drawMark }) {
  const COCOA = num(BRAND.colors.cocoa), CREAM = 0xeadfc6, BUTTER = num(BRAND.colors.butter), WHITE = 0xf6f3ec;
  const cloth = (c, r = .92) => M(c, { roughness: r, plain: true, side: THREE.DoubleSide });
  const loader = new THREE.TextureLoader(), faceMats = {}, geos = {};
  const cap = (g, r, len, m, x, y, z) => mesh(g, new THREE.CapsuleGeometry(r, len, 6, 14), m, x, y, z);
  const sph = (g, r, m, x, y, z) => mesh(g, new THREE.SphereGeometry(r, 24, 16), m, x, y, z);
  const faceMat = k => faceMats[k] || (faceMats[k] = (() => {
    const t = loader.load(DATA[k].face); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const m = new THREE.MeshStandardMaterial({ color: new THREE.Color(k === 'cashier' ? 0x4a2a1c : DATA[k].skin), map: t, roughness: .62, envMapIntensity: .5 });
    m.onBeforeCompile = s => {
      s.vertexShader = 'attribute float fw; varying float vFw;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvFw = fw;');
      s.fragmentShader = 'varying float vFw;\n' + s.fragmentShader.replace('#include <map_fragment>', 'diffuseColor.rgb = mix(diffuseColor.rgb, texture2D(map, vMapUv).rgb, vFw);');
    };
    m.customProgramCacheKey = () => 'face';
    return m;
  })());
  const geo = (k, i) => geos[k + i] || (geos[k + i] = (() => {
    const d = DATA[k].groups[i], g = new THREE.BufferGeometry(), p = dec(d.p, Int16Array);
    g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(p, v => v / 10000), 3));
    g.setIndex(new THREE.BufferAttribute(dec(d.i, Uint16Array), 1));
    g.setAttribute('skinIndex', new THREE.BufferAttribute(dec(d.si, Uint8Array), 4));
    g.setAttribute('skinWeight', new THREE.BufferAttribute(dec(d.sw, Uint8Array), 4, true));
    if (d.uv) { g.setAttribute('uv', new THREE.BufferAttribute(Float32Array.from(dec(d.uv, Int16Array), v => v / 10000), 2)); g.setAttribute('fw', new THREE.BufferAttribute(dec(d.fw, Uint8Array), 1, true)); }
    g.computeVertexNormals(); return g;
  })());

  // ---------- الهيكل ----------
  function body(parent, name, o = {}) {
    const D = DATA[name], rest = D.pivots.map(p => new V(...p)), g = group(parent, 0, 0, 0); g.userData.live = true;
    const bones = rest.map(() => new THREE.Bone());
    bones.forEach((b, i) => { const p = D.parents[i]; if (p < 0) b.position.copy(rest[i]); else { b.position.subVectors(rest[i], rest[p]); bones[p].add(b); } });
    g.add(bones[0]); g.updateMatrixWorld(true);
    const skeleton = new THREE.Skeleton(bones);
    const look = { shirt: cloth(o.shirt ?? CREAM), pants: cloth(0x262326), shoes: cloth(0x17110d, .5), apron: cloth(COCOA), skin: M(new THREE.Color(D.skin).getHex(), { roughness: .62, plain: true }), hair: cloth(HAIR[name], .75), hijab: cloth(0x4a2a1c, .85), hat: cloth(o.hatColor ?? WHITE) };
    D.groups.forEach((d, i) => { const m = new THREE.SkinnedMesh(geo(name, i), d.m === 'face' ? faceMat(name) : look[d.m]); m.frustumCulled = false; m.userData.keep = true; g.add(m); m.bind(skeleton); });

    // حاجات بتتركب على عضمة: مكانها بإحداثيات الجسم
    const on = (bone, obj, x, y, z) => { obj.position.set(x, y, z).sub(rest[bone]); obj.userData.keep = true; bones[bone].add(obj); return obj; };
    const part = (bone, ge, mat, x, y, z) => on(bone, new THREE.Mesh(ge, mat), x, y, z);
    const H = D.head, cy = H.eye + .052, dome = (mat, grow, high, y = cy) => { const m = part(HEAD, new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), mat, 0, y, H.cz - .012); m.scale.set(H.rx * grow, high, H.rz * grow); return m; };
    const top = H.top - cy;
    if (o.hat === 'chef') { const w = cloth(WHITE);
      part(HEAD, new THREE.CylinderGeometry(1, .96, .11, 32, 1, true), w, 0, cy + .075, H.cz - .012).scale.set(H.rx * 1.08, 1, H.rz * 1.05);
      const puff = (x, y, z, r) => { const p = part(HEAD, new THREE.SphereGeometry(r, 20, 14), w, x, y, z + H.cz - .012); p.scale.y = .82; };
      puff(0, cy + .175, 0, .095); for (let i = 0; i < 7; i++) puff(Math.cos(i * .9) * .065, cy + .155, Math.sin(i * .9) * .065, .058);
    }
    if (o.hat === 'cap') { const br = part(HEAD, new THREE.CylinderGeometry(.07, .07, .008, 24, 1, false, -Math.PI / 2, Math.PI), cloth(o.hatColor ?? WHITE), 0, H.eye + .066, H.cz + H.rz - .004); br.rotation.x = .16; br.scale.z = .75; }
    if (o.hat === 'helmet') { const h = M(0xfbf3e4, { roughness: .18, metalness: .2, envMapIntensity: 1.5, plain: true, side: THREE.DoubleSide });
      dome(h, 1.3, top + .065, cy); part(HEAD, new THREE.TorusGeometry(1, .075, 8, 40), cloth(COCOA), 0, cy + .004, H.cz - .012).rotation.x = Math.PI / 2; const t = bones[HEAD].children.at(-1); t.scale.set(H.rx * 1.3, H.rz * 1.3, .14); }
    if (name === 'cashier') part(CHEST, new THREE.CylinderGeometry(.068, .17, .17, 28, 1, true), look.hijab, 0, rest[NECK].y - .055, rest[NECK].z + .01).scale.z = .78;
    const badgeM = new THREE.MeshStandardMaterial({ transparent: true, roughness: .8, map: canvasTex(256, 256, x => drawMark(x, 128, 128, 112)) });
    part(CHEST, new THREE.PlaneGeometry(.13, .13), badgeM, ...D.badge).rotation.x = -.04;

    // ---------- الحركة: سينماتيكا عكسية ----------
    const qw = rest.map(() => new Q()), at = rest.map(p => p.clone()), q = new Q(), a = new V(), b = new V(), X = new V(1, 0, 0), Y = new V(0, 1, 0);
    const set = (i, world) => { qw[i].copy(world); const p = D.parents[i]; bones[i].quaternion.copy(p < 0 ? world : q.copy(qw[p]).invert().multiply(world)); };
    const fk = i => { const p = D.parents[i]; at[i].subVectors(rest[i], rest[p]).applyQuaternion(qw[p]).add(at[p]); };
    const aim = (i, from, to, base) => new Q().setFromUnitVectors(a.copy(from).applyQuaternion(base).normalize(), b.copy(to).normalize()).multiply(base);
    function limb(up, low, end, target, pole, endQ) {
      fk(up);
      const d1 = rest[low].clone().sub(rest[up]), d2 = rest[end].clone().sub(rest[low]), l1 = d1.length(), l2 = d2.length();
      const u = target.clone().sub(at[up]), d = THREE.MathUtils.clamp(u.length(), Math.abs(l1 - l2) + .01, l1 + l2 - .002); u.normalize();
      const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
      const n = pole.clone().addScaledVector(u, -pole.dot(u)).normalize(), elbow = at[up].clone().addScaledVector(u, x).addScaledVector(n, h);
      const par = qw[D.parents[up]];
      set(up, aim(up, d1, elbow.clone().sub(at[up]), par)); fk(low);
      set(low, aim(low, d2, at[up].clone().addScaledVector(u, d).sub(elbow), qw[up])); fk(end);
      set(end, endQ || qw[low]);
    }
    const armLen = rest[UAL].distanceTo(rest[FAL]) + rest[FAL].distanceTo(rest[HAL]);
    // p: { bend, twist, hipY, hipZ, headY, headX, handL, handR, footL, footR }
    function pose(p) {
      at[HIPS].copy(rest[HIPS]).add(new V(p.sway || 0, p.hipY || 0, p.hipZ || 0)); bones[HIPS].position.copy(at[HIPS]);
      set(HIPS, new Q().setFromAxisAngle(Y, p.twist || 0));
      set(SPINE, new Q().setFromAxisAngle(X, (p.bend || 0) * .55).premultiply(qw[HIPS])); fk(SPINE);
      set(CHEST, new Q().setFromAxisAngle(X, (p.bend || 0) * .45).premultiply(qw[SPINE]).multiply(new Q().setFromAxisAngle(Y, -(p.twist || 0) * 2))); fk(CHEST);
      set(NECK, qw[CHEST]); fk(NECK);
      set(HEAD, new Q().setFromEuler(new THREE.Euler(p.headX || 0, p.headY || 0, 0, 'YXZ'))); fk(HEAD);
      for (const [s, up, low, end, key] of [[1, UAL, FAL, HAL, 'handL'], [-1, UAR, FAR, HAR, 'handR']]) {
        fk(up);
        const t = p[key] || new V(at[up].x + s * .075, at[up].y - armLen * .965, at[up].z + .045);
        limb(up, low, end, t, p[key + 'Pole'] || new V(s * .8, -.15, -1));
      }
      for (const [s, up, low, end, key] of [[1, THL, SHL, FTL, 'footL'], [-1, THR, SHR, FTR, 'footR']]) {
        fk(up);
        limb(up, low, end, p[key] || new V(rest[end].x + s * .012, rest[end].y, rest[end].z), new V(s * .06, 0, 1), new Q());
      }
    }
    pose({});
    return { g, rest, pose, at, armLen };
  }

  // ---------- الحاجات اللي في الإيد ----------
  const logoLabel = () => new THREE.MeshStandardMaterial({ roughness: .8, map: canvasTex(256, 160, x => { x.fillStyle = '#f3e3c6'; x.fillRect(0, 0, 256, 160); drawMark(x, 128, 80, 72); }) });
  const prop = (g, kind) => {
    const o = group(g); o.userData.live = true;
    const add = (ge, m, x, y, z) => { const me = new THREE.Mesh(ge, m); me.position.set(x, y, z); me.castShadow = true; me.userData.keep = true; o.add(me); return me; };
    if (kind === 'box') { const c = M(0xf3e3c6, { roughness: .8, plain: true }); add(new THREE.BoxGeometry(.3, .14, .19), c, 0, 0, 0); add(new THREE.PlaneGeometry(.2, .125), logoLabel(), 0, 0, .097);
      add(new THREE.TorusGeometry(.055, .012, 8, 20, Math.PI), c, 0, .07, 0); }
    if (kind === 'tray') { add(new THREE.BoxGeometry(.52, .022, .34), M(0x9b6b3c, { roughness: .6, plain: true }), 0, 0, 0);
      const bread = M(0xc98a45, { roughness: .7, plain: true }); for (let i = 0; i < 6; i++) add(new THREE.SphereGeometry(.072, 18, 12), bread, -.16 + (i % 3) * .16, .045, -.075 + Math.floor(i / 3) * .15).scale.set(1, .62, .85); }
    return o;
  };

  // route: محطات [x, z, ثواني, شغلة, اتجاهه وهو واقف]
  let soft;
  function blob(g, w, d, y = .012) {
    soft ??= new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: canvasTex(128, 128, x => { const r = x.createRadialGradient(64, 64, 4, 64, 64, 64); r.addColorStop(0, 'rgba(40,16,4,.55)'); r.addColorStop(.55, 'rgba(40,16,4,.28)'); r.addColorStop(1, 'rgba(40,16,4,0)'); x.fillStyle = r; x.fillRect(0, 0, 128, 128); }) });
    const m = mesh(g, new THREE.PlaneGeometry(w, d), soft, 0, y, 0); m.rotation.x = -Math.PI / 2; m.userData.keep = true; return m;
  }
  function person(parent, name, route, o = {}) {
    const g = group(parent, route[0][0], 0, route[0][1]); g.userData.live = true;
    blob(g, .75, .62);
    const B = body(g, name, o), R = B.rest, held = o.prop && prop(g, o.prop);
    const ph = route[0][0] * 1.7 + route[0][1], legs = []; let total = 0, look = 0;
    route.forEach((a, i) => { const b = route[(i + 1) % route.length], dist = Math.hypot(b[0] - a[0], b[1] - a[1]), walk = dist / .6;
      legs.push({ t0: total, len: a[2], a, b: a, job: a[3], ry: a[4] ?? 0 }); total += a[2];
      if (walk) { legs.push({ t0: total, len: walk, a, b, job: 'walk', dist, ry: Math.atan2(b[0] - a[0], b[1] - a[1]), from: a[4] ?? 0, to: b[4] ?? 0 }); total += walk; } });

    function step(t) {
      const s = (t + ph * 3 + total * 4) % total, l = legs.find(l => s < l.t0 + l.len) || legs[0], into = s - l.t0, k = into / l.len;
      let ry = l.ry, walk = 0, dist = 0;
      if (l.job === 'walk') {
        g.position.set(l.a[0] + (l.b[0] - l.a[0]) * k, 0, l.a[1] + (l.b[1] - l.a[1]) * k);
        walk = sm(0, .45, into) * sm(0, .45, l.len - into); dist = l.dist * k;
        ry = into < .5 ? lerpA(l.from, l.ry, sm(0, .5, into)) : l.len - into < .5 ? lerpA(l.ry, l.to, sm(.5, 0, l.len - into)) : l.ry;
      } else g.position.set(l.a[0], 0, l.a[1]);
      g.rotation.y = ry;

      const w = sm(0, .8, into) * sm(0, .8, l.len - into), br = Math.sin(t * 2.1 + ph);
      const p = { hipY: br * .003, sway: Math.sin(t * .7 + ph) * .012 * (1 - walk), headY: (walk ? 0 : look * w) + Math.sin(t * .9 + ph) * .06, headX: Math.sin(t * 1.7 + ph) * .025, bend: .02 + br * .006 };
      const hand = (side, x, y, z) => new V(side * x, y, z);
      const blend = (key, target) => { const s = key === 'handL' ? 1 : -1, i = key === 'handL' ? UAL : UAR;
        const down = new V(R[i].x + s * .075, R[i].y - B.armLen * .965, R[i].z + .045); p[key] = down.lerp(target, w); };
      let carry = o.prop === 'box' || (o.prop === 'tray' && (l.job === 'walk' || l.job === 'place' || l.job === 'stand'));

      if (walk) {
        const f = dist / .55 * Math.PI, amp = .25 * walk;
        for (const [key, i, off] of [['footL', FTL, 0], ['footR', FTR, Math.PI]]) p[key] = new V(R[i].x, R[i].y + Math.max(0, Math.cos(f + off)) * .11 * walk, R[i].z + Math.sin(f + off) * amp);
        p.hipY = -.04 * walk + Math.abs(Math.cos(f)) * .028 * walk; p.twist = Math.sin(f) * .07 * walk; p.bend = .07 * walk;
        for (const [key, i, off] of [['handL', UAL, Math.PI], ['handR', UAR, 0]]) p[key] = new V(R[i].x + Math.sign(R[i].x) * .08, R[i].y - B.armLen * .93 + Math.abs(Math.sin(f)) * .02, R[i].z + .05 + Math.sin(f + off) * .2 * walk);
      }
      if (l.job === 'knead') {
        p.bend = .02 + .3 * w; p.headX = .28 * w; p.headY = Math.sin(t * .5) * .1;
        for (const [key, side, off] of [['handL', 1, 0], ['handR', -1, Math.PI]]) blend(key, hand(side, .12, .99 + Math.max(0, Math.sin(t * 3.6 + off)) * .1, .4 + Math.cos(t * 3.6 + off) * .07));
      }
      if (l.job === 'work') {
        p.bend = .02 + .16 * w; p.headX = .25 * w;
        blend('handL', hand(1, .16 + Math.sin(t * 1.7) * .1, 1.03 + Math.max(0, Math.sin(t * 3.4)) * .09, .38 + Math.sin(t * 1.3) * .07));
        blend('handR', hand(-1, .16 + Math.sin(t * 1.9 + 2) * .1, 1.03 + Math.max(0, Math.sin(t * 3.4 + 2.5)) * .09, .38 + Math.cos(t * 1.5) * .07));
      }
      let hy = 1.06, hz = .3;
      if (l.job === 'place') { const d = sm(0, .35, k) * (1 - sm(.65, 1, k)); p.bend = .03 + .52 * d; p.hipY -= .08 * d; p.hipZ = -.09 * d; p.headX = .18 * d; hy -= .16 * d; hz += .2 * d; if (!carry) { blend('handL', hand(1, .15, hy, hz)); blend('handR', hand(-1, .15, hy, hz)); } }
      if (l.job === 'offer') { const d = sm(0, .25, k) * (1 - sm(.75, 1, k)); hy += .13 * d; hz += .16 * d; p.bend += .1 * d; p.headX = .08 * d; }
      if (carry) { p.handL = hand(1, o.prop === 'tray' ? .24 : .16, hy - .01, hz - (walk ? .02 : 0)); p.handR = hand(-1, o.prop === 'tray' ? .24 : .16, hy - .01, hz - (walk ? .02 : 0)); }
      if (l.job === 'welcome') {
        const up = new V(R[UAR].x - .24 + Math.sin(t * 6) * .1 * w, R[UAR].y + .2, R[UAR].z + .14);
        blend('handR', up); p.handRPole = new V(-1, -1, -.1); p.headY = look; p.headX = -.03; p.twist = Math.sin(t * .8) * .03;
      }
      B.pose(p);
      if (held) {
        held.visible = carry || (o.prop === 'tray' && l.job === 'knead');
        if (l.job === 'knead') held.position.set(.02, .975, .45); else held.position.set((B.at[HAL].x + B.at[HAR].x) / 2, (B.at[HAL].y + B.at[HAR].y) / 2 + (o.prop === 'box' ? .03 : .02), (B.at[HAL].z + B.at[HAR].z) / 2 + .04);
      }
    }
    // يبص ناحية الزبون (الكاميرا)
    const face = cam => { const a = Math.atan2(cam.position.x - g.position.x, cam.position.z - g.position.z) - g.rotation.y, d = Math.atan2(Math.sin(a), Math.cos(a)); look = Math.abs(d) < 1.6 ? THREE.MathUtils.clamp(d, -.65, .65) : 0; };
    return { g, step, face };
  }
  function rider(parent, x, z, ry) {
    const g = group(parent, x, 0, z, ry); g.userData.live = true;
    const red = M(0xc4321f, { roughness: .2, metalness: .35, envMapIntensity: 1.4, plain: true }), dark = M(0x17120f, { roughness: .75, plain: true }), chrome = M(0xd8dade, { roughness: .15, metalness: .95, plain: true });
    const bike = group(g); bike.userData.live = true; blob(bike, 2.1, .85);
    const rod = (a, b, r, m, p = bike) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A); const o = mesh(p, new THREE.CylinderGeometry(r, r, d.length(), 12), m, 0, 0, 0); o.position.copy(A).add(B).multiplyScalar(.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return o; };
    for (const wx of [-.62, .68]) {
      mesh(bike, new THREE.TorusGeometry(.25, .075, 16, 40), dark, wx, .325, 0);
      mesh(bike, new THREE.TorusGeometry(.175, .018, 10, 32), chrome, wx, .325, 0);
      for (let i = 0; i < 6; i++) { const a = i * Math.PI / 6; rod([wx - Math.cos(a) * .17, .325 - Math.sin(a) * .17, 0], [wx + Math.cos(a) * .17, .325 + Math.sin(a) * .17, 0], .008, chrome); }
      rod([wx, .325, -.09], [wx, .325, .09], .05, chrome);
      mesh(bike, new THREE.TorusGeometry(.355, .035, 8, 24, Math.PI * .7), red, wx, .325, 0).rotation.z = Math.PI * .15;
    }
    for (const s of [-.09, .09]) rod([.68, .325, s], [.48, 1.02, s], .025, chrome);
    cap(bike, .17, .34, red, -.38, .58, 0).rotation.z = Math.PI / 2; // tail body
    cap(bike, .14, .16, red, .02, .66, 0).rotation.z = 1.2; // tank
    mesh(bike, new THREE.BoxGeometry(.6, .06, .3), red, .06, .34, 0); // floor board
    cap(bike, .12, .3, red, .43, .66, 0).rotation.z = -.28; // leg shield
    cap(bike, .075, .5, dark, -.3, .77, 0).rotation.z = Math.PI / 2; // seat
    rod([.48, 1.02, -.3], [.48, 1.02, .3], .022, chrome);
    for (const s of [-.3, .3]) { rod([.48, 1.02, s], [.48, 1.02, s * 1.3], .032, dark); rod([.48, 1.02, s * .8], [.44, 1.17, s * 1.1], .008, chrome); sph(bike, .04, chrome, .44, 1.18, s * 1.1); }
    sph(bike, .1, red, .53, .97, 0);
    sph(bike, .06, M(0xfff3c4, { emissive: 0xffd36a, emissiveIntensity: 1.2, plain: true }), .61, .97, 0);
    sph(bike, .045, M(0xff2a20, { emissive: 0xcc1500, emissiveIntensity: 1, plain: true }), -.75, .62, 0);
    rod([-.25, .35, .17], [-.95, .3, .17], .045, chrome); // exhaust
    // صندوق التوصيل
    mesh(bike, new THREE.BoxGeometry(.5, .5, .52), M(COCOA, { roughness: .5, plain: true }), -.82, 1.1, 0);
    mesh(bike, new THREE.BoxGeometry(.54, .07, .56), M(BUTTER, { roughness: .4, plain: true }), -.82, 1.38, 0);
    const label = new THREE.MeshStandardMaterial({ roughness: .6, map: canvasTex(256, 256, c => { c.fillStyle = '#fbf3e4'; c.fillRect(0, 0, 256, 256); drawMark(c, 128, 128, 100); }) });
    for (const [px, pz, r] of [[-.82, .262, 0], [-.82, -.262, Math.PI], [-1.072, 0, -Math.PI / 2]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(.42, .42), label); m.position.set(px, 1.1, pz); m.rotation.y = r; m.userData.keep = true; bike.add(m); }
    // السواق
    const man = group(bike, 0, 0, 0, Math.PI / 2); man.userData.live = true;
    const B = body(man, 'rider', { shirt: BUTTER, collar: BUTTER, hat: 'helmet' }), R = B.rest;
    let home = x, lean = 0;
    function step(t) {
      const s = (t + 2) % 22; let dx = 0; lean = 0;
      if (s > 10 && s < 15) { const k = (s - 10) / 5; dx = k * k * 17; lean = -.04 * Math.sin(Math.min(1, k * 2.5) * Math.PI); }
      else if (s >= 15 && s < 21) { const k = (s - 15) / 6; dx = -17 * (1 - k) ** 2; lean = .035 * Math.sin(sm(.55, 1, k) * Math.PI); }
      const riding = s > 10 && s < 21, idle = !riding;
      g.position.x = home + dx; g.rotation.z = lean; bike.position.y = Math.sin(t * (riding ? 47 : 31)) * .003;
      const p = { hipY: .91 - R[HIPS].y, hipZ: -.19 - R[HIPS].z, bend: .34, headX: -.18, headY: idle ? -.55 * sm(0, 1.2, s < 10 ? s : 0) * sm(10, 8.5, s) + Math.sin(t * .8) * .12 : 0 };
      p.handL = new V(.3, 1.045, .45); p.handR = new V(-.3, 1.045, .45);
      p.footL = new V(.14, .44, .27); p.footR = new V(-.14, .44, .27);
      B.pose(p);
    }
    return { g, step, face: () => {}, home: (hx, hz) => { home = hx; g.position.set(hx, 0, hz); } };
  }
  return { person, rider };
}
