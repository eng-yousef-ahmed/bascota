// الموظفين من صورهم: قصاصة واقفة في المكان، بتلف ناحية الكاميرا وبتتحرك
import * as THREE from 'three';
import doorUrl from './staff/door.webp';
import girlUrl from './staff/girl.webp';
import riderUrl from './staff/rider.webp';
import cashierUrl from './staff/cashier.webp';
import bakerUrl from './staff/baker.webp';

const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// قياسات الصور كنِسَب من العرض والطول (v من فوق لتحت)
const KINDS = {
  door: { url: doorUrl, h: 2, aspect: 496 / 900, base: 0, neck: [.5, .2] },
  girl: { url: girlUrl, h: 1.07, aspect: 474 / 820, base: .66, neck: [.55, .21] },
  cashier: { url: cashierUrl, h: 1.86, aspect: 286 / 900, base: 0, neck: [.5, .17] },
  baker: { url: bakerUrl, h: 1.92, aspect: 326 / 900, base: 0, neck: [.5, .15] },
  rider: { url: riderUrl, h: 1.75, aspect: 822 / 960, base: 0, neck: [.45, .165] },
};

// عمق للقصاصة: أبعد نقطة عن الحرف تطلع لقدام أكتر، فيبقى للجسم استدارة وظل
function relief(img, max) {
  const w = 80, h = Math.round(w * img.height / img.width), c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d'); x.drawImage(img, 0, 0, w, h); const a = x.getImageData(0, 0, w, h).data, d = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) d[i] = a[i * 4 + 3] > 128 ? 1e3 : 0;
  const get = (i, j) => (i < 0 || j < 0 || i >= w || j >= h ? 0 : d[j * w + i]);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) d[j * w + i] = Math.min(d[j * w + i], get(i - 1, j) + 1, get(i, j - 1) + 1, get(i - 1, j - 1) + 1.4, get(i + 1, j - 1) + 1.4);
  for (let j = h - 1; j >= 0; j--) for (let i = w - 1; i >= 0; i--) d[j * w + i] = Math.min(d[j * w + i], get(i + 1, j) + 1, get(i, j + 1) + 1, get(i + 1, j + 1) + 1.4, get(i - 1, j + 1) + 1.4);
  return (u, v) => { const k = Math.min(1, get(Math.round(u * (w - 1)), Math.round(v * (h - 1))) / 11); return Math.sqrt(k * (2 - k)) * max; };
}

export default function makePeople({ group }) {
  const loader = new THREE.TextureLoader(), mats = {};
  const mat = k => mats[k] || (mats[k] = (() => {
    const waiting = [], t = loader.load(KINDS[k].url, tx => waiting.forEach(f => f(tx.image))); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const m = new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .4, color: 0x8c8c8c, alphaTest: .5, roughness: .9, envMapIntensity: .15, toneMapped: false });
    const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: t, alphaTest: .5 });
    return { m, depth, ready: f => (t.image?.width ? f(t.image) : waiting.push(f)) };
  })());
  const blobTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 8, 64, 64, 64); g.addColorStop(0, 'rgba(40,20,10,.55)'); g.addColorStop(1, 'rgba(40,20,10,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();

  // route: محطات [x, z, ثواني وقوف, شغلة] والموظف يمشي بينها
  function person(parent, kind, x, z, route) {
    const K = KINDS[kind], H = K.h, W = H * K.aspect, M = mat(kind);
    const g = group(parent, x, 0, z); g.userData.live = true; g.rotation.order = 'YXZ';
    const geo = new THREE.PlaneGeometry(W, H, 36, 64); geo.translate(0, K.base + H / 2, 0);
    const mesh = new THREE.Mesh(geo, M.m); mesh.frustumCulled = false; mesh.castShadow = true; mesh.customDepthMaterial = M.depth; g.add(mesh);
    let shadow; if (!K.base) { shadow = new THREE.Mesh(new THREE.PlaneGeometry(W * 1.15, .6), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false })); shadow.rotation.x = -Math.PI / 2; shadow.position.y = .03; shadow.userData.keep = true; g.add(shadow); }
    const P = geo.attributes.position, rest = P.array.slice(), ph = x * 1.7 + z;
    M.ready(img => { const dz = relief(img, kind === 'rider' ? .14 : .2); for (let i = 0; i < P.count; i++) rest[i * 3 + 2] = dz(rest[i * 3] / W + .5, 1 - (rest[i * 3 + 1] - K.base) / H); });
    const at = (u, v) => [(u - .5) * W, K.base + (1 - v) * H];
    const turn = (p, c, a) => { const dx = p[0] - c[0], dy = p[1] - c[1], s = Math.sin(a), co = Math.cos(a); return [c[0] + dx * co - dy * s, c[1] + dx * s + dy * co]; };

    // جدول اليوم: امشي للمحطة، اقف اشتغل، امشي للي بعدها
    const legs = []; let total = 0;
    (route || []).forEach((a, i) => { const b = route[(i + 1) % route.length], walk = Math.hypot(b[0] - a[0], b[1] - a[1]) / .65;
      legs.push({ t0: total, len: a[2], a, b: a, job: a[3] }); total += a[2];
      if (walk) { legs.push({ t0: total, len: walk, a, b, job: 'walk' }); total += walk; } });
    const now = t => { if (!total) return { job: 'stand', k: 0 }; const s = (t + ph * 3 + total * 4) % total, l = legs.find(l => s < l.t0 + l.len) || legs[0], k = (s - l.t0) / l.len;
      const e = k * k * (3 - 2 * k) * .35 + k * .65; g.position.x = l.a[0] + (l.b[0] - l.a[0]) * e; g.position.z = l.a[1] + (l.b[1] - l.a[1]) * e;
      return { job: l.job, k, dir: Math.sign(l.b[0] - l.a[0]) || Math.sign(l.b[1] - l.a[1]), in: sm(0, .7, s - l.t0) * sm(0, .7, l.t0 + l.len - s) }; };

    // عامل التوصيل: يستنى، يطلع بالمكنة، ويرجع من الناحية التانية
    let home = x, lean = 0;
    function drive(t) {
      const s = (t + 2) % 22; let dx = 0; lean = 0;
      if (s > 10 && s < 15) { const k = (s - 10) / 5; dx = k * k * 17; lean = -.05 * Math.sin(Math.min(1, k * 2.5) * Math.PI); }
      else if (s >= 15 && s < 21) { const k = (s - 15) / 6; dx = -17 * (1 - k) ** 2; lean = .045 * Math.sin(sm(.55, 1, k) * Math.PI); }
      g.position.x = home + dx; return s > 10 && s < 21;
    }

    function step(t) {
      const riding = kind === 'rider' && drive(t), J = kind === 'rider' ? { job: 'ride' } : now(t);
      const walking = J.job === 'walk', gait = t * 6.2 + ph;
      const breath = Math.sin(t * 2.1 + ph), nod = Math.sin(t * .8 + ph) * .03 + (walking ? Math.sin(gait) * .02 : 0);
      const w = J.in ?? 1;
      const bend = J.job === 'place' ? sm(0, .3, J.k) * (1 - sm(.7, 1, J.k)) : J.job === 'knead' ? (.35 + Math.abs(Math.sin(t * 3.4)) * .2) * w : 0;
      const offer = J.job === 'offer' ? sm(0, .25, J.k) * (1 - sm(.75, 1, J.k)) : 0;
      const wave = J.job === 'welcome' ? Math.sin(t * 5.5) * .22 * w : 0;
      g.position.y = walking ? Math.abs(Math.sin(gait)) * .035 : 0;
      g.rotation.z = walking ? Math.sin(gait) * .028 - J.dir * .025 : lean;
      for (let i = 0; i < P.count; i++) {
        let p = [rest[i * 3], rest[i * 3 + 1]], z = rest[i * 3 + 2];
        const u = p[0] / W + .5, v = 1 - (p[1] - K.base) / H, up = 1 - sm(.42, .58, v);
        if (walking && !K.base) { // رجل ترتفع والتانية ثابتة
          const leg = sm(.66, .9, v), side = u < .5 ? 1 : -1, lift = Math.max(0, Math.sin(gait) * side);
          p[1] += lift * .085 * leg; z += lift * .11 * leg; p[0] += Math.sin(gait) * .012 * (1 - leg);
        }
        if (kind === 'door' && wave) { const k = sm(.72, .85, u) * (1 - sm(.24, .31, v)); if (k) p = turn(p, at(.85, .275), wave * k); }
        if (kind === 'girl' && J.job !== 'walk') { const k = (1 - sm(.24, .42, u)) * sm(.5, .57, v) * (1 - sm(.68, .76, v)); if (k) { p[0] += Math.sin(t * 2.6) * .045 * k * w; p[1] += Math.abs(Math.sin(t * 5.2)) * .022 * k * w; } }
        if (offer) { // يمد العلبة أو السبت للزبون
          const k = sm(.2, .34, v) * (1 - sm(.5, .6, v)); z += offer * .34 * k * (1 - sm(.25, .5, Math.abs(u - .5))); p[1] += offer * .05 * k; }
        if (bend) { p[1] -= bend * .22 * up * (.55 + .45 * (1 - v)); z += bend * .3 * up * (1 - v * .7); }
        const head = (1 - sm(K.neck[1] - .03, K.neck[1] + .03, v)) * (1 - sm(.2, .3, Math.abs(u - K.neck[0])));
        if (head) p = turn(p, at(...K.neck), (nod - bend * .07 + offer * .06) * head);
        const chest = sm(.2, .32, v) * (1 - sm(.45, .6, v));
        p[0] += (p[0] - at(K.neck[0], 0)[0]) * .012 * breath * chest; p[1] += .004 * breath * up;
        if (kind === 'rider') p[1] += Math.sin(t * (riding ? 47 : 34)) * (riding ? .004 : .0022);
        P.array[i * 3] = p[0]; P.array[i * 3 + 1] = p[1]; P.array[i * 3 + 2] = z;
      }
      P.needsUpdate = true; geo.computeVertexNormals();
    }
    function face(cam, lit = 1) {
      M.m.emissiveIntensity = .1 + .3 * lit; M.m.color.setScalar(.2 + .4 * lit);
      const dx = cam.position.x - g.position.x, dz = cam.position.z - g.position.z, el = Math.atan2(cam.position.y - 1, Math.hypot(dx, dz));
      g.rotation.x = -Math.max(0, el - .6) * .9; g.rotation.y = Math.atan2(dx, dz);
    }
    return { g, step, face, home: (hx, hz) => { home = hx; g.position.set(hx, 0, hz); } };
  }
  return { person };
}
