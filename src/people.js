// الموظفين من صورهم: قصاصة واقفة في المكان، بتلف ناحية الكاميرا وبتتحرك
import * as THREE from 'three';
import doorUrl from './staff/door.webp';
import girlUrl from './staff/girl.webp';
import riderUrl from './staff/rider.webp';

const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// قياسات الصور كنِسَب من العرض والطول (v من فوق لتحت)
const KINDS = {
  door: { url: doorUrl, h: 2, aspect: 496 / 900, base: 0, neck: [.5, .2] },
  girl: { url: girlUrl, h: 1.07, aspect: 474 / 820, base: .66, neck: [.55, .21] },
  rider: { url: riderUrl, h: 1.75, aspect: 822 / 960, base: 0, neck: [.45, .165] },
};

export default function makePeople({ group }) {
  const loader = new THREE.TextureLoader(), mats = {};
  const mat = k => mats[k] || (mats[k] = (() => {
    const t = loader.load(KINDS[k].url); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .5, color: 0x8c8c8c, alphaTest: .5, roughness: 1, envMapIntensity: 0, toneMapped: false });
  })());
  const blobTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 8, 64, 64, 64); g.addColorStop(0, 'rgba(40,20,10,.55)'); g.addColorStop(1, 'rgba(40,20,10,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();

  function person(parent, kind, x, z) {
    const K = KINDS[kind], H = K.h, W = H * K.aspect;
    const g = group(parent, x, 0, z); g.userData.live = true; g.rotation.order = 'YXZ';
    const geo = new THREE.PlaneGeometry(W, H, 36, 60); geo.translate(0, K.base + H / 2, 0);
    const mesh = new THREE.Mesh(geo, mat(kind)); mesh.frustumCulled = false; g.add(mesh);
    if (!K.base) { const s = new THREE.Mesh(new THREE.PlaneGeometry(W * 1.15, .7), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false })); s.rotation.x = -Math.PI / 2; s.position.y = .03; s.userData.keep = true; g.add(s); }
    const P = geo.attributes.position, rest = P.array.slice(), ph = x * 1.7 + z;
    // نقطة بالنِسَب → إحداثيات على القصاصة
    const at = (u, v) => [(u - .5) * W, K.base + (1 - v) * H];
    const turn = (p, c, a) => { const dx = p[0] - c[0], dy = p[1] - c[1], s = Math.sin(a), co = Math.cos(a); return [c[0] + dx * co - dy * s, c[1] + dx * s + dy * co]; };
    function step(t) {
      const breath = Math.sin(t * 2.1 + ph), nod = Math.sin(t * .8 + ph) * .035 + Math.sin(t * 2.3 + ph) * .008, sway = Math.sin(t * .9 + ph) * .006;
      const wave = Math.sin(t * 5.5) * .24 * sm(-.3, .4, Math.sin(t * .9 + ph));
      for (let i = 0; i < P.count; i++) {
        let p = [rest[i * 3], rest[i * 3 + 1]];
        const u = p[0] / W + .5, v = 1 - (p[1] - K.base) / H;
        if (kind === 'door') { const w = sm(.72, .85, u) * (1 - sm(.24, .31, v)); if (w) p = turn(p, at(.85, .275), wave * w); }
        if (kind === 'girl') { const w = (1 - sm(.24, .42, u)) * sm(.5, .57, v) * (1 - sm(.68, .76, v)); if (w) { p[0] += Math.sin(t * 2.6) * .022 * w; p[1] += Math.sin(t * 5.2) * .009 * w; } }
        const head = 1 - sm(K.neck[1] - .03, K.neck[1] + .03, v), headX = 1 - sm(.16, .24, Math.abs(u - K.neck[0]));
        if (head * headX) p = turn(p, at(...K.neck), nod * head * headX);
        const chest = sm(.2, .32, v) * (1 - sm(.45, .6, v));
        p[0] += (p[0] - at(K.neck[0], 0)[0]) * .012 * breath * chest; p[1] += .004 * breath * (1 - sm(.45, .7, v));
        if (kind !== 'rider') p[0] += sway * (1 - v);
        else p[1] += Math.sin(t * 34) * .0022;
        P.array[i * 3] = p[0]; P.array[i * 3 + 1] = p[1];
      }
      P.needsUpdate = true;
    }
    function face(cam, lit = 1) {
      mesh.material.emissiveIntensity = .14 + .36 * lit; mesh.material.color.setScalar(.2 + .35 * lit);
      const dx = cam.position.x - g.position.x, dz = cam.position.z - g.position.z, el = Math.atan2(cam.position.y - 1, Math.hypot(dx, dz));
      g.rotation.set(-Math.max(0, el - .6) * .9, Math.atan2(dx, dz), 0);
    }
    return { g, step, face };
  }
  return { person };
}
