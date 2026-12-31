import * as THREE from 'three';
import { Kit, M } from './kit.js';

/* ---------- Personas ---------- */
const parts = {};
function limb(mat, end, r, l) { const k = new Kit(); k.add(new THREE.CapsuleGeometry(r, l, 5, 12), mat, 0, -l / 2, 0); end(k, l); return k.build(); }
export function person({ vest = M.kraft, legs = M.deep, helmet = M.white, tablet = false } = {}) {
  const g = new THREE.Group(), k = new Kit();
  k.add(new THREE.CapsuleGeometry(0.2, 0.36, 6, 16).scale(1, 1, 0.72), vest, 0, 1.2, 0);
  for (const y of [1.12, 1.27]) k.add(new THREE.CylinderGeometry(0.205, 0.205, 0.045, 18).scale(1.01, 1, 0.74), M.white, 0, y, 0);
  k.add(new THREE.CylinderGeometry(0.06, 0.07, 0.12, 10), M.skin, 0, 1.55, 0); k.add(new THREE.SphereGeometry(0.125, 20, 16), M.skin, 0, 1.68, 0.01);
  if (helmet) { k.add(new THREE.SphereGeometry(0.15, 20, 10, 0, 6.2832, 0, 1.45), helmet, 0, 1.71, 0); k.add(new THREE.CylinderGeometry(0.17, 0.17, 0.02, 20), helmet, 0, 1.73, 0.04); }
  else k.add(new THREE.SphereGeometry(0.137, 18, 12, 0, 6.2832, 0, 1.6), M.dark, 0, 1.7, -0.02);
  if (tablet) k.box(0.3, 0.02, 0.22, M.dark, 0, 1.2, 0.42, 0, [-0.5, 0, 0]);
  const body = k.build(); g.add(body);
  const L = [], A = [];
  for (const s of [-1, 1]) {
    const l = limb(legs, (q, n) => q.box(0.12, 0.1, 0.27, M.rubber, 0, -n - 0.1, 0.05, 0.03), 0.085, 0.72); l.position.set(s * 0.1, 0.88, 0); g.add(l); L.push(l);
    const a = limb(vest === M.kraft ? M.deep : M.teal, (q, n) => q.add(new THREE.SphereGeometry(0.06, 12, 10), M.skin, 0, -n - 0.05, 0), 0.06, 0.5); a.position.set(s * 0.25, 1.42, 0); g.add(a); A.push(a);
  }
  return { group: g, body, L, A, tablet };
}
/** Camina entre dos puntos, se detiene y regresa. Sin b, se queda trabajando en su sitio. */
export function stroll(p, t, { a, b, speed = 1.15, wait = 3, face = 0, off = 0 }) {
  t += off; const breathe = Math.sin(t * 1.7) * 0.008; let sw = 0;
  if (b) {
    const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz), T = len / speed, c = t % (2 * (T + wait));
    const back = c > T + wait, u = Math.min(1, (back ? c - T - wait : c) / T), k = back ? 1 - u : u, moving = u < 1;
    p.group.position.set(a[0] + dx * k, a[2] ?? 0, a[1] + dz * k);
    const h = Math.atan2(dx, dz) + (back ? Math.PI : 0), e = Math.min(1, (u * T) / 0.6);
    p.group.rotation.y = h - (1 - e) * Math.PI; sw = moving ? Math.sin(u * T * speed * 4.6) * 0.52 * Math.min(1, (1 - u) * T * 2) : 0;
    p.body.position.y = breathe + Math.abs(sw) * 0.05;
  } else { p.group.position.set(a[0], a[2] ?? 0, a[1]); p.group.rotation.y = face + Math.sin(t * 0.5) * 0.18; p.body.position.y = breathe; }
  p.L[0].rotation.x = sw; p.L[1].rotation.x = -sw;
  if (p.tablet) { p.A[0].rotation.set(-0.95 + Math.sin(t * 3) * 0.04, 0, 0.32); p.A[1].rotation.set(-0.95 + Math.sin(t * 2.3) * 0.06, 0, -0.32); }
  else { p.A[0].rotation.x = -sw * 0.8; p.A[1].rotation.x = sw * 0.8 - (b ? 0 : 0.5 + Math.sin(t * 1.1) * 0.35); }
}

/* ---------- Gaviotas ---------- */
export function gulls(n = 9) {
  const g = new THREE.Group(), list = [];
  const wing = new THREE.BufferGeometry();
  wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.16, 0, 0, -0.2, 0.62, 0.1, -0.1, 0, 0, 0.16, 0.62, 0.1, -0.1, 0.6, 0.1, 0.12, 0.6, 0.1, 0.12, 0.62, 0.1, -0.1, 1.35, 0, -0.28], 3)); wing.computeVertexNormals();
  const wm = new THREE.MeshStandardMaterial({ color: 0xf4f7f5, side: THREE.DoubleSide, roughness: 0.8 });
  const bg = new THREE.SphereGeometry(0.17, 10, 8).scale(0.8, 0.75, 2.3);
  for (let i = 0; i < n; i++) {
    const b = new THREE.Group(), l = new THREE.Mesh(wing, wm), r = new THREE.Mesh(wing, wm); r.scale.x = -1;
    b.add(new THREE.Mesh(bg, wm), l, r); b.scale.setScalar(0.95 + (i % 3) * 0.16); g.add(b); list.push({ b, l, r, i });
  }
  g.userData.tick = (t) => list.forEach(({ b, l, r, i }) => {
    const s = 0.14 + (i % 4) * 0.022, a = t * s + i * 2.1, R = 17 + (i * 7) % 26, cx = -12 + (i * 13) % 34, cz = 14 + (i * 5) % 18;
    b.position.set(cx + Math.cos(a) * R, 27 + (i * 3.7) % 13 + Math.sin(t * 0.5 + i) * 1.6, cz + Math.sin(a) * R * 0.62);
    b.rotation.set(0, Math.atan2(-Math.sin(a) * R, Math.cos(a) * R * 0.62), 0.3);
    const glide = Math.max(0, Math.sin(t * 0.45 + i * 1.9)), f = Math.sin(t * 7.5 + i * 2) * 0.62 * glide + 0.12; l.rotation.z = f; r.rotation.z = -f;
  });
  return g;
}

/* ---------- Remolcador ---------- */
export function tug() {
  const k = new Kit();
  const deck = (sc, h, y, mat) => {
    const s = new THREE.Shape(); s.moveTo(-4.4 * sc, -1.5 * sc); s.lineTo(1.2 * sc, -1.7 * sc); s.quadraticCurveTo(3.9 * sc, -1.3 * sc, 5 * sc, 0); s.quadraticCurveTo(3.9 * sc, 1.3 * sc, 1.2 * sc, 1.7 * sc); s.lineTo(-4.4 * sc, 1.5 * sc); s.closePath();
    k.add(new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 14 }), mat, 0, y, 0, -Math.PI / 2);
  };
  deck(0.96, 1.2, -1, M.taupe); deck(1, 1.2, 0.2, M.green); deck(1.03, 0.22, 1.25, M.rubber); deck(0.93, 0.05, 1.46, M.sage);
  k.box(3.2, 1.5, 2, M.white, 0.4, 1.5, 0, 0.12); k.box(1.9, 1.2, 1.7, M.white, 0.9, 3, 0, 0.1); k.box(1.94, 0.55, 1.74, M.glass, 0.9, 3.35, 0, 0.05); k.box(2.2, 0.12, 2, M.kraft, 0.9, 4.2, 0, 0.04);
  k.cyl(0.32, 1.5, M.kraft, -0.75, 3.7, 0, 'y', 16); k.cyl(0.33, 0.25, M.dark, -0.75, 4.4, 0, 'y', 16); k.cyl(0.05, 1.8, M.white, 0.9, 5.1, 0, 'y', 8);
  for (const z of [-1.62, 1.62]) for (let x = -3; x < 2; x += 1.5) k.add(new THREE.TorusGeometry(0.3, 0.12, 8, 18), M.rubber, x, 0.75, z * 1.04);
  k.box(0.7, 0.5, 0.9, M.dark, -2.6, 1.5, 0, 0.08);
  return k.build();
}

/* ---------- Bandera ---------- */
export function flag(mat = M.kraft, w = 3.2, h = 1.9) {
  const g = new THREE.PlaneGeometry(w, h, 18, 6).translate(w / 2, 0, 0), m = new THREE.Mesh(g, mat.clone()); m.material.side = THREE.DoubleSide; m.castShadow = true;
  const base = g.attributes.position.array.slice();
  m.userData.tick = (t) => {
    const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = base[i * 3], k = x / w; p.setZ(i, Math.sin(x * 2.3 - t * 5.2) * 0.26 * k + Math.sin(x * 4.6 - t * 8 + base[i * 3 + 1]) * 0.06 * k); p.setY(i, base[i * 3 + 1] - k * k * 0.22); }
    p.needsUpdate = true; g.computeVertexNormals();
  };
  return m;
}
