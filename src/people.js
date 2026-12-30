// الموظفين بزي البراند، وعامل التوصيل على المكنة
import * as THREE from 'three';

export default function makePeople({ M, mesh, group, canvasTex, drawMark }) {
  const skinM = c => M(c, { roughness: .65, plain: true });
  const cap = (g, r, len, m, x, y, z) => mesh(g, new THREE.CapsuleGeometry(r, len, 6, 14), m, x, y, z);
  const sph = (g, r, m, x, y, z, ...a) => mesh(g, new THREE.SphereGeometry(r, 28, 20, ...a), m, x, y, z);
  const logoM = new THREE.MeshStandardMaterial({ map: null, transparent: true, roughness: .8 });
  const badge = () => { if (!logoM.map) { logoM.map = canvasTex(256, 256, x => drawMark(x, 128, 128, 108)); } return logoM; };
  const face = (skin, beard) => new THREE.MeshStandardMaterial({ roughness: .65, map: canvasTex(512, 256, x => {
    x.fillStyle = '#' + skin.toString(16).padStart(6, '0'); x.fillRect(0, 0, 512, 256);
    const cx = 128; // +z of a three.js sphere
    for (const s of [-1, 1]) {
      x.fillStyle = '#fff'; x.beginPath(); x.ellipse(cx + s * 24, 116, 11, 8, 0, 0, 7); x.fill();
      x.fillStyle = '#3a2213'; x.beginPath(); x.arc(cx + s * 24, 117, 6.5, 0, 7); x.fill();
      x.fillStyle = '#fff'; x.beginPath(); x.arc(cx + s * 24 + 2, 114, 2, 0, 7); x.fill();
      x.strokeStyle = '#2a170c'; x.lineWidth = 5; x.lineCap = 'round'; x.beginPath(); x.moveTo(cx + s * 13, 102); x.quadraticCurveTo(cx + s * 25, 95, cx + s * 37, 101); x.stroke();
      x.fillStyle = 'rgba(220,90,80,.22)'; x.beginPath(); x.ellipse(cx + s * 37, 141, 12, 8, 0, 0, 7); x.fill();
    }
    x.strokeStyle = 'rgba(120,60,35,.5)'; x.lineWidth = 3; x.beginPath(); x.moveTo(cx - 6, 139); x.quadraticCurveTo(cx, 143, cx + 6, 139); x.stroke();
    if (beard) { x.fillStyle = '#2a170c'; x.beginPath(); x.moveTo(cx - 48, 140); x.quadraticCurveTo(cx, 225, cx + 48, 140); x.quadraticCurveTo(cx, 182, cx - 48, 140); x.fill(); }
    x.fillStyle = '#9c3b33'; x.beginPath(); x.moveTo(cx - 18, 154); x.quadraticCurveTo(cx, 176, cx + 18, 154); x.quadraticCurveTo(cx, 160, cx - 18, 154); x.fill();
  }) });

  const COCOA = 0x4a1e0c, CREAM = 0xf7ecd6, BUTTER = 0xe8a22e, PANTS = 0x2f2420;
  function head(g, { skin, hijab, beard, hat = 'chef', hair = 0x23130a }) {
    cap(g, .06, .06, skinM(skin), 0, -.14, 0);
    const h = sph(g, .15, face(skin, beard), 0, 0, 0); h.scale.set(.95, 1.08, .95);
    if (hijab) {
      const m = M(COCOA, { roughness: .85, plain: true, side: THREE.DoubleSide });
      sph(g, .168, m, 0, .006, -.004, Math.PI * .72, Math.PI * 1.56, 0, Math.PI * .8).scale.set(1, 1.09, 1);
      sph(g, .17, m, 0, .014, -.008, 0, Math.PI * 2, 0, Math.PI * .28).scale.set(1, 1.09, 1);
      mesh(g, new THREE.CylinderGeometry(.1, .23, .2, 24, 1, true), m, 0, -.2, -.01);
    } else {
      const m = M(hair, { roughness: .7, plain: true });
      sph(g, .158, m, 0, .012, -.014, 0, Math.PI * 2, 0, Math.PI * .34).scale.set(1, 1.1, 1.02);
      sph(g, .156, m, 0, 0, -.012, Math.PI * 1.05, Math.PI * .9, 0, Math.PI * .72).scale.set(1, 1.08, 1);
      for (const s of [-1, 1]) sph(g, .03, skinM(skin), s * .145, -.005, 0).scale.z = .6;
    }
    if (hat === 'chef') {
      const w = M(0xffffff, { roughness: .85, plain: true });
      mesh(g, new THREE.CylinderGeometry(.122, .116, .1, 28), w, 0, .19, -.01);
      mesh(g, new THREE.CylinderGeometry(.123, .123, .025, 28), M(BUTTER, { plain: true }), 0, .153, -.01);
      sph(g, .1, w, 0, .265, -.01).scale.set(1.25, .8, 1.25);
      for (let i = 0; i < 6; i++) sph(g, .065, w, Math.cos(i * 1.05) * .085, .258, Math.sin(i * 1.05) * .085 - .01);
    }
  }
  function torso(g, o) {
    const shirt = M(o.shirt ?? CREAM, { roughness: .9, plain: true });
    const t = cap(g, .19, .34, shirt, 0, 1.18, 0); t.scale.z = .7;
    cap(g, .17, .06, M(PANTS, { roughness: .9, plain: true }), 0, .9, 0).scale.z = .72;
    const apron = M(COCOA, { roughness: .9, plain: true, side: THREE.DoubleSide });
    mesh(g, new THREE.CylinderGeometry(.202, .235, .68, 24, 1, true, -1.25, 2.5), apron, 0, .93, 0).scale.z = .76;
    mesh(g, new THREE.CylinderGeometry(.2, .202, .17, 24, 1, true, -.72, 1.44), apron, 0, 1.355, 0).scale.z = .76;
    mesh(g, new THREE.TorusGeometry(.2, .014, 8, 40), M(BUTTER, { plain: true }), 0, 1.02, 0).rotation.x = Math.PI / 2; g.children.at(-1).scale.y = .76;
    for (const s of [-1, 1]) { const st = mesh(g, new THREE.BoxGeometry(.026, .14, .012), apron, s * .1, 1.49, .11); st.rotation.z = s * .22; st.rotation.x = -.3; }
    const b = new THREE.Mesh(new THREE.PlaneGeometry(.2, .2), badge()); b.position.set(0, 1.27, .166); g.add(b); b.userData.keep = true;
    sph(g, .045, M(BUTTER, { plain: true }), 0, 1.47, .12).scale.set(1.5, .8, .6); // ياقة
  }
  function arm(g, side, o) {
    const a = group(g, side * .235, 1.4, 0); a.userData.live = true;
    cap(a, .058, .2, M(o.shirt ?? CREAM, { roughness: .9, plain: true }), 0, -.11, 0);
    const f = group(a, 0, -.25, 0); f.userData.live = true; cap(f, .045, .19, skinM(o.skin), 0, -.12, 0); sph(f, .052, skinM(o.skin), 0, -.27, 0);
    a.rotation.z = side * .12; return { a, f };
  }
  // pose: 'wave' | 'serve' | 'work'
  function staff(parent, x, z, ry, o) {
    const g = group(parent, x, 0, z, ry); g.userData.live = true;
    const body = group(g); body.userData.live = true;
    for (const s of [-1, 1]) { cap(body, .075, .66, M(PANTS, { roughness: .9, plain: true }), s * .09, .48, 0); cap(body, .065, .11, M(0x1d130e, { plain: true }), s * .09, .065, .05).rotation.x = Math.PI / 2; }
    torso(body, o);
    const h = group(body, 0, 1.72, .01); h.userData.live = true; head(h, o);
    const L = arm(body, -1, o), R = arm(body, 1, o);
    let tray;
    if (o.pose === 'serve') { L.a.rotation.x = R.a.rotation.x = -.35; L.f.rotation.x = R.f.rotation.x = -1.2; tray = group(body, 0, 1.12, .42); mesh(tray, new THREE.BoxGeometry(.56, .025, .3), M(0xc99663, { plain: true }), 0, 0, 0); o.load?.(tray); }
    if (o.pose === 'work') { L.a.rotation.x = R.a.rotation.x = -.55; L.f.rotation.x = R.f.rotation.x = -.8; }
    const ph = x + z;
    return { g, step(t) {
      body.position.y = Math.sin(t * 2 + ph) * .006; h.rotation.y = Math.sin(t * .6 + ph) * .28; h.rotation.x = Math.sin(t * 1.3 + ph) * .04;
      if (o.pose === 'wave') { R.a.rotation.z = 2.35; R.f.rotation.z = .35 + Math.sin(t * 5) * .4; }
      if (o.pose === 'work') { L.a.rotation.x = -.55 + Math.sin(t * 3) * .12; R.a.rotation.x = -.55 - Math.sin(t * 3) * .12; }
    } };
  }
  function rider(parent, x, z, ry) {
    const g = group(parent, x, 0, z, ry); g.userData.live = true;
    const red = M(0xc4321f, { roughness: .2, metalness: .35, envMapIntensity: 1.4, plain: true }), dark = M(0x17120f, { roughness: .75, plain: true }), chrome = M(0xd8dade, { roughness: .15, metalness: .95, plain: true });
    const bike = group(g); bike.userData.live = true;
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
    const o = { skin: 0xc98c62, shirt: BUTTER, beard: true };
    const man = group(bike);
    for (const s of [-.13, .13]) { rod([-.18, .86, s], [.2, .78, s * 1.3], .08, M(PANTS, { plain: true }), man); rod([.2, .78, s * 1.3], [.27, .42, s * 1.3], .065, M(PANTS, { plain: true }), man); cap(man, .06, .12, dark, .32, .41, s * 1.3).rotation.z = Math.PI / 2; }
    const chest = group(man, -.16, .86, 0); chest.rotation.z = -.22;
    cap(chest, .17, .3, M(BUTTER, { roughness: .8, plain: true }), 0, .28, 0).scale.z = 1.05;
    mesh(chest, new THREE.CylinderGeometry(.175, .175, .09, 24, 1, true), M(COCOA, { plain: true }), 0, .27, 0);
    const tag = new THREE.Mesh(new THREE.PlaneGeometry(.17, .17), badge()); tag.position.set(.18, .34, 0); tag.rotation.y = Math.PI / 2; tag.userData.keep = true; chest.add(tag);
    for (const s of [-1, 1]) { rod([-.05, 1.33, s * .2], [.18, 1.11, s * .29], .055, M(BUTTER, { plain: true }), man); rod([.18, 1.11, s * .29], [.46, 1.03, s * .32], .042, skinM(o.skin), man); sph(man, .05, dark, .47, 1.03, s * .32); }
    const h = group(man, -.02, 1.6, 0, Math.PI / 2); h.userData.live = true;
    head(h, { ...o, hat: 'none' });
    const helm = M(0xfbf3e4, { roughness: .15, metalness: .2, envMapIntensity: 1.6, plain: true, side: THREE.DoubleSide });
    sph(h, .185, helm, 0, .035, -.012, 0, Math.PI * 2, 0, Math.PI * .4);
    sph(h, .184, helm, 0, .02, -.012, Math.PI * .85, Math.PI * 1.3, Math.PI * .35, Math.PI * .34);
    mesh(h, new THREE.TorusGeometry(.176, .016, 8, 40), M(COCOA, { plain: true }), 0, .095, -.012).rotation.x = Math.PI / 2;
    return { g, step(t) { bike.position.y = Math.sin(t * 31) * .0025; h.rotation.y = Math.PI / 2 - .75 + Math.sin(t * .7) * .35; } };
  }
  return { staff, rider };
}
