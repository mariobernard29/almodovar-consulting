import * as THREE from 'three';
import { Kit, M, C, decal, decalMat, scatter, mat4 } from './kit.js';

const V = (x, y) => [x, y];
const lerp = THREE.MathUtils.lerp, sstep = THREE.MathUtils.smoothstep;

/* ---------- Contenedor ---------- */
export const CL = 12.2, CH = 2.6, CW = 2.44;
export const tintMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55 });
tintMat.userData.tint = true;

function corrugated(len, h, n, depth) {
  const xs = [], zs = [];
  const p = len / n;
  for (let i = 0; i < n; i++) {
    const x = -len / 2 + i * p;
    xs.push(x, x + p * 0.32, x + p * 0.5, x + p * 0.82); zs.push(0, 0, -depth, -depth);
  }
  xs.push(len / 2); zs.push(0);
  const pos = [], uv = [];
  for (let i = 0; i < xs.length - 1; i++) {
    const a = [xs[i], -h / 2, zs[i]], b = [xs[i + 1], -h / 2, zs[i + 1]], c = [xs[i + 1], h / 2, zs[i + 1]], d = [xs[i], h / 2, zs[i]];
    pos.push(...a, ...b, ...c, ...a, ...c, ...d); uv.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}
export function container(mat = tintMat) {
  const k = new Kit(), hx = CL / 2, hz = CW / 2;
  k.add(corrugated(CL - 0.3, CH - 0.3, 22, 0.09), mat, 0, CH / 2, hz - 0.03);
  k.add(corrugated(CL - 0.3, CH - 0.3, 22, 0.09), mat, 0, CH / 2, -hz + 0.03, 0, Math.PI);
  k.add(corrugated(CW - 0.3, CH - 0.3, 5, 0.07), mat, -hx + 0.03, CH / 2, 0, 0, -Math.PI / 2);
  k.box(0.06, CH - 0.3, CW - 0.3, mat, hx - 0.06, 0.15, 0);
  for (const z of [-0.75, -0.3, 0.3, 0.75]) k.cyl(0.035, CH - 0.4, M.steel, hx, CH / 2, z, 'y', 6);
  k.box(CL - 0.1, 0.05, CW - 0.1, mat, 0, CH - 0.1, 0);
  for (const x of [-1, 1]) for (const z of [-1, 1]) k.box(0.18, CH, 0.18, mat, x * (hx - 0.09), 0, z * (hz - 0.09));
  for (const y of [0, CH - 0.17]) {
    for (const z of [-1, 1]) k.box(CL, 0.17, 0.15, mat, 0, y, z * (hz - 0.075));
    for (const x of [-1, 1]) k.box(0.15, 0.17, CW, mat, x * (hx - 0.075), y, 0);
  }
  return k.build();
}
export const TONES = [C.green, C.teal, C.sage, C.taupe, C.kraft, 0xe4e9e6, C.deep, 0x8b8377].map((c) => new THREE.Color(c));
const pick = (r) => TONES[Math.floor(r * TONES.length) % TONES.length];

export function seeded(seed) { return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646; }

/** slots: [{x,y,z}] -> contenedores instanciados, algunos con marca al frente */
export function containerField(slots, seed = 7) {
  const rnd = seeded(seed);
  const colors = slots.map((s) => s.c ?? pick(rnd()));
  const g = scatter(container(), slots.map((s) => mat4(s.x, s.y, s.z)), colors);
  const light = new THREE.Color(0xe4e9e6);
  const branded = slots.filter((s, i) => s.front && !colors[i].equals(light) && rnd() > 0.35);
  if (branded.length) {
    const mat = decalMat({ logo: true, text: 'Almodóvar', ratio: 4 });
    const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(5.6, 1.4), mat, branded.length);
    branded.forEach((s, i) => im.setMatrixAt(i, mat4(s.x - 2.6, s.y + CH / 2, s.z + CW / 2 + 0.03)));
    im.computeBoundingSphere(); g.add(im);
  }
  return g;
}

/* ---------- Barco ---------- */
export function ship() {
  const X0 = 38, X1 = -47, HB = 7.2; // popa, proa, media manga
  const deckY = (s) => 4.6 + 2.6 * sstep(s, 0.8, 0.94);
  const top = (s) => (s > 0.76 ? Math.sqrt(Math.max(0, 1 - ((s - 0.76) / 0.24) ** 2.3)) : lerp(0.9, 1, sstep(s, 0, 0.08)));
  const low = (s) => (s > 0.66 ? Math.max(0, 1 - ((s - 0.66) / 0.34) ** 1.5) : lerp(0.55, 1, sstep(s, 0, 0.16)));
  const pt = (s, y, side) => {
    const v = THREE.MathUtils.clamp((y + 5) / (deckY(s) + 5), 0, 1);
    const w = lerp(low(s), top(s), v * v * (3 - 2 * v)) * HB;
    const rake = (v * v) * 5.5 * sstep(s, 0.72, 1) - (1 - v) * 3 * (1 - sstep(s, 0, 0.12));
    return [lerp(X0, X1, s) - rake + (1 - v) * 0, y, side * w];
  };
  const band = (y0, y1, side, ns = 72, nv = 7) => {
    const pos = [], uv = [], idx = [];
    for (let i = 0; i <= ns; i++) for (let j = 0; j <= nv; j++) {
      const s = i / ns, a = typeof y0 === 'function' ? y0(s) : y0, b = typeof y1 === 'function' ? y1(s) : y1;
      pos.push(...pt(s, lerp(a, b, j / nv), side)); uv.push(s, j / nv);
    }
    const n = nv + 1;
    for (let i = 0; i < ns; i++) for (let j = 0; j < nv; j++) {
      const a = i * n + j, b = a + n;
      side > 0 ? idx.push(a, a + 1, b, b, a + 1, b + 1) : idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    return g;
  };
  const strip = (yf, inset = 0) => {
    const pos = [], uv = [], ns = 72;
    const P = (s, side) => { const p = pt(s, yf(s), side); p[2] -= side * Math.min(inset, Math.abs(p[2])); return p; };
    for (let i = 0; i < ns; i++) {
      const a = P(i / ns, 1), b = P(i / ns, -1), c = P((i + 1) / ns, 1), d = P((i + 1) / ns, -1);
      pos.push(...a, ...b, ...c, ...c, ...b, ...d); for (let q = 0; q < 6; q++) uv.push(0, 0);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
    return g;
  };
  const hull = M.green.clone(); hull.side = THREE.DoubleSide; hull.roughness = 0.38;
  const boot = M.taupe.clone(); boot.side = THREE.DoubleSide;
  const k = new Kit();
  for (const s of [1, -1]) {
    k.add(band(-5, -0.7, s), boot);
    k.add(band(-0.7, -0.3, s, 72, 1), M.white);
    k.add(band(-0.3, deckY, s), hull);
  }
  // espejo de popa
  const t = [], tu = [];
  for (let j = 0; j < 8; j++) {
    const y0 = lerp(-5, deckY(0), j / 8), y1 = lerp(-5, deckY(0), (j + 1) / 8);
    const a = pt(0, y0, 1), b = pt(0, y0, -1), c = pt(0, y1, -1), d = pt(0, y1, 1);
    t.push(...a, ...b, ...c, ...a, ...c, ...d); for (let q = 0; q < 6; q++) tu.push(0, 0);
  }
  const tg = new THREE.BufferGeometry();
  tg.setAttribute('position', new THREE.Float32BufferAttribute(t, 3)); tg.setAttribute('uv', new THREE.Float32BufferAttribute(tu, 2));
  tg.computeVertexNormals(); k.add(tg, hull);
  k.add(strip((s) => deckY(s) - 1.1, 0.06), M.sage);

  // brazolas y bodega abierta
  for (const x of [-26, -13, 13]) k.box(12.6, 0.5, 12.8, M.taupe, x, 3.5, 0);
  k.box(12.9, 0.06, 12.2, M.hold, 0, 3.5, 0);
  for (const z of [-6.1, 6.1]) k.box(12.9, 1.1, 0.35, M.taupe, 0, 3.5, z);
  // guías entre bahías
  for (const x of [-19.5, -6.6, 6.6, 19.5]) for (const z of [-6.4, 6.4]) k.box(0.35, 7.5, 0.35, M.white, x, 3.5, z);
  // puente
  const bx = 27.5;
  k.box(9.5, 12.5, 12, M.white, bx, 3.5, 0, 0.35);
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) {
    for (let j = -3; j <= 3; j++) k.box(0.62, 0.75, 0.08, M.glass, bx + j * 1.22, 5.3 + i * 2.5, s * 6.0);
    k.box(9.9, 0.14, 0.6, M.mint, bx, 4.5 + i * 2.5, s * 6.25);
  }
  for (let i = 0; i < 4; i++) for (let j = -4; j <= 4; j++) k.box(0.08, 0.75, 0.62, M.glass, bx - 4.75, 5.3 + i * 2.5, j * 1.2);
  k.box(6.5, 0.35, 16.5, M.white, bx - 1.6, 16, 0, 0.1);
  k.box(6, 2.2, 13.5, M.glass, bx - 1.6, 16.35, 0, 0.12);
  for (let j = -5; j <= 5; j++) k.box(6.14, 2.2, 0.14, M.white, bx - 1.6, 16.35, j * 1.32);
  k.box(6.9, 0.45, 14.5, M.white, bx - 1.6, 18.5, 0, 0.15);
  k.box(4, 6, 4.6, M.green, bx + 4.2, 14.5, 0, 0.6);
  k.box(4.1, 0.8, 4.7, M.kraft, bx + 4.2, 18.4, 0, 0.2);
  k.cyl(0.45, 1.6, M.dark, bx + 4.8, 21, -0.9); k.cyl(0.45, 1.6, M.dark, bx + 4.8, 21, 0.9);
  k.cyl(0.18, 6, M.white, bx - 2, 21.8, 0, 'y', 10); k.box(0.3, 0.3, 4.6, M.white, bx - 2, 22.2, 0); k.box(0.25, 0.35, 3, M.kraft, bx - 2, 24, 0);
  // botes
  for (const s of [-1, 1]) k.add(new THREE.CapsuleGeometry(0.8, 3.6, 6, 14), M.kraft, bx + 1, 8.4, s * 7.1, 0, 0, Math.PI / 2);
  // proa
  k.cyl(0.22, 7, M.white, -40, 9.4, 0, 'y', 10); k.box(1.2, 1.1, 5, M.taupe, -39, 6, 0, 0.2);
  for (const z of [-1.8, 1.8]) k.cyl(0.6, 1.2, M.dark, -41.5, 6.6, z, 'z');
  const g = k.build();
  g.add(decal({ logo: true, ratio: 1 }, 3.6, bx + 4.2, 17, 2.36));

  const slots = [], rnd = seeded(41);
  for (const [i, x] of [-26, -13, 13].entries()) for (let r = 0; r < 5; r++) {
    const h = [3, 4, 4][i] - (rnd() > 0.7 && r < 4 ? 1 : 0);
    for (let y = 0; y < h; y++) slots.push({ x, y: 4 + y * CH, z: -5 + r * 2.5, front: r === 4 });
  }
  g.add(containerField(slots, 13));
  return g;
}

/* ---------- Grúa pórtico ---------- */
export function crane() {
  const k = new Kit(), K = M.kraft, H = 25;
  const zs = [-3, -17], xs = [-8.6, 8.6];
  for (const x of xs) {
    for (const z of zs) {
      k.box(1.1, H, 1.1, K, x, 1.4, z, 0.1);
      k.box(4.6, 0.9, 1.1, M.dark, x, 0.9, z, 0.1);
      for (const w of [-1.6, -0.6, 0.6, 1.6]) k.cyl(0.42, 0.6, M.rubber, x + w, 0.45, z, 'z', 16);
    }
    k.box(0.9, 1.2, 14, K, x, 13.4, -10, 0.1); k.box(0.9, 1.3, 14, K, x, H, -10, 0.1);
    k.beam([x, 14.4, -3.4], [x, H, -10], 0.55, K); k.beam([x, 14.4, -16.6], [x, H, -10], 0.55, K);
  }
  for (const z of zs) { k.box(17.2, 1.3, 1, K, 0, H, z, 0.1); k.box(17.2, 1.1, 0.9, K, 0, 13.4, z, 0.1); }
  // pluma doble con celosía
  for (const x of [-2.1, 2.1]) {
    k.box(0.7, 1.5, 50, K, x, H + 1.3, -1, 0.08);
    k.box(0.35, 0.35, 50, K, x, H + 4, -1);
    for (let z = -25; z < 23; z += 4) { k.beam([x, H + 2.8, z], [x, H + 4.1, z + 2], 0.22, K); k.beam([x, H + 4.1, z + 2], [x, H + 2.8, z + 4], 0.22, K); }
  }
  for (let z = -25; z <= 24; z += 7) k.box(4.6, 0.5, 0.5, K, 0, H + 3.8, z);
  // castillete y tirantes
  for (const x of [-2.1, 2.1]) {
    k.beam([x * 1.7, H + 1, -3], [x * 0.5, H + 14, -5], 0.75, K); k.beam([x * 1.7, H + 1, -15], [x * 0.5, H + 14, -5], 0.6, K);
    k.beam([x * 0.5, H + 13.8, -5], [x, H + 4.2, 11], 0.2, M.white, true); k.beam([x * 0.5, H + 13.8, -5], [x, H + 4.2, 22], 0.2, M.white, true);
    k.beam([x * 0.5, H + 13.8, -5], [x, H + 4.2, -25], 0.2, M.white, true);
  }
  k.box(3, 0.8, 0.8, K, 0, H + 13.6, -5);
  k.box(6.5, 3.6, 7, M.white, 0, H + 4.4, -18, 0.2);
  // escalera
  for (let i = 0; i < 5; i++) k.beam([9.6, 1.4 + i * 4.8, i % 2 ? -4 : -9], [9.6, 6.2 + i * 4.8, i % 2 ? -9 : -4], 0.28, M.white);
  const g = k.build();
  g.add(decal({ logo: true, text: 'Almodóvar', color: '#163b42', ratio: 4 }, 1.5, 3.27, H + 6.2, -18, Math.PI / 2));
  g.add(decal({ logo: true, text: 'Almodóvar Consultores', color: '#163b42', ratio: 7 }, 1.0, 0, 13.95, -2.53));

  const tk = new Kit();
  tk.box(5, 0.7, 3.4, M.dark, 0, 0, 0, 0.1); tk.box(1.9, 2, 2, M.white, 3, -2, 1.4, 0.15); tk.box(1.95, 1, 1.6, M.glass, 3, -1.6, 1.65, 0.05);
  const trolley = tk.build(); trolley.position.y = H + 0.6; g.add(trolley);
  const sk = new Kit();
  sk.box(CL, 0.3, 0.45, M.kraft, 0, 0, 0.8); sk.box(CL, 0.3, 0.45, M.kraft, 0, 0, -0.8);
  for (const x of [-CL / 2 + 0.2, CL / 2 - 0.2]) sk.box(0.4, 0.4, CW, M.dark, x, -0.05, 0);
  sk.box(3.2, 0.7, 2, M.dark, 0, 0.2, 0, 0.1);
  const spreader = sk.build(); g.add(spreader);
  const cables = [];
  for (const x of [-1.2, 1.2]) for (const z of [-0.7, 0.7]) {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1, 6), M.dark); c.userData = { x, z }; g.add(c); cables.push(c);
  }
  return { group: g, trolley, spreader, cables, H };
}

/* ---------- Vehículos ---------- */
function wheelGeo(r, w, hub = M.mint) {
  const k = new Kit();
  k.cyl(r, w, M.rubber, 0, 0, 0, 'z', 28); k.cyl(r * 0.6, w + 0.03, hub, 0, 0, 0, 'z', 20); k.cyl(r * 0.2, w + 0.08, M.dark, 0, 0, 0, 'z', 10);
  for (let i = 0; i < 6; i++) k.cyl(r * 0.07, w + 0.06, M.dark, Math.cos(i * 1.047) * r * 0.42, Math.sin(i * 1.047) * r * 0.42, 0, 'z', 6);
  return k.build();
}
const wheelTruck = wheelGeo(0.52, 0.34), wheelVan = wheelGeo(0.36, 0.24), wheelFork = wheelGeo(0.34, 0.26, M.kraft);
function wheels(g, proto, list) { return list.map(([x, y, z]) => { const w = proto.clone(); w.position.set(x, y, z); g.add(w); return w; }); }

export function truck(cabMat = M.white) {
  const k = new Kit();
  // chasis
  k.box(12.4, 0.3, 0.9, M.dark, 0, 1.0, 0); k.box(12.2, 0.12, 2.44, M.taupe, 0, 1.24, 0);
  k.box(4.6, 0.3, 0.9, M.dark, 6.6, 0.75, 0);
  for (const z of [-1.15, 1.15]) { k.box(3.4, 0.7, 0.06, M.taupe, -0.4, 0.5, z); k.box(1.5, 0.6, 0.4, M.steel, 6, 0.55, z * 0.85, 0.15); }
  k.box(0.1, 0.35, 2.3, M.taupe, -6.1, 0.75, 0); for (const z of [-0.9, 0.9]) k.box(0.06, 0.16, 0.4, M.red, -6.17, 0.85, z);
  // cabina
  k.profile([V(0, 0), V(2.35, 0), V(2.45, 1.25), V(2.1, 2.75), V(0.2, 2.75), V(0, 2.55)], 2.46, cabMat, 6.75, 0.75, 0, 0.09);
  k.profile([V(0, 0), V(1.75, 0), V(0.35, 0.72), V(0, 0.72)], 2.2, cabMat, 6.85, 3.52, 0, 0.06);
  k.profile([V(0, 0), V(0.06, 0), V(-0.24, 1.2), V(-0.3, 1.2)], 2.12, M.glass, 9.27, 2.08, 0, 0.01);
  for (const z of [-1, 1]) {
    k.profile([V(0, 0), V(1.25, 0), V(1.0, 1.0), V(0, 1.0)], 0.05, M.glass, 7.65, 2.15, z * 1.235, 0.01);
    k.box(0.04, 1.9, 0.02, M.taupe, 7.5, 1.35, z * 1.24); k.box(0.3, 0.05, 0.05, M.dark, 7.8, 1.95, z * 1.25);
    k.box(0.12, 0.65, 0.3, M.dark, 9.15, 2.3, z * 1.48, 0.05);
    k.box(0.1, 0.24, 0.5, M.light, 9.22, 1.05, z * 0.85, 0.04);
    k.box(2.0, 0.5, 0.05, M.mint, 7.9, 1.35, z * 1.245);
  }
  k.box(0.35, 0.5, 2.5, M.dark, 9.12, 0.45, 0, 0.12); k.box(0.06, 0.55, 1.5, M.dark, 9.24, 1.35, 0);
  for (let i = 0; i < 3; i++) k.box(0.08, 0.05, 1.45, M.steel, 9.26, 1.45 + i * 0.16, 0);
  const g = k.build();
  g.add(decal({ logo: true, color: '#163b42', ratio: 1 }, 0.62, 9.3, 1.62, 0, Math.PI / 2));
  const w = [];
  for (const z of [-1.02, 1.02]) w.push([-4.9, 0.52, z], [-3.7, 0.52, z], [-2.5, 0.52, z], [5.2, 0.52, z], [8.2, 0.52, z]);
  const ws = wheels(g, wheelTruck, w);
  const cargoMat = tintMat.clone();
  const cargo = container(cargoMat); cargo.position.y = 1.37; g.add(cargo);
  for (const s of [1, -1]) cargo.add(decal({ logo: true, text: 'Almodóvar Consultores', ratio: 7 }, 1.35, 0, CH / 2, s * (CW / 2 + 0.03), s > 0 ? 0 : Math.PI));
  return { group: g, wheels: ws, r: 0.52, cargo, cargoMat };
}

export function van() {
  const k = new Kit();
  k.profile([V(0, 0), V(5.3, 0), V(5.4, 0.75), V(4.75, 1.05), V(3.95, 2.0), V(3.6, 2.15), V(0.1, 2.15), V(0, 2.0)], 2.0, M.white, -2.7, 0.35, 0, 0.09);
  k.profile([V(0, 0), V(0.04, 0), V(-0.72, 0.86), V(-0.76, 0.86)], 1.75, M.glass, 2.08, 1.42, 0, 0.01);
  for (const z of [-1, 1]) {
    k.profile([V(0, 0), V(1.35, 0), V(0.75, 0.75), V(0, 0.75)], 0.05, M.glass, 0.45, 1.5, z * 1.005, 0.01);
    k.profile([V(0, 0), V(3, 0), V(5.2, 0.45), V(0, 0.95)], 0.03, M.green, -2.62, 0.5, z * 1.005, 0.005);
    k.box(0.06, 0.2, 0.35, M.light, 2.66, 0.95, z * 0.72, 0.03); k.box(0.05, 0.4, 0.16, M.red, -2.79, 1.1, z * 0.86);
    k.box(0.1, 0.32, 0.18, M.dark, 1.75, 1.6, z * 1.12, 0.04);
  }
  k.box(0.2, 0.3, 1.95, M.dark, 2.62, 0.35, 0, 0.08); k.box(0.2, 0.25, 1.95, M.dark, -2.7, 0.3, 0, 0.08);
  k.box(0.04, 1.6, 0.03, M.taupe, -2.79, 0.65, 0); for (const z of [-0.46, 0.46]) k.box(0.04, 0.55, 0.6, M.glass, -2.785, 1.6, z, 0.02);
  const g = k.build();
  for (const s of [1, -1]) g.add(decal({ logo: true, text: 'Almodóvar', color: '#163b42', ratio: 4 }, 0.62, -1.2, 1.9, s * 1.02, s > 0 ? 0 : Math.PI));
  const ws = wheels(g, wheelVan, [[-1.75, 0.36, 0.86], [1.75, 0.36, 0.86], [-1.75, 0.36, -0.86], [1.75, 0.36, -0.86]]);
  return { group: g, wheels: ws, r: 0.36 };
}

/* ---------- Montacargas (horquillas hacia +x) ---------- */
export function forklift() {
  const k = new Kit();
  k.profile([V(-1.15, 0.12), V(0.62, 0.12), V(0.72, 0.35), V(0.72, 0.62), V(0.3, 0.62), V(0.18, 0.5), V(-0.02, 0.5), V(-0.12, 0.92), V(-1.0, 0.92), V(-1.15, 0.7)], 1.12, M.green, 0, 0.18, 0, 0.05);
  k.profile([V(0, 0), V(0.5, 0), V(0.5, 0.88), V(0.16, 0.88), V(0, 0.62)], 1.18, M.taupe, -1.52, 0.3, 0, 0.09); // contrapeso
  for (const z of [-1, 1]) {
    k.profile([V(0, 0), V(0.7, 0), V(1.62, 0.22), V(1.62, 0.3), V(0.6, 0.12), V(0, 0.12)], 0.02, M.mint, -1.0, 0.62, z * 0.565, 0.004);
    k.box(0.5, 0.05, 0.16, M.dark, 0.1, 0.42, z * 0.62);
    // techo protector
    k.beam([0.55, 0.8, z * 0.5], [0.28, 2.18, z * 0.47], 0.085, M.dark); k.beam([-1.05, 1.1, z * 0.5], [-0.86, 2.18, z * 0.47], 0.085, M.dark);
    k.box(1.3, 0.09, 0.09, M.dark, -0.29, 2.15, z * 0.47);
    k.box(0.1, 0.13, 0.13, M.light, 0.36, 1.98, z * 0.47, 0.03);
  }
  for (let i = 0; i < 7; i++) k.box(0.06, 0.06, 0.94, M.dark, -0.86 + i * 0.19, 2.18, 0);
  k.cyl(0.1, 0.05, M.dark, -0.75, 2.26, 0.3, 'y', 14); // base de torreta
  k.box(0.52, 0.14, 0.52, M.dark, -0.42, 1.1, 0, 0.05); k.box(0.13, 0.55, 0.5, M.dark, -0.7, 1.18, 0, 0.05, [0, 0, 0.12]);
  k.beam([0.42, 0.75, 0], [0.24, 1.28, 0], 0.05, M.dark); k.add(new THREE.TorusGeometry(0.15, 0.022, 8, 22), M.dark, 0.22, 1.3, 0, 0, Math.PI / 2, 0);
  // operador
  k.add(new THREE.CapsuleGeometry(0.17, 0.32, 6, 16), M.mint, -0.42, 1.48, 0); k.add(new THREE.SphereGeometry(0.125, 20, 16), M.skin, -0.4, 1.86, 0);
  k.add(new THREE.SphereGeometry(0.15, 20, 12, 0, 6.283, 0, 1.5), M.kraft, -0.4, 1.88, 0); k.cyl(0.18, 0.02, M.kraft, -0.36, 1.89, 0, 'y', 20);
  for (const z of [-1, 1]) {
    k.beam([-0.4, 1.62, z * 0.18], [-0.12, 1.36, z * 0.22], 0.1, M.mint, true); k.beam([-0.12, 1.36, z * 0.22], [0.2, 1.36, z * 0.12], 0.085, M.skin, true);
    k.beam([-0.36, 1.26, z * 0.12], [0.06, 1.24, z * 0.13], 0.15, M.deep, true); k.beam([0.06, 1.24, z * 0.13], [0.16, 0.8, z * 0.13], 0.13, M.deep, true);
  }
  const g = k.build();
  for (const s of [1, -1]) g.add(decal({ logo: true, text: 'Almodóvar', ratio: 4 }, 0.2, -0.6, 0.93, s * 0.566, s > 0 ? 0 : Math.PI));
  const ws = wheels(g, wheelFork, [[0.55, 0.34, 0.5], [0.55, 0.34, -0.5], [-1.0, 0.3, 0.5], [-1.0, 0.3, -0.5]]);
  // mástil fijo
  const mk = new Kit();
  for (const z of [-0.36, 0.36]) { mk.box(0.13, 2.25, 0.1, M.dark, 0.9, 0.1, z); mk.beam([0.6, 0.75, z], [0.88, 1.0, z], 0.07, M.steel, true); }
  for (const y of [0.18, 2.22]) mk.box(0.09, 0.12, 0.8, M.dark, 0.88, y, 0);
  mk.cyl(0.05, 1.7, M.steel, 0.86, 1.05, 0.16, 'y', 12); mk.cyl(0.05, 1.7, M.steel, 0.86, 1.05, -0.16, 'y', 12);
  g.add(mk.build());
  const ik = new Kit();
  for (const z of [-0.25, 0.25]) { ik.box(0.11, 2.2, 0.09, M.taupe, 0.95, 0.12, z); ik.box(0.03, 2.0, 0.05, M.steel, 0.9, 0.2, z * 0.4); }
  for (const y of [0.3, 1.25, 2.2]) ik.box(0.08, 0.1, 0.52, M.taupe, 0.94, y, 0);
  const inner = ik.build(); g.add(inner);
  const ck = new Kit();
  for (const y of [0.02, 0.42]) ck.box(0.07, 0.1, 0.92, M.dark, 1.06, y, 0);
  for (const z of [-0.42, -0.2, 0, 0.2, 0.42]) ck.box(0.05, 0.75, 0.05, M.dark, 1.06, 0.45, z);
  ck.box(0.05, 0.06, 0.9, M.dark, 1.06, 1.18, 0);
  for (const z of [-0.27, 0.27]) { ck.box(0.05, 0.5, 0.12, M.steel, 1.12, 0, z); ck.profile([V(0, 0), V(1.1, 0.03), V(1.1, 0.045), V(0, 0.06)], 0.12, M.steel, 1.1, 0, z, 0.005); }
  const carriage = ck.build(); g.add(carriage);
  const lift = (h) => { carriage.position.y = h; inner.position.y = Math.max(0, h - 0.9) * 0.62; };
  lift(0.1);
  return { group: g, wheels: ws, r: 0.34, lift, carriage };
}

/* ---------- Tarimas y racks ---------- */
export function pallet(kind = 0) {
  const k = new Kit();
  for (const z of [-0.5, 0, 0.5]) k.box(1.2, 0.08, 0.1, M.wood, 0, 0.02, z);
  for (let i = 0; i < 6; i++) k.box(0.15, 0.025, 1.1, M.wood, -0.52 + i * 0.208, 0.1, 0);
  for (const x of [-0.52, 0, 0.52]) k.box(0.12, 0.02, 1.1, M.wood, x, 0, 0);
  const y0 = 0.126, box = (w, h, d, m, x, y, z) => {
    k.box(w - 0.015, h - 0.01, d - 0.015, m, x, y0 + y, z, 0.018);
    k.box(w - 0.01, h - 0.008, 0.07, M.tape, x, y0 + y, z); k.box(0.17, 0.11, 0.01, M.white, x + w * 0.24, y0 + y + h * 0.18, z + d / 2 - 0.004);
  };
  const [a, b] = [[M.carton, M.cartonB], [M.sage, M.teal], [M.taupe, M.carton], [M.carton, M.sage]][kind];
  if (kind % 2 === 0) for (let y = 0; y < 3; y++) for (const x of [-0.29, 0.29]) for (const z of [-0.27, 0.27]) box(0.58, 0.4, 0.54, (y + (x > 0)) % 2 ? a : b, x, y * 0.4, z);
  else for (let y = 0; y < 2; y++) for (const x of [-0.29, 0.29]) box(0.58, 0.56, 1.06, y ? a : b, x, y * 0.56, 0);
  return k.build();
}
export const LEVEL = 1.72, BAY = 2.9;
export function rack(bays, levels) {
  const k = new Kit(), D = 1.1, H = levels * LEVEL + 0.25;
  for (let b = 0; b <= bays; b++) {
    const x = b * BAY;
    for (const z of [-D / 2, D / 2]) { k.box(0.11, H, 0.1, M.green, x, 0, z); k.box(0.2, 0.03, 0.18, M.dark, x, 0, z); }
    for (let y = 0.2; y < H - 0.9; y += 0.9) k.beam([x, y, -D / 2], [x, y + 0.85, D / 2], 0.045, M.green);
    k.box(0.16, 0.45, 0.16, M.kraft, x, 0, D / 2 + 0.05, 0.02);
  }
  for (let l = 1; l < levels; l++) for (const z of [-D / 2, D / 2]) k.box(bays * BAY, 0.13, 0.06, M.kraft, (bays * BAY) / 2, l * LEVEL - 0.13, z);
  return k.build();
}

/* ---------- Robot de la marca ---------- */
export function robot() {
  const k = new Kit();
  k.box(1.25, 0.24, 0.8, M.dark, 0, 0.1, 0, 0.1); k.box(1.05, 0.05, 0.7, M.green, 0, 0.36, 0, 0.02);
  for (const z of [-0.24, 0.24]) k.box(0.02, 0.1, 0.14, M.screen, 0.62, 0.17, z);
  for (const z of [-0.34, 0.34]) { k.cyl(0.12, 0.1, M.rubber, 0.35, 0.12, z, 'z', 16); k.cyl(0.12, 0.1, M.rubber, -0.35, 0.12, z, 'z', 16); }
  k.box(0.1, 0.42, 0.3, M.taupe, 0.45, 0.4, 0, 0.03); k.box(0.1, 0.1, 0.3, M.mint, 0.45, 0.82, 0, 0.02); k.box(0.1, 0.62, 0.3, M.green, 0.45, 0.92, 0, 0.03);
  k.box(0.07, 0.26, 0.42, M.dark, 0.5, 1.5, 0, 0.03, [0, 0, -0.12]);
  for (const z of [-0.09, 0.09]) k.add(new THREE.SphereGeometry(0.035, 12, 10), M.white, 0.54, 1.64, z);
  k.box(0.05, 0.05, 0.62, M.dark, 0.45, 1.38, 0, 0.02); k.cyl(0.03, 0.05, M.red, 0.46, 1.8, 0, 'y', 10);
  const g = k.build();
  const bk = new Kit();
  for (const y of [0, 0.42]) { bk.box(0.72, 0.41, 0.66, y ? M.carton : M.cartonB, -0.08, 0.41 + y, 0, 0.02); bk.box(0.73, 0.412, 0.07, M.tape, -0.08, 0.41 + y, 0); }
  const load = bk.build(); g.add(load);
  return { group: g, load };
}

/* ---------- Entorno ---------- */
// copa: racimos facetados con relieve, para que se lea como follaje y no como esferas
function clump(r, seed, detail) {
  const g = new THREE.IcosahedronGeometry(r, detail), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); const q = v.clone().divideScalar(r);
    const n = Math.sin(q.x * 9 + seed) * Math.sin(q.y * 8 + seed * 2.1) * Math.sin(q.z * 9.5 - seed) + 0.6 * Math.sin(q.x * 19 - seed) * Math.sin(q.y * 21) * Math.sin(q.z * 18 + seed);
    v.multiplyScalar(1 + n * 0.2); p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals(); return g;
}
export function tree(detail = 4) {
  const k = new Kit(), r = seeded(17);
  k.cyl(0.14, 1.7, M.taupe, 0, 0.85, 0, 'y', 10, 0.09);
  for (let i = 0; i < 4; i++) { const a = i * 1.7; k.beam([0, 1.25, 0], [Math.cos(a) * 0.6, 2.1, Math.sin(a) * 0.6], 0.07, M.taupe, true); }
  k.add(clump(0.95, 1, detail), M.leaf, 0, 2.55, 0);
  for (let i = 0; i < 9; i++) { const a = i * 2.4, y = 1.95 + (i / 9) * 1.5, d = 0.82 * Math.sqrt(Math.max(0.1, 1 - ((y - 2.35) / 1.35) ** 2)); k.add(clump(0.42 + r() * 0.2, i + 3, detail), i % 3 ? M.leaf : M.leafB, Math.cos(a) * d, y, Math.sin(a) * d); }
  return k.build();
}
/** Naves industriales y vegetación al fondo, para cerrar el horizonte */
export function backdrop() {
  const k = new Kit(), r = seeded(31);
  for (let i = 0; i < 26; i++) {
    const w = 26 + r() * 26, d = 18 + r() * 12, h = 7 + r() * 5, x = -230 + (i % 13) * 36 + r() * 8, z = -78 - Math.floor(i / 13) * 48 - r() * 10;
    if (x > 68) continue;
    k.box(w, h, d, M.shed, x, 0, z);
    k.profile([V(-d / 2 - 0.4, 0), V(d / 2 + 0.4, 0), V(0, 2.6)], w + 0.8, M.shedRoof, 0, 0, 0, 0);
    const list = k.map.get(M.shedRoof), g = list[list.length - 1]; g.rotateY(Math.PI / 2); g.translate(x, h, z);
    for (let q = -w / 2 + 4; q < w / 2 - 3; q += 7) k.box(3.6, 4, 0.1, i % 3 ? M.sage : M.teal, x + q, 0, z + d / 2 + 0.05);
  }
  return k.build();
}
export function lamp(h = 12) {
  const k = new Kit(); k.cyl(0.14, h, M.white, 0, h / 2, 0, 'y', 10, 0.09); k.box(2.6, 0.12, 0.25, M.white, 0, h, 0);
  for (const x of [-1.1, 1.1]) k.box(0.7, 0.1, 0.4, M.light, x, h - 0.1, 0); return k.build();
}
export function warehouse(W, D, H) {
  // esquina delantera izquierda en el origen; frente abierto hacia +z
  const k = new Kit();
  k.box(W, 0.06, D, M.floor, W / 2, 0, -D / 2);
  k.box(W, H, 0.3, M.wall, W / 2, 0, -D);
  k.box(0.3, H, D, M.wall, 0, 0, -D / 2);
  // muro derecho con salida para el transportador
  k.box(0.3, H, D - 9.6, M.wall, W, 0, -D + (D - 9.6) / 2); k.box(0.3, H, 7.4, M.wall, W, 0, -3.7); k.box(0.3, H - 2.4, 2.4, M.wall, W, 2.4, -8.5);
  for (let i = 0; i < 9; i++) k.box(0.03, 1.9, 0.2, M.mint, W - 0.1, 0.52, -9.45 + i * 0.24);
  for (let i = 0; i <= 6; i++) {
    const x = (W / 6) * i;
    k.box(0.32, H, 0.32, M.teal, x, 0, -D + 0.3); k.box(0.26, 0.5, D, M.teal, x, H - 0.5, -D / 2);
    for (let z = 1; z < D - 2; z += 3) { k.beam([x, H, -z], [x, H + 1.1, -z - 1.5], 0.12, M.teal); k.beam([x, H + 1.1, -z - 1.5], [x, H, -z - 3], 0.12, M.teal); }
    k.box(0.16, 0.16, D, M.teal, x, H + 1.05, -D / 2);
  }
  for (const x of [0, W]) k.box(0.5, H, 0.5, M.teal, x, 0, 0);
  k.box(W + 0.8, 1.7, 0.5, M.green, W / 2, H - 0.6, 0.1, 0.06);
  k.box(W + 0.6, 0.18, D * 0.5, M.green, W / 2, H + 1.15, -D * 0.75);
  for (let i = 0; i < 5; i++) for (const z of [-6, -13]) { k.cyl(0.05, 1, M.dark, 4 + i * 7, H - 0.9, z, 'y', 6); k.cyl(0.55, 0.3, M.white, 4 + i * 7, H - 1.4, z, 'y', 24, 0.2); k.cyl(0.42, 0.04, M.light, 4 + i * 7, H - 1.56, z, 'y', 24); }
  for (const z of [-4.2, -14.2]) k.box(W - 4, 0.012, 0.12, M.kraft, W / 2, 0.06, z);
  const g = k.build();
  g.add(decal({ logo: true, text: 'Almodóvar Consultores', ratio: 7 }, 1.25, W / 2, H + 0.25, 0.37));
  return g;
}
export function conveyor(len) {
  const k = new Kit();
  for (const z of [-0.62, 0.62]) k.box(len, 0.16, 0.08, M.green, len / 2, 0.36, z);
  for (let x = 0.1; x < len; x += 0.24) k.cyl(0.055, 1.18, M.steel, x, 0.44, 0, 'z', 10);
  for (let x = 0.4; x < len; x += 2.6) for (const z of [-0.6, 0.6]) k.box(0.1, 0.4, 0.1, M.dark, x, 0, z);
  return k.build();
}
export function shop() {
  const k = new Kit();
  k.box(13, 5.4, 9, M.white, 0, 0, 0, 0.08); k.box(13.5, 0.4, 9.5, M.taupe, 0, 5.4, 0, 0.08);
  k.box(13.1, 0.6, 9.1, M.taupe, 0, 0, 0);
  for (const x of [-4, 4]) {
    k.box(3.9, 2.6, 0.12, M.dark, x, 0.75, 4.5); k.box(3.7, 2.4, 0.14, M.glass, x, 0.85, 4.52);
    for (const y of [1.2, 2.0]) for (let i = 0; i < 4; i++) k.box(0.55, 0.42, 0.05, [M.carton, M.sage, M.mint, M.kraft][(i + (y > 1.5)) % 4], x - 1.25 + i * 0.83, y, 4.6, 0.02);
  }
  k.box(2.1, 3, 0.14, M.dark, 0, 0.1, 4.52); k.box(0.92, 2.8, 0.16, M.glass, -0.5, 0.18, 4.54); k.box(0.92, 2.8, 0.16, M.glass, 0.5, 0.18, 4.54);
  for (let i = 0; i < 14; i++) k.box(0.93, 0.09, 1.7, i % 2 ? M.white : M.green, -6.05 + i * 0.93, 3.55, 5.15, 0, [0.42, 0, 0]);
  k.box(8, 1.0, 0.18, M.deep, 0, 4.2, 4.56, 0.05);
  for (const x of [-6.9, 6.9]) { k.box(0.8, 0.6, 0.8, M.taupe, x, 0, 5.2, 0.06); k.add(new THREE.IcosahedronGeometry(0.55, 3), M.leaf, x, 1, 5.2); }
  const g = k.build();
  g.add(decal({ text: document.documentElement.lang === 'en' ? 'Your business' : 'Tu negocio', font: '600 165px "Poppins"', ratio: 5 }, 0.95, 0, 4.7, 4.68));
  return g;
}
export function town() {
  const k = new Kit(), r = seeded(99);
  for (let i = 0; i < 34; i++) {
    const w = 7 + r() * 8, h = 4 + r() * 13, d = 7 + r() * 7, x = 118 + (i % 12) * 13 + r() * 4, z = -42 - Math.floor(i / 12) * 17 - r() * 5;
    k.box(w, h, d, M.town, x, 0, z, 0.1); k.box(w * 0.4, 1, d * 0.4, M.town, x, h, z);
    for (let y = 1.6; y < h - 1.4; y += 2.2) for (let q = -w / 2 + 1.1; q < w / 2 - 0.6; q += 1.7) k.box(0.9, 1.2, 0.05, M.mint, x + q, y, z + d / 2);
  }
  return k.build();
}
