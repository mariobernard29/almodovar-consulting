import * as THREE from 'three';
import gsap from 'gsap';
import { Kit, M, C, mat4, scatter } from './kit.js';
import * as Mo from './models.js';
import { uT, weather, cleanCoat, makeSky, makeSea } from './surface.js';
import { makePipeline } from './pipeline.js';
import { person, stroll, gulls, tug, flag } from './life.js';

/* Tomas de cámara. shift: desplaza la escena (fracción del ancho) para dejar sitio al texto;
   my: desplazamiento vertical en pantallas verticales. */
export const SHOTS = {
  hero: { pos: [-54, 19, 112], at: [4, 17.6, 0], fov: 34, shift: 0.2, my: 0.16, md: 1.5, span: 78, fog: [135, 340] },
  puerto: { pos: [-30, 24, 46], at: [1, 12, -3], fov: 38, shift: 0.17, my: 0.17, md: 1.35, span: 52, fog: [90, 270] },
  ruta: { pos: [82, 5.6, 6], at: [64, 3.4, -13], fov: 36, shift: 0.13, my: 0.16, md: 1.15, span: 40, fog: [60, 230] },
  almacen: { pos: [88, 4.7, -20.8], at: [98, 1.1, -34], fov: 42, shift: 0.12, my: 0.12, md: 1.22, span: 24, fog: [70, 200] },
  cliente: { pos: [186.5, 6, -12], at: [174, 3, -40], fov: 34, shift: 0.14, my: 0.15, md: 1.1, span: 24, fog: [55, 170] },
  // tomas para páginas de servicio
  patio: { pos: [58, 38, 40], at: [6, 2, -24], fov: 34, shift: 0.14, my: 0.14, md: 1.2, span: 62, fog: [110, 320] },
  montacargas: { pos: [90.2, 2.5, -29.5], at: [96.9, 1.9, -38], fov: 40, shift: 0.15, my: 0.14, md: 1.0, span: 16, fog: [60, 200] },
  banda: { pos: [110, 4.6, -18.5], at: [103, 1.4, -30], fov: 40, shift: 0.13, my: 0.14, md: 1.0, span: 18, fog: [60, 200] },
  robot: { pos: [180.5, 2.6, -29.5], at: [174, 1.3, -37.5], fov: 36, shift: 0.15, my: 0.14, md: 1.05, span: 14, fog: [55, 170] },
};
export const JOURNEY = ['hero', 'puerto', 'ruta', 'almacen', 'cliente'];

const { lerp, clamp, smootherstep } = THREE.MathUtils;

function makeEnv(renderer) {
  const s = new THREE.Scene();
  s.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide,
    vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec3 p;void main(){vec3 a=vec3(.42,.5,.49),b=vec3(.86,.92,.91),c=vec3(1.15,1.18,1.2);float y=p.y;vec3 k=y<0.?mix(b,a,min(1.,-y*3.)):mix(b,c,y);gl_FragColor=vec4(k,1.);}',
  })));
  const p = new THREE.Mesh(new THREE.PlaneGeometry(30, 14), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 4.7, 4.2) }));
  p.position.set(-20, 28, 22); p.lookAt(0, 0, 0); s.add(p);
  const g = new THREE.PMREMGenerator(renderer), t = g.fromScene(s, 0.03).texture; g.dispose();
  return t;
}

function makeLand() {
  const g = new THREE.Group(), X = 56, R = 9;
  const s = new THREE.Shape();
  s.moveTo(-600, 600); s.lineTo(-600, 0); s.lineTo(X - R, 0); s.absarc(X - R, -R, R, Math.PI / 2, 0, true); s.lineTo(X, -600); s.lineTo(700, -600); s.lineTo(700, 600); s.closePath();
  const land = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 6, bevelEnabled: false, curveSegments: 20 }).rotateX(-Math.PI / 2).translate(0, -6, 0), M.ground);
  land.receiveShadow = true; g.add(land);
  const k = new Kit();
  k.box(500, 0.5, 1.2, M.quay, X - R - 250, 0, -0.6, 0.08); k.box(500, 0.4, 0.4, M.kraft, X - R - 250, -0.9, 0.12);
  for (let x = -96; x < 46; x += 9.5) { k.box(0.7, 1.6, 0.6, M.rubber, x, -2, 0.35, 0.1); k.cyl(0.32, 0.7, M.dark, x + 4, 0.8, -0.6, 'y', 14, 0.42); }
  for (const z of [-3, -17]) k.box(150, 0.03, 0.35, M.steel, -18, 0, z);
  // carretera
  k.box(700, 0.04, 9, M.asphalt, 100, 0, -10);
  for (const z of [-6, -14]) k.box(700, 0.02, 0.16, M.line, 100, 0.04, z);
  for (let x = -120; x < 300; x += 6) k.box(2.8, 0.02, 0.16, M.line, x, 0.04, -9);
  k.box(26, 0.03, 6, M.floor, 62, 0, -17.6, 0); k.box(26, 0.02, 0.14, M.kraft, 62, 0.03, -20.4);
  // jardines
  for (const [x, z, w, d] of [[60, -26, 24, 9], [60, 2.5, 20, 9], [-60, -62, 330, 16], [138, -25, 34, 12], [146, 8, 180, 26], [152, -46, 26, 12], [192, -50, 20, 18], [206, -27, 60, 10], [140, -62, 20, 14]]) k.box(w, 0.09, d, M.grass, x, 0, z, 0.04);
  g.add(k.build(), Mo.backdrop());
  return g;
}

export async function createWorld(canvas, { shots = JOURNEY, reduced = false, onReady } = {}) {
  await Promise.all(['600 40px "Hanken Grotesk Variable"', '600 40px "Poppins"'].map((f) => document.fonts.load(f, 'Almodóvar')));

  const small = Math.min(innerWidth, innerHeight) < 700;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  let dpr = Math.min(devicePixelRatio, small ? 1.6 : 1.75);
  renderer.setPixelRatio(dpr);
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 0.94;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  renderer.setClearColor(C.sky);
  const sky = makeSky(); scene.add(sky);
  scene.fog = new THREE.Fog(C.sky, 100, 300);
  scene.environment = makeEnv(renderer); scene.environmentIntensity = 0.66;
  const sun = new THREE.DirectionalLight(0xfff0dc, 3.0);
  sun.castShadow = true; sun.shadow.mapSize.set(small ? 1536 : 2048, small ? 1536 : 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05; sun.shadow.radius = 3;
  scene.add(sun, sun.target);
  const sunDir = new THREE.Vector3(-0.5, 0.95, 0.78).normalize();

  const sea = makeSea(!small); scene.add(sea.mesh, makeLand());
  const pipe = small ? null : makePipeline(renderer);
  let level = small ? 0 : 2; // 2: reflejo + sombras de contacto, 1: sin reflejo, 0: directo

  /* --- Puerto --- */
  const boat = Mo.ship(); boat.position.set(0, 0, 11.5); scene.add(boat);
  const cr = Mo.crane(); scene.add(cr.group);
  const yard = [], rnd = Mo.seeded(5);
  for (let bx = -3; bx <= 2; bx++) for (let row = 0; row < 7; row++) {
    if (row === 3) continue;
    const h = Math.floor(1 + rnd() * 4.2);
    for (let y = 0; y < h; y++) yard.push({ x: bx * 13.4 + (bx > -3 ? 3 : 0), y: y * Mo.CH, z: -27 - row * 2.8 - (row > 3 ? 2 : 0), front: row === 0 });
  }
  scene.add(Mo.containerField(yard, 23));
  scene.add(scatter(Mo.lamp(15), [-32, -4, 30, 48].map((x) => mat4(x, 0, -23))));
  scene.add(scatter(Mo.lamp(9), [40, 92, 128, 146].map((x) => mat4(x, 0, -3, Math.PI / 2))));

  // contenedor que viaja en la grúa
  const hungMat = Mo.tintMat.clone(); const hung = Mo.container(hungMat); hung.visible = false; scene.add(hung);
  const tones = [0, 4, 2, 3, 6, 1].map((i) => Mo.TONES[i]);
  const P = 17; // segundos por contenedor
  const cs = { z: 11.5, y: 18, carry: 0 };
  const TOP = 20.5, SHIPY = 0.2, TRUCKY = 1.37;
  const ctl = gsap.timeline({ paused: true });
  ctl.to(cs, { y: SHIPY + Mo.CH, duration: 3, ease: 'sine.inOut' }, 0).set(cs, { carry: 1 }, 3.3)
    .to(cs, { y: TOP, duration: 3.6, ease: 'sine.inOut' }, 3.6).to(cs, { z: -11.4, duration: 3.4, ease: 'sine.inOut' }, 6.4)
    .to(cs, { y: TRUCKY + Mo.CH, duration: 3, ease: 'sine.inOut' }, 9.6).set(cs, { carry: 0 }, 12.8)
    .to(cs, { y: TOP - 2.5, duration: 1.8, ease: 'sine.inOut' }, 13).to(cs, { z: 11.5, duration: 2.6, ease: 'sine.inOut' }, 14.4);
  ctl.set({}, {}, P);

  /* --- Camiones: recorren un ciclo de 2P, desfasados P --- */
  const trucks = [M.white, M.mint].map((m, i) => { const t = Mo.truck(m); t.i = i; scene.add(t.group); return t; });
  // camión en espera junto a la ruta
  const parked = Mo.truck(M.white); parked.group.position.set(62, 0, -17.4); parked.cargoMat.color.copy(Mo.TONES[2]); scene.add(parked.group);
  const TX0 = -150, TX1 = 250, ARR = 11.5, DEP = 13.6;
  // posición del camión respecto a su ciclo (0 = P antes de recibir carga)
  const truckX = (t) => {
    if (t < ARR) { const u = t / ARR; return lerp(TX0, 0, 1 - (1 - u) ** 2.2); }
    if (t < DEP) return 0;
    const u = (t - DEP) / (2 * P + 0 - DEP); return TX1 * u ** 1.55;
  };

  /* --- Almacén --- */
  const wh = Mo.warehouse(36, 26, 8.5); wh.position.set(80, 0, -19); scene.add(wh);
  const RX = 84, RZ = -42.5, BAYS = 9, LEVELS = 4;
  const rk = Mo.rack(BAYS, LEVELS); rk.position.set(RX, 0, RZ); scene.add(rk);
  const rk2 = rk.clone(); rk2.scale.x = 0.55; rk2.rotation.y = Math.PI / 2; rk2.position.set(81.4, 0, -24); scene.add(rk2);
  const kinds = [[], [], [], []], pr = Mo.seeded(77);
  const slot = { b: 4, side: 0, l: 2 };
  for (let l = 0; l < LEVELS; l++) for (let b = 0; b < BAYS; b++) for (const side of [0, 1]) {
    if ((l === slot.l && b === slot.b && side === slot.side)) continue;
    if (pr() < 0.1) continue;
    kinds[Math.floor(pr() * 4)].push(mat4(RX + b * Mo.BAY + (side ? 2.12 : 0.8), l * Mo.LEVEL, RZ, 0));
  }
  for (let l = 0; l < LEVELS; l++) for (let i = 0; i < 8; i++) if (pr() > 0.12) kinds[Math.floor(pr() * 4)].push(mat4(81.4, l * Mo.LEVEL, -24.9 - i * 1.62, Math.PI / 2));
  for (const [x, z] of [[108, -22.5], [109.6, -22.4], [111.3, -22.6], [108, -24], [84.6, -21.4]]) kinds[Math.floor(pr() * 4)].push(mat4(x, 0, z, 0.03));
  kinds.forEach((ms, i) => ms.length && scene.add(scatter(Mo.pallet(i), ms)));
  const cv = Mo.conveyor(20); cv.position.set(103, 0, -27.5); scene.add(cv);

  const fk = Mo.forklift(); scene.add(fk.group);
  const load = Mo.pallet(1), refill = load.clone(); scene.add(load, refill);
  const px = RX + slot.b * Mo.BAY + 0.8, py = slot.l * Mo.LEVEL;
  const f = { u: 0, d: 0, dz: 0, h: 0.2, stage: 0, belt: 0, fill: 0 };
  const FP = 24, ez = 'sine.inOut';
  const ftl = gsap.timeline({ paused: true });
  ftl.to(f, { h: py + 0.01, duration: 2.6, ease: ez }, 0.2).to(f, { dz: 1, duration: 1.7, ease: ez }, 2.2).set(f, { stage: 1 }, 4)
    .to(f, { h: py + 0.16, duration: 0.6, ease: ez }, 4).to(f, { dz: 0, duration: 1.8, ease: ez }, 4.7).to(f, { h: 0.3, duration: 2.8, ease: ez }, 6.2)
    .to(f, { u: 1, duration: 3.2, ease: ez }, 8.4).to(f, { h: 0.68, duration: 1.2, ease: ez }, 11.4)
    .to(f, { d: 1, duration: 3, ease: ez }, 11.7).to(f, { h: 0.5, duration: 0.5, ease: ez }, 14.8).set(f, { stage: 2 }, 15.3)
    .to(f, { h: 0.42, duration: 0.3 }, 15.3).to(f, { d: 0, duration: 2.6, ease: ez }, 15.8).to(f, { belt: 19, duration: 7.5, ease: 'power1.in' }, 16.6)
    .to(f, { u: 0, duration: 3.2, ease: ez }, 18.5).to(f, { h: 0.2, duration: 1, ease: ez }, 18.5).to(f, { fill: 1, duration: 2.4, ease: ez }, 17.5);
  ftl.set({}, {}, FP);
  const A = [px, -37.2], B = [px, -27.5], D = [94, -27.5];
  const fpose = (u, d, dz) => {
    const v = 1 - u;
    const x = v * v * A[0] + 2 * v * u * B[0] + u * u * D[0] + d * (103.75 - 1.72 - D[0]);
    const z = v * v * A[1] + 2 * v * u * B[1] + u * u * D[1] - dz * (A[1] - (RZ + 1.72));
    const tx = 2 * v * (B[0] - A[0]) + 2 * u * (D[0] - B[0]), tz = 2 * v * (B[1] - A[1]) + 2 * u * (D[1] - B[1]);
    return [x, z, Math.atan2(tz, -tx)];
  };

  /* --- Cliente --- */
  const sh = Mo.shop(); sh.position.set(175, 0, -44); scene.add(sh);
  const tw = Mo.town(); tw.position.z = -22; scene.add(tw);
  const vn = Mo.van(); vn.group.position.set(168.6, 0, -35.2); vn.group.rotation.y = Math.PI; scene.add(vn.group);
  const flow = [0, 1, 2].map(() => { const v = Mo.van(); v.group.rotation.y = Math.PI; scene.add(v.group); return v; });
  const rb = Mo.robot(); scene.add(rb.group);
  { const k = new Kit(); k.box(60, 0.05, 5.5, M.asphalt, 172, 0, -35.2); k.box(60, 0.14, 2.2, M.quay, 172, 0, -38.4, 0.03);
    k.box(1.6, 0.07, 1.5, M.steel, 172.1, 0.0, -35.2); scene.add(k.build()); }
  const trees = [[50, -23.5], [56, -25], [63, -23.6], [70, -25], [75.5, -22.5], [46, -4.4], [120, -20], [126, -23], [133, -19.6], [140, -22], [152, -22], [186, -32], [191, -38], [161, -44], [157, -40], [195, -31], [148, -28], [112, 3.6], [55, -30], [66, -33], [72, -40]];
  const farTrees = [];
  for (let i = 0; i < 34; i++) farTrees.push([-190 + i * 7.6 + ((i * 37) % 5), -58 - ((i * 23) % 9)]);
  for (const x of [128, 139, 151, 163, 176, 190, 205]) farTrees.push([x, 2.5 + (x % 4)]);
  const plant = (proto, list) => { const g = scatter(proto, list.map(([x, z], i) => mat4(x, 0, z, i * 1.3, 1.15 + ((i * 37) % 10) / 13))); scene.add(g); return g; };
  const near = plant(Mo.tree(small ? 2 : 3), trees); const farT = plant(Mo.tree(1), farTrees); farT.children.forEach((m) => { m.castShadow = false; });

  /* --- Vida: personas, gaviotas, remolcador, banderas --- */
  const crew = [
    [{ vest: M.kraft, tablet: true }, { a: [14, -20.6], face: 2.6 }], [{ vest: M.mint, helmet: M.kraft }, { a: [16.5, -21.4], b: [36, -21.4], wait: 4 }], [{ vest: M.kraft }, { a: [-12, -20.4], b: [-30, -20.4], off: 9 }],
    [{ vest: M.kraft, tablet: true }, { a: [70.4, -14.9], face: 2.5 }], [{ vest: M.mint, helmet: M.kraft }, { a: [71.6, -15.9], face: -1.2 }], [{ vest: M.kraft }, { a: [57, -14.8], b: [68, -14.8], wait: 2.5, off: 5 }],
    [{ vest: M.kraft, tablet: true }, { a: [102.4, -39.9, 0.06], b: [106.6, -39.9, 0.06], wait: 6, speed: 0.8 }], [{ vest: M.mint, helmet: M.kraft }, { a: [106.3, -25.4, 0.06], face: -0.5 }], [{ vest: M.kraft }, { a: [86, -37, 0.06], b: [86, -26, 0.06], wait: 4, off: 3 }],
    [{ vest: M.teal, helmet: null }, { a: [177.3, -38.4, 0.14], face: -0.9 }], [{ vest: M.mint, helmet: null, legs: M.taupe }, { a: [181, -37.8, 0.14], b: [200, -37.8, 0.14], wait: 2 }], [{ vest: M.sage, helmet: null }, { a: [166, -38.6, 0.14], b: [146, -38.6, 0.14], off: 11, wait: 3 }],
  ].map(([o, path]) => { const p = person(o); scene.add(p.group); return { p, path }; });
  const birds = gulls(small ? 6 : 10); scene.add(birds);
  const tg = tug(); scene.add(tg);
  const f1 = flag(M.kraft); f1.position.set(-39.85, 11.8, 0); boat.add(f1);
  const f2 = flag(M.sage, 2.4, 1.5); f2.position.set(37, 9, 0); boat.add(f2);
  { const k = new Kit(); k.cyl(0.08, 5.4, M.white, 37, 7.2, 0, 'y', 8); boat.add(k.build()); }
  const blink = new THREE.MeshStandardMaterial({ color: 0xffc27a, emissive: 0xff9a3c });
  const dot = (parent, r, x, y, z) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, r * 2.1, 14), blink); m.position.set(x, y, z); parent.add(m); };
  dot(fk.group, 0.085, -0.75, 2.34, 0.3); dot(cr.group, 0.35, 0, cr.H + 14.8, -5); dot(cr.group, 0.3, 0, cr.H + 4.6, 24);
  const brake = trucks.map((t) => { const m = new THREE.MeshStandardMaterial({ color: 0xb5533f, emissive: 0xff3a1a, emissiveIntensity: 0 }); for (const z of [-0.9, 0.9]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.18, 0.44), m); b.position.set(-6.21, 0.93, z); t.group.add(b); } return m; });
  birds.traverse((o) => { o.castShadow = o.isMesh; });
  cleanCoat(boat);
  weather(scene);

  scene.traverse((o) => { if (o.isMesh && o !== sky) o.frustumCulled = !o.isInstancedMesh || o.count > 1; });

  /* --- Actualización por tiempo --- */
  const tmp = new THREE.Vector3();
  function tick(t) {
    uT.value = t;
    boat.position.y = Math.sin(t * 0.6) * 0.12; boat.rotation.x = Math.sin(t * 0.45) * 0.006; boat.rotation.z = Math.sin(t * 0.33) * 0.0022;
    birds.userData.tick(t); f1.userData.tick(t); f2.userData.tick(t + 2);
    for (const { p, path } of crew) stroll(p, t, path);
    blink.emissiveIntensity = 0.3 + 3.2 * Math.max(0, Math.sin(t * 5.5)) ** 4;
    { const a = t * 0.052 + 3.6, x = -14 + Math.cos(a) * 34, z = 40 + Math.sin(a) * 7, dx = -Math.sin(a) * 34, dz = Math.cos(a) * 7, l = Math.hypot(dx, dz);
      tg.position.set(x, -2.05 + Math.sin(t * 1.1) * 0.12, z); tg.rotation.set(Math.sin(t * 1.3) * 0.035, Math.atan2(-dz, dx), Math.sin(t * 0.9) * 0.025); sea.U.uTug.value.set(x, z, dx / l, dz / l); }
    // grúa
    const n = Math.floor(t / P); ctl.time(t % P);
    cr.trolley.position.z = cs.z;
    // la carga se balancea como péndulo según el largo del cable
    const cl = cr.H - cs.y, sw = 0.016 * Math.sin(t * 1.45) * Math.min(1, cl / 12) * (cs.y > 6.5 ? 1 : Math.max(0, (cs.y - 4) / 2.5)), sz = cs.z + sw * cl, tw2 = Math.sin(t * 0.7) * 0.012 * (cs.y > 8 ? 1 : 0);
    cr.spreader.position.set(0, cs.y, sz); cr.spreader.rotation.set(sw, tw2, 0);
    for (const c of cr.cables) { const l = cr.H + 0.6 - cs.y - 0.8; c.scale.y = l; c.position.set(c.userData.x, cs.y + 0.8 + l / 2, (cs.z + sz) / 2 + c.userData.z); c.rotation.x = -sw; }
    hung.visible = cs.carry > 0.5; hung.position.set(0, cs.y - Mo.CH, sz); hung.rotation.set(sw, tw2, 0); hungMat.color.copy(tones[n % tones.length]);
    // camiones: descargan en t%P = 12.8
    for (const tr of trucks) {
      const c = (t + (tr.i ? P : 0)) % (2 * P), x = truckX(c), k = Math.floor((t + (tr.i ? P : 0)) / (2 * P)) * 2 - (tr.i ? 1 : 0);
      const v = (truckX(Math.min(2 * P - 0.01, c + 0.1)) - x) / 0.1; tr.group.position.set(x, Math.sin(x * 1.9) * 0.018 * Math.min(1, v / 5), -11.4); tr.group.rotation.z = c < ARR ? -0.004 * Math.min(1, v / 8) : 0.003 * Math.min(1, v / 6) * (c < DEP + 4 ? 1 : 0); brake[tr.i].emissiveIntensity = c > ARR - 6 && c < DEP ? 2.2 : 0; tr.wheels.forEach((w) => (w.rotation.z = -x / tr.r));
      tr.cargo.visible = c >= 12.8; tr.cargoMat.color.copy(tones[((k % tones.length) + tones.length) % tones.length]);
    }
    // montacargas
    ftl.time(t % FP);
    const [fx, fz, fa] = fpose(f.u, f.d, f.dz);
    const move = fx * Math.cos(fa) - fz * Math.sin(fa);
    fk.group.position.set(fx, 0.06, fz); fk.group.rotation.y = fa; fk.wheels.forEach((w) => (w.rotation.z = -move / fk.r)); fk.lift(f.h);
    refill.visible = f.fill > 0; refill.position.set(px, py, lerp(RZ - 4, RZ, f.fill));
    if (f.stage < 0.5) { load.position.set(px, py, RZ); load.rotation.y = 0; }
    else if (f.stage < 1.5) { tmp.set(1.72, f.h + 0.06, 0).applyAxisAngle(THREE.Object3D.DEFAULT_UP, fa).add(tmp.clone().set(fx, 0, fz)); load.position.copy(tmp); load.rotation.y = fa - Math.PI / 2; }
    else { load.position.set(103.75 + f.belt, 0.5, -27.5); load.rotation.y = -Math.PI / 2; }
    // robot de entrega
    const RP = 13, r = (t % RP) / RP;
    const go = r < 0.44 ? smootherstep(r, 0.06, 0.44) : 1 - smootherstep(r, 0.54, 0.92);
    const a = [172.9, -35.2], b = [174.9, -35.6], d = [174.5, -41.5];
    const bz = (i) => (1 - go) ** 2 * a[i] + 2 * go * (1 - go) * b[i] + go * go * d[i];
    const dx = 2 * (1 - go) * (b[0] - a[0]) + 2 * go * (d[0] - b[0]), dzz = 2 * (1 - go) * (b[1] - a[1]) + 2 * go * (d[1] - b[1]);
    rb.group.position.set(bz(0), 0.12, bz(1)); rb.group.rotation.y = Math.atan2(-dzz, dx); rb.load.visible = r < 0.5;
    // segunda camioneta sobre la carretera, sentido contrario
    flow.forEach((v, i) => { const vx = 260 - ((t * 11 + 60 + i * 127) % 381); v.group.position.set(vx, 0, -7.1); v.wheels.forEach((w) => (w.rotation.z = vx / v.r)); });
  }

  /* --- Cámara --- */
  const cam = new THREE.PerspectiveCamera(34, 1, 0.9, 720);
  const S = shots.map((n) => SHOTS[n]);
  const vec = (k) => S.map((s) => new THREE.Vector3(...s[k]));
  const pPos = vec('pos'), pAt = vec('at');
  let span = 60, seaOn = true, W = 1, H = 1, prog = 0, target = 0; const ptr = { x: 0, y: 0, tx: 0, ty: 0 };
  const pos = new THREE.Vector3(), at = new THREE.Vector3(), side = new THREE.Vector3();
  function place(p) {
    const i = Math.min(Math.floor(p), S.length - 1), j = Math.min(i + 1, S.length - 1), u = smootherstep(p - i, 0, 1);
    const g = (k, q) => (q === undefined ? lerp(S[i][k], S[j][k], u) : lerp(S[i][k][q], S[j][k][q], u));
    pos.lerpVectors(pPos[i], pPos[j], u); at.lerpVectors(pAt[i], pAt[j], u);
    const arc = Math.sin(u * Math.PI); pos.y += arc * Math.min(9, pPos[i].distanceTo(pPos[j]) * 0.11);
    const portrait = clamp((1.25 - W / H) / 0.65, 0, 1);
    pos.sub(at).multiplyScalar(lerp(1, g('md') * 1.35, portrait)).add(at);
    const dist = pos.distanceTo(at);
    side.crossVectors(tmp.copy(at).sub(pos), THREE.Object3D.DEFAULT_UP).normalize();
    pos.addScaledVector(side, ptr.x * dist * 0.035); pos.y += ptr.y * dist * 0.02;
    cam.position.copy(pos); cam.lookAt(at); cam.fov = g('fov'); cam.aspect = W / H;
    cam.setViewOffset(W, H, -g('shift') * W * (1 - portrait), -g('my') * H * portrait, W, H);
    scene.fog.near = g('fog', 0) * lerp(1, 1.4, portrait); scene.fog.far = g('fog', 1) * lerp(1, 1.4, portrait);
    const sp = g('span'), sc = sun.shadow.camera;
    sun.target.position.copy(at); sun.position.copy(at).addScaledVector(sunDir, 120); sun.target.updateMatrixWorld();
    if (Math.abs(sc.right - sp) > 0.05) { sc.left = -sp; sc.right = sp; sc.top = sp; sc.bottom = -sp; sc.near = 10; sc.far = 260; sc.updateProjectionMatrix(); }
    sun.shadow.radius = lerp(4, 2, clamp(sp / 80, 0, 1)); sky.position.copy(cam.position); span = sp; seaOn = at.x < 50;
  }
  function resize() {
    W = canvas.clientWidth || 1; H = canvas.clientHeight || 1; renderer.setSize(W, H, false); pipe?.resize(); sea.resize(W, H);
  }
  new ResizeObserver(() => { resize(); if (reduced) draw(); }).observe(canvas);
  resize();

  const inland = [wh, rk, rk2, cv, fk.group, load, sh, tw, vn.group, rb.group, near, farT, parked.group, ...crew.map((c) => c.p.group)];
  renderer.shadowMap.autoUpdate = false; let frame = 0;
  let time = 5.2, last = 0, on = false, raf = 0, slow = 0;
  function draw() {
    tick(time); place(prog); cam.updateMatrixWorld();
    frame++;
    renderer.shadowMap.needsUpdate = reduced || (frame & 1) === 1 || frame < 3;
    if (level > 1 && seaOn) {
      // el reflejo se alterna con las sombras y omite lo que nunca se refleja en el agua
      if (reduced || (frame & 1) === 0 || frame < 3) { inland.forEach((o) => { o.visible = false; }); sea.reflect(renderer, scene, cam); inland.forEach((o) => { o.visible = true; }); }
    } else sea.off();
    renderer.setRenderTarget(null);
    if (level > 0) pipe.render(scene, cam, clamp(span * 0.035, 0.6, 2.6)); else renderer.render(scene, cam);
  }
  function loop(now) {
    raf = on ? requestAnimationFrame(loop) : 0;
    const raw = (now - last) / 1000, dt = Math.min(0.05, raw || 0); last = now;
    // si el equipo va justo, baja la resolución antes que los cuadros
    slow = raw > 0.0225 && raw < 0.25 ? slow + 1 : Math.max(0, slow - 0.5);
    if (slow > 40 && level > 0) { level--; slow = 0; }
    else if (slow > 40 && dpr > 1) { dpr = Math.max(1, dpr - 0.3); renderer.setPixelRatio(dpr); resize(); slow = 0; }
    time += dt; prog += (target - prog) * (1 - Math.exp(-dt * 5.5));
    ptr.x += (ptr.tx - ptr.x) * 0.05; ptr.y += (ptr.ty - ptr.y) * 0.05;
    draw();
  }
  const api = {
    setProgress(p) { target = clamp(p, 0, S.length - 1); if (reduced) { prog = Math.round(target); draw(); } },
    play() { if (on || reduced) return; on = true; last = performance.now(); raf = requestAnimationFrame(loop); },
    pause() { on = false; cancelAnimationFrame(raf); },
    snap(t, p) { time = t; prog = target = p; draw(); },
    info: renderer.info, get level() { return level; }, set level(v) { level = v; },
  };
  if (!reduced && matchMedia('(hover:hover)').matches) addEventListener('pointermove', (e) => { ptr.tx = (e.clientX / innerWidth) * 2 - 1; ptr.ty = 1 - (e.clientY / innerHeight) * 2; }, { passive: true });
  new IntersectionObserver(([e]) => (e.isIntersecting && !document.hidden ? api.play() : api.pause())).observe(canvas);
  document.addEventListener('visibilitychange', () => { if (document.hidden) api.pause(); else if (canvas.getBoundingClientRect().bottom > 0) api.play(); });
  renderer.compile(scene, cam); draw(); onReady?.();
  return api;
}
