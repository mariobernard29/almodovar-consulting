import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { LOGO_FRAME, LOGO_A, LOGO_W, LOGO_H } from '../../data/logo.js';

export const C = {
  deep: 0x1f444b, green: 0x3b6663, teal: 0x587f7b, sage: 0x7ba79f, mint: 0xa9c9c2,
  taupe: 0x7c746a, kraft: 0xc4a07c, kraftDark: 0xa67a4b, white: 0xf1f4f2, dark: 0x23292c,
  sky: 0xdfe8e5, ground: 0x9ba4a0, asphalt: 0x59625f,
};

const std = (color, roughness = 0.6, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness: 0, ...extra });

export const M = {
  deep: std(C.deep, 0.45), green: std(C.green, 0.42), teal: std(C.teal, 0.5), sage: std(C.sage, 0.5),
  mint: std(C.mint, 0.5), taupe: std(C.taupe, 0.55), kraft: std(C.kraft, 0.55), carton: std(0xcda77a, 0.85),
  cartonB: std(0xb98f62, 0.85), tape: std(0xe6d3b6, 0.5), wood: std(0xd9b98a, 0.85), white: std(C.white, 0.5),
  dark: std(C.dark, 0.6), rubber: std(0x1c2022, 0.85), steel: std(0xaab4b2, 0.32, { metalness: 0.7 }),
  glass: std(0x17323a, 0.08, { metalness: 0.35 }), ground: std(C.ground, 0.95), asphalt: std(C.asphalt, 0.95),
  floor: std(0xa3ada9, 0.36), wall: std(0xe9eeeb, 0.8), line: std(0xf6f8f6, 0.8), quay: std(0x8f9995, 0.9),
  leaf: std(0x6a918a, 0.85), leafB: std(0x86aaa2, 0.85), town: std(0xe6ebe8, 0.85), skin: std(0xb98363, 0.7),
  light: new THREE.MeshStandardMaterial({ color: 0xfff3dc, emissive: 0xffe2b0, emissiveIntensity: 1.6 }),
  screen: new THREE.MeshStandardMaterial({ color: 0x8fe3e6, emissive: 0x6fdde2, emissiveIntensity: 1.3 }),
  red: std(0xb5533f, 0.45), hold: std(0x0e2024, 1), grass: std(0x7c9486, 0.95), shed: std(0xc9d2ce, 0.8), shedRoof: std(0x8fa5a2, 0.6),
};

const clean = (g) => {
  const o = g.index ? g.toNonIndexed() : g;
  for (const k of Object.keys(o.attributes)) if (!['position', 'normal', 'uv'].includes(k)) o.deleteAttribute(k);
  return o;
};

/** Acumula piezas y las une por material: cada objeto acaba en pocas llamadas de dibujo. */
export class Kit {
  constructor() { this.map = new Map(); this.extra = []; }
  add(geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const g = clean(geo);
    g.applyMatrix4(new THREE.Matrix4().compose(
      new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
      new THREE.Vector3(1, 1, 1)));
    if (!this.map.has(mat)) this.map.set(mat, []);
    this.map.get(mat).push(g);
    return this;
  }
  /** caja centrada en x,z y apoyada en y */
  box(w, h, d, mat, x = 0, y = 0, z = 0, r = 0, rot = [0, 0, 0]) {
    const g = r ? new RoundedBoxGeometry(w, h, d, r <= 0.03 ? 1 : r <= 0.12 ? 2 : 4, Math.min(r, w / 2.01, h / 2.01, d / 2.01)) : new THREE.BoxGeometry(w, h, d);
    return this.add(g, mat, x, y + h / 2, z, ...rot);
  }
  cyl(r, h, mat, x, y, z, axis = 'y', seg = 24, r2 = r) {
    const rot = axis === 'x' ? [0, 0, Math.PI / 2] : axis === 'z' ? [Math.PI / 2, 0, 0] : [0, 0, 0];
    return this.add(new THREE.CylinderGeometry(r2, r, h, seg), mat, x, y, z, ...rot);
  }
  beam(a, b, t, mat, round = false) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), l = d.length();
    const g = round ? new THREE.CylinderGeometry(t / 2, t / 2, l, 8) : new THREE.BoxGeometry(t, l, t);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    g.applyQuaternion(q);
    const m = A.add(B).multiplyScalar(0.5);
    return this.add(g, mat, m.x, m.y, m.z);
  }
  /** perfil lateral (x,y) extruido y centrado en z */
  profile(pts, depth, mat, x = 0, y = 0, z = 0, bevel = 0.06) {
    const s = new THREE.Shape(pts.map((p) => new THREE.Vector2(...p)));
    const g = new THREE.ExtrudeGeometry(s, { depth: depth - bevel * 2, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3 });
    g.translate(0, 0, -(depth - bevel * 2) / 2);
    return this.add(g, mat, x, y, z);
  }
  mesh(m) { this.extra.push(m); return this; }
  build() {
    const g = new THREE.Group();
    for (const [mat, list] of this.map) {
      const mesh = new THREE.Mesh(mergeGeometries(list), mat);
      mesh.castShadow = mesh.receiveShadow = true;
      g.add(mesh);
    }
    this.extra.forEach((m) => g.add(m));
    return g;
  }
}

/** Repite un grupo ya construido con InstancedMesh */
export function scatter(group, matrices, colors) {
  const out = new THREE.Group();
  for (const m of group.children) {
    m.updateMatrix();
    const im = new THREE.InstancedMesh(m.geometry, m.material, matrices.length);
    matrices.forEach((mt, i) => im.setMatrixAt(i, mt.clone().multiply(m.matrix)));
    if (colors && m.material.userData.tint) colors.forEach((c, i) => im.setColorAt(i, c));
    im.castShadow = m.castShadow; im.receiveShadow = m.receiveShadow;
    im.computeBoundingSphere();
    out.add(im);
  }
  return out;
}
export const mat4 = (x, y, z, ry = 0, s = 1) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(s, s, s));

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
function drawLogo(ctx, x, y, h, color) {
  ctx.save(); ctx.translate(x, y); ctx.scale(h / LOGO_H, h / LOGO_H); ctx.fillStyle = color;
  ctx.strokeStyle = color; ctx.lineWidth = 3.4; ctx.stroke(new Path2D(LOGO_FRAME)); ctx.stroke(new Path2D(LOGO_A));
  ctx.fill(new Path2D(LOGO_FRAME), 'evenodd'); ctx.fill(new Path2D(LOGO_A), 'evenodd'); ctx.restore();
  return (h * LOGO_W) / LOGO_H;
}
const cache = {};
/** Calcomanía: logo, texto o ambos */
export function decalMat({ logo = false, text = '', color = '#fff', font = '600 150px "Hanken Grotesk Variable"', spacing = '0px', ratio = 4 }) {
  const key = JSON.stringify([logo, text, color, font, spacing, ratio]);
  return (cache[key] ??= new THREE.MeshStandardMaterial({
    map: canvasTex(Math.round(256 * ratio), 256, (ctx, w, h) => {
      ctx.font = font; ctx.letterSpacing = spacing; ctx.textBaseline = 'middle';
      const lw = logo ? (h * 0.9 * LOGO_W) / LOGO_H : 0;
      const tw = text ? ctx.measureText(text).width : 0;
      const gap = logo && text ? 46 : 0;
      const k = Math.min(1, (w * 0.98) / (lw + gap + tw));
      ctx.translate(w / 2, h / 2); ctx.scale(k, k); ctx.translate(-(lw + gap + tw) / 2, -h / 2);
      if (logo) drawLogo(ctx, 0, h * 0.05, h * 0.9, color);
      ctx.fillStyle = color; if (text) ctx.fillText(text, lw + gap, h * 0.53);
    }),
    transparent: true, roughness: 0.6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  }));
}
export function decal(opts, h, x, y, z, ry = 0, rx = 0) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(h * (opts.ratio ?? 4), h), decalMat(opts));
  m.position.set(x, y, z); m.rotation.set(rx, ry, 0); m.receiveShadow = true;
  return m;
}
