import * as THREE from 'three';
import gsap from 'gsap';
import { Kit, M, C, mat4, scatter } from './kit.js';
import * as Mo from './models.js';

/* Tomas de cámara. shift: desplaza la escena (fracción del ancho) para dejar sitio al texto;
   my: desplazamiento vertical en pantallas verticales. */
export const SHOTS = {
  hero: { pos: [-52, 17, 104], at: [4, 20.5, 0], fov: 34, shift: 0.2, my: 0.16, md: 1.5, span: 78, fog: [135, 340] },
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

function makeSea(uniforms) {
  const m = new THREE.MeshStandardMaterial({ color: 0x3f7371, roughness: 0.16, metalness: 0.05 });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uT = uniforms.uT;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <project_vertex>', '#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vW; uniform float uT;
vec2 wv(vec2 p, vec2 d, float f, float s){ return d*f*cos(dot(p,d)*f+uT*s); }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{ vec2 p=vW.xz; p+=vec2(sin(p.y*.13+uT*.2),cos(p.x*.11-uT*.17))*2.2; vec2 g=vec2(0.);
g+=wv(p,vec2(.8,.6),.32,.7)*.16; g+=wv(p,vec2(-.5,.86),.55,.9)*.1; g+=wv(p,vec2(.97,-.24),.9,1.2)*.07;
g+=wv(p,vec2(.3,.95),1.7,1.7)*.03; g+=wv(p,vec2(-.88,.47),2.6,2.1)*.018;
g*=exp(-length(vW-cameraPosition)*.007);
normal=normalize((viewMatrix*vec4(normalize(vec3(-g.x,1.,-g.y)),0.)).xyz); }`);
  };
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400).rotateX(-Math.PI / 2), m);
  sea.position.y = -2.4; sea.receiveShadow = true;
  return sea;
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
  g.add(k.build());
  return g;
}

export async function createWorld(canvas, { shots = JOURNEY, reduced = false, onReady } = {}) {
  await Promise.all(['600 40px "Hanken Grotesk Variable"', '400 40px "Abril Fatface"'].map((f) => document.fonts.load(f, 'Almodóvar')));

  const small = Math.min(innerWidth, innerHeight) < 700;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  let dpr = Math.min(devicePixelRatio, small ? 1.6 : 1.75);
  renderer.setPixelRatio(dpr);
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 0.94;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(C.sky);
  scene.fog = new THREE.Fog(C.sky, 100, 300);
  scene.environment = makeEnv(renderer); scene.environmentIntensity = 0.62;
  const sun = new THREE.DirectionalLight(0xfff6ea, 2.6);
  sun.castShadow = true; sun.shadow.mapSize.set(small ? 1536 : 2048, small ? 1536 : 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05; sun.shadow.radius = 3;
  scene.add(sun, sun.target);
  const sunDir = new THREE.Vector3(-0.5, 0.95, 0.78).normalize();

  const uniforms = { uT: { value: 0 } };
  scene.add(makeSea(uniforms), makeLand());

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
  scene.add(scatter(Mo.tree(), trees.map(([x, z], i) => mat4(x, 0, z, i * 1.3, 1.15 + ((i * 37) % 10) / 13))));

  scene.traverse((o) => { if (o.isMesh) o.frustumCulled = !o.isInstancedMesh || o.count > 1; });

  /* --- Actualización por tiempo --- */
  const tmp = new THREE.Vector3();
  function tick(t) {
    uniforms.uT.value = t;
    boat.position.y = Math.sin(t * 0.6) * 0.09; boat.rotation.x = Math.sin(t * 0.45) * 0.004;
    // grúa
    const n = Math.floor(t / P); ctl.time(t % P);
    cr.trolley.position.z = cs.z; cr.spreader.position.set(0, cs.y, cs.z);
    for (const c of cr.cables) { const l = cr.H + 0.6 - cs.y - 0.8; c.scale.y = l; c.position.set(c.userData.x, cs.y + 0.8 + l / 2, cs.z + c.userData.z); }
    hung.visible = cs.carry > 0.5; hung.position.set(0, cs.y - Mo.CH, cs.z); hungMat.color.copy(tones[n % tones.length]);
    // camiones: descargan en t%P = 12.8
    for (const tr of trucks) {
      const c = (t + (tr.i ? P : 0)) % (2 * P), x = truckX(c), k = Math.floor((t + (tr.i ? P : 0)) / (2 * P)) * 2 - (tr.i ? 1 : 0);
      tr.group.position.set(x, 0, -11.4); tr.wheels.forEach((w) => (w.rotation.z = -x / tr.r));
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
  const cam = new THREE.PerspectiveCamera(34, 1, 0.5, 700);
  const S = shots.map((n) => SHOTS[n]);
  const vec = (k) => S.map((s) => new THREE.Vector3(...s[k]));
  const pPos = vec('pos'), pAt = vec('at');
  let W = 1, H = 1, prog = 0, target = 0; const ptr = { x: 0, y: 0, tx: 0, ty: 0 };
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
    sun.shadow.radius = lerp(4, 2, clamp(sp / 80, 0, 1));
  }
  function resize() {
    W = canvas.clientWidth || 1; H = canvas.clientHeight || 1; renderer.setSize(W, H, false);
  }
  new ResizeObserver(() => { resize(); if (reduced) draw(); }).observe(canvas);
  resize();

  let time = 5.2, last = 0, on = false, raf = 0, slow = 0;
  function draw() { tick(time); place(prog); renderer.render(scene, cam); }
  function loop(now) {
    raf = on ? requestAnimationFrame(loop) : 0;
    const raw = (now - last) / 1000, dt = Math.min(0.05, raw || 0); last = now;
    // si el equipo va justo, baja la resolución antes que los cuadros
    slow = raw > 0.03 ? slow + 1 : Math.max(0, slow - 0.5);
    if (slow > 40 && dpr > 1) { dpr = Math.max(1, dpr - 0.3); renderer.setPixelRatio(dpr); resize(); slow = 0; }
    time += dt; prog += (target - prog) * (1 - Math.exp(-dt * 5.5));
    ptr.x += (ptr.tx - ptr.x) * 0.05; ptr.y += (ptr.ty - ptr.y) * 0.05;
    draw();
  }
  const api = {
    setProgress(p) { target = clamp(p, 0, S.length - 1); if (reduced) { prog = Math.round(target); draw(); } },
    play() { if (on || reduced) return; on = true; last = performance.now(); raf = requestAnimationFrame(loop); },
    pause() { on = false; cancelAnimationFrame(raf); },
    snap(t, p) { time = t; prog = target = p; draw(); },
    info: renderer.info,
  };
  if (!reduced && matchMedia('(hover:hover)').matches) addEventListener('pointermove', (e) => { ptr.tx = (e.clientX / innerWidth) * 2 - 1; ptr.ty = 1 - (e.clientY / innerHeight) * 2; }, { passive: true });
  new IntersectionObserver(([e]) => (e.isIntersecting && !document.hidden ? api.play() : api.pause())).observe(canvas);
  document.addEventListener('visibilitychange', () => { if (document.hidden) api.pause(); else if (canvas.getBoundingClientRect().bottom > 0) api.play(); });
  renderer.compile(scene, cam); draw(); onReady?.();
  return api;
}
