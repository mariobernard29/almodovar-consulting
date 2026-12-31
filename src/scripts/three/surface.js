import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { M, C } from './kit.js';

export const uT = { value: 0 };

// Ruido precalculado en una textura 3D: una lectura en lugar de ocho cálculos por muestra
const uN = (() => {
  const n = 32, d = new Uint8Array(n ** 3); let r = 9301; for (let i = 0; i < d.length; i++) { r = (r * 16807) % 2147483647; d[i] = (r >> 7) & 255; }
  const t = new THREE.Data3DTexture(d, n, n, n); t.format = THREE.RedFormat; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true;
  return { value: t };
})();
export const NOISE = `
uniform sampler3D uN;
float vn(vec3 x){ vec3 i=floor(x),f=fract(x); return textureLod(uN,(i+f*f*(3.-2.*f)+.5)/32.,0.).r; }
float fb(vec3 p){ return vn(p)*.55+vn(p*2.13+7.)*.3+vn(p*4.7+3.)*.15; }`;

/* Desgaste por material: [variación, escala, escurrimientos, rugosidad], losas/placas en metros, vaivén del viento */
const WEAR = new Map([
  [M.ground, { w: [0.2, 0.22, 0, 0.25], p: [6, 0, 6] }], [M.asphalt, { w: [0.42, 1.6, 0, 0.2] }], [M.quay, { w: [0.3, 0.7, 0.25, 0.2], p: [5, 0, 0] }],
  [M.floor, { w: [0.16, 0.3, 0, 0.5], p: [6, 0, 6] }], [M.wall, { w: [0.08, 0.4, 0.14, 0], p: [1.2, 0, 1.2] }], [M.town, { w: [0.1, 0.25, 0.14, 0] }],
  [M.kraft, { w: [0.16, 0.5, 0.26, 0.3] }], [M.white, { w: [0.09, 0.6, 0.13, 0.2] }], [M.taupe, { w: [0.22, 0.8, 0.2, 0.3] }], [M.green, { w: [0.14, 0.6, 0.16, 0.35] }],
  [M.sage, { w: [0.16, 0.7, 0.12, 0.2] }], [M.teal, { w: [0.16, 0.7, 0.12, 0.2] }], [M.carton, { w: [0.16, 3, 0, 0] }], [M.cartonB, { w: [0.16, 3, 0, 0] }],
  [M.wood, { w: [0.42, 6, 0, 0] }], [M.leaf, { w: [0.45, 5, 0, 0], s: 1 }], [M.leafB, { w: [0.45, 5, 0, 0], s: 1 }], [M.grass, { w: [0.34, 2.6, 0, 0] }], [M.shed, { w: [0.1, 0.3, 0.16, 0], p: [2.4, 0, 2.4] }], [M.shedRoof, { w: [0.14, 0.3, 0.1, 0], p: [2.4, 0, 0] }], [M.line, { w: [0.3, 2, 0, 0] }],
]);

function hook(sh) {
  const { w, p = [0, 0, 0], s = 0 } = this.userData.wear;
  sh.uniforms.uW = { value: new THREE.Vector4(...w) }; sh.uniforms.uP = { value: new THREE.Vector3(...p) }; sh.uniforms.uS = { value: s }; sh.uniforms.uT = uT; sh.uniforms.uN = uN;
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO; uniform float uS,uT;')
    .replace('#include <begin_vertex>', `#include <begin_vertex>
vO=position; vec3 io=vec3(0.);
#ifdef USE_INSTANCING
 io=instanceMatrix[3].xyz; vO+=io*1.37;
#endif
if(uS>0.){ float k=max(0.,position.y-1.); transformed.x+=(sin(uT*1.3+io.x)+.5*sin(uT*2.9+io.z+position.y))*.05*k; transformed.z+=cos(uT*1.1+io.z)*.035*k; }`);
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vO; uniform vec4 uW; uniform vec3 uP;${NOISE}
float jl(float x,float s){ if(s<=0.) return 0.; float f=abs(fract(x/s)-.5)*s, a=fwidth(x); return (1.-smoothstep(.0,.03+a*1.2,s*.5-f))*clamp(.09/max(a,.001),0.,1.); }`)
    .replace('#include <color_fragment>', `#include <color_fragment>
float wn=fb(vO*uW.y), wf=vn(vO*uW.y*9.);
float far=1.-smoothstep(25.,110.,length(vViewPosition));
float st=smoothstep(.5,.95,vn(vec3(vO.x*2.6,vO.y*.22,vO.z*2.6)))*smoothstep(.25,.8,vn(vO*.45+5.));
diffuseColor.rgb*=1.+uW.x*((wn-.5)*1.7+(wf-.5)*.5*far);
diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.62,.56,.5),st*uW.z*2.);
float jn=max(jl(vO.x,uP.x),max(jl(vO.y,uP.y),jl(vO.z,uP.z))); diffuseColor.rgb*=1.-.2*jn;`)
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+uW.w*(wn-.5)*1.6,.06,1.);');
}
const BOX = { w: [0.1, 0.55, 0.08, 0.3] };
/** Deja todo el barco y su carga con pintura limpia, sin desgaste */
export function cleanCoat(root) {
  const done = new Map();
  root.traverse((o) => {
    const m = o.material; if (!m?.isMeshStandardMaterial || m.map) return;
    if (!done.has(m)) { const c = m.clone(); delete c.userData.hull; delete c.userData.tint; done.set(m, c); }
    o.material = done.get(m);
  });
}
/** Aplica desgaste a todos los materiales de la escena, incluidas las copias */
export function weather(scene) {
  scene.traverse((o) => {
    const m = o.material; if (!m?.isMeshStandardMaterial || m.map || m.userData.wear) return;
    const w = m.userData.tint ? BOX : WEAR.get(m); if (!w) return;
    m.userData.wear = w; m.onBeforeCompile = hook; m.needsUpdate = true;
  });
}

export function makeSky() {
  const hor = new THREE.Color(C.sky), top = new THREE.Color(0xa3c1c9);
  const m = new THREE.Mesh(new THREE.SphereGeometry(600, 48, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uT, uN, a: { value: hor }, b: { value: top } },
    vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 d; uniform vec3 a,b; uniform float uT; ${NOISE}
void main(){ vec3 n=normalize(d); float y=max(n.y,0.); vec3 c=mix(a,b,smoothstep(.02,.5,y));
 vec2 q=n.xz/(y+.16)*1.5; float k=fb(vec3(q*vec2(.8,1.3)+vec2(uT*.006,0.),uT*.008)); k+=.35*(fb(vec3(q*3.4,2.+uT*.01))-.5);
 float cl=smoothstep(.5,.78,k)*smoothstep(.03,.2,y); c=mix(c,vec3(.96,.965,.95),cl*.72);
 c+=vec3(.16,.13,.08)*pow(max(dot(n,normalize(vec3(-.5,.5,.78))),0.),6.);
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`,
  }));
  m.renderOrder = -1; m.frustumCulled = false;
  return m;
}

/** Mar con reflejo real de la escena, espuma y estela */
export function makeSea(reflect) {
  const geo = new THREE.PlaneGeometry(1400, 1400).rotateX(-Math.PI / 2);
  const refl = reflect ? new Reflector(new THREE.PlaneGeometry(1400, 1400), { textureWidth: 512, textureHeight: 288, multisample: 0, clipBias: 0.002 }) : null;
  const U = { uT, uN, uR: { value: refl?.getRenderTarget().texture ?? null }, uM: { value: new THREE.Matrix4() }, uOn: { value: 0 }, uTug: { value: new THREE.Vector4(0, 0, 1, 0) } };
  const m = new THREE.MeshStandardMaterial({ color: 0x2c5f60, roughness: 0.2, metalness: 0 });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <project_vertex>', '#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vW; uniform float uT,uOn; uniform sampler2D uR; uniform mat4 uM; uniform vec4 uTug; vec2 sG; float sF; ${NOISE}
vec2 wv(vec2 p, vec2 d, float f, float s){ return d*f*cos(dot(p,d)*f+uT*s); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{ vec2 p=vW.xz; float n=fb(vec3(p*.9,uT*.35)), n2=fb(vec3(p*.12,uT*.05));
 diffuseColor.rgb*=.72+.6*n2;
 float s=(38.-p.x)/85., w=6.95*(s>.66?max(0.,1.-pow((s-.66)/.34,1.5)):mix(.6,1.,smoothstep(0.,.16,s)));
 float d=(s>-.02&&s<1.02)?abs(p.y-11.5)-w:9.; sF=smoothstep(1.7,.1,d)*smoothstep(.36,.62,n);
 sF=max(sF,smoothstep(1.1,.1,p.y)*step(p.x,48.)*smoothstep(.4,.62,n)*.8);
 vec2 r=p-uTug.xy; float a=dot(r,uTug.zw), b=dot(r,vec2(-uTug.w,uTug.z));
 float bk=-a, wd=1.5+bk*.17; float in1=step(-4.6,a*-1.)*smoothstep(30.,4.,bk);
 float edge=exp(-pow((abs(b)-wd)/.55,2.))+.55*exp(-pow(b/1.1,2.))*step(2.,bk);
 sF=max(sF,clamp(in1*edge,0.,1.)*smoothstep(.3,.6,n)*.9); sF=clamp(sF,0.,1.);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.92,.9),sF); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.85,sF);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{ vec2 p=vW.xz; p+=vec2(sin(p.y*.13+uT*.2),cos(p.x*.11-uT*.17))*2.2; vec2 g=vec2(0.);
g+=wv(p,vec2(.8,.6),.32,.7)*.13; g+=wv(p,vec2(-.5,.86),.55,.9)*.09; g+=wv(p,vec2(.97,-.24),.9,1.2)*.06;
g+=wv(p,vec2(.3,.95),1.7,1.7)*.03; g+=wv(p,vec2(-.88,.47),2.6,2.1)*.02;
float e=.18; vec3 q=vec3(p*1.5,uT*.55); float n0=fb(q); g+=vec2(fb(q+vec3(e,0,0))-n0,fb(q+vec3(0,e,0))-n0)/e*.2;
g*=exp(-length(vW-cameraPosition)*.006); sG=g;
normal=normalize((viewMatrix*vec4(normalize(vec3(-g.x,1.,-g.y)),0.)).xyz); }`)
      .replace('#include <opaque_fragment>', `{ vec4 pc=uM*vec4(vW,1.); vec2 uv=pc.xy/pc.w+sG*vec2(.05,.09);
 vec3 r=texture2D(uR,clamp(uv,.002,.998)).rgb; float c=clamp(dot(normalize(vViewPosition),normal),0.,1.);
 float f=.06+.94*pow(1.-c,3.2); outgoingLight=mix(outgoingLight,r,clamp(f,0.,.82)*(1.-sF)*uOn); }
#include <opaque_fragment>`);
  };
  const sea = new THREE.Mesh(geo, m); sea.position.y = -2.4; sea.receiveShadow = true;
  if (refl) { refl.rotation.x = -Math.PI / 2; refl.position.y = -2.4; refl.updateMatrixWorld(); }
  const inv = refl && refl.matrixWorld.clone().invert();
  return {
    mesh: sea, U,
    reflect(renderer, scene, cam) {
      if (!refl) return;
      sea.visible = false; refl.onBeforeRender(renderer, scene, cam); sea.visible = true;
      U.uM.value.copy(refl.material.uniforms.textureMatrix.value).multiply(inv); U.uOn.value = 1;
    },
    resize(w, h) { refl?.getRenderTarget().setSize(Math.max(2, Math.round(w / 2)), Math.max(2, Math.round(h / 2))); },
    off() { U.uOn.value = 0; },
  };
}
