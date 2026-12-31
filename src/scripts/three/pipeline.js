import * as THREE from 'three';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';

/* Sombras de contacto (oclusión ambiental) a media resolución, a partir de la profundidad de la escena. */
const vs = 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }';
const POS = `uniform sampler2D tD; uniform mat4 iP; varying vec2 v;
vec3 vp(vec2 u){ vec4 p=iP*vec4(u*2.-1.,textureLod(tD,u,0.).r*2.-1.,1.); return p.xyz/p.w; }`;

export function makePipeline(renderer) {
  const depth = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
  const main = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4, depthTexture: depth });
  const o = { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
  const a = new THREE.WebGLRenderTarget(4, 4, o), b = new THREE.WebGLRenderTarget(4, 4, o);
  const iP = { value: new THREE.Matrix4() }, tD = { value: depth }, px = { value: new THREE.Vector2() };
  const mk = (uniforms, fragmentShader) => new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: { iP, tD, px, ...uniforms }, vertexShader: vs, fragmentShader, depthTest: false, depthWrite: false }));
  const ao = mk({ R: { value: 1 }, sc: { value: 1 } }, `${POS} uniform vec2 px; uniform float R,sc;
void main(){ if(textureLod(tD,v,0.).r>=.99999){ gl_FragColor=vec4(1.); return; }
 vec3 P=vp(v), r1=vp(v+vec2(px.x,0.))-P, r2=P-vp(v-vec2(px.x,0.)), u1=vp(v+vec2(0.,px.y))-P, u2=P-vp(v-vec2(0.,px.y));
 vec3 n=normalize(cross(abs(r1.z)<abs(r2.z)?r1:r2,abs(u1.z)<abs(u2.z)?u1:u2));
 float rad=clamp(R*sc/-P.z,px.y*2.,.16), asp=px.x/px.y, s=0.;
 float t=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2831;
 for(int i=0;i<14;i++){ float k=(float(i)+.5)/14., g=t+float(i)*2.39996; vec3 d=vp(v+vec2(cos(g)*asp,sin(g))*rad*k)-P;
  float vv=dot(d,d), f=max(R*R-vv,0.)/(R*R); s+=f*f*f*max((dot(d,n)-.004*-P.z*.4)/sqrt(vv+1e-4),0.); }
 float A=clamp(1.-s*5.5/14.,0.,1.); gl_FragColor=vec4(vec3(mix(A,1.,smoothstep(130.,260.,-P.z))),1.); }`);
  const blur = mk({ tA: { value: null }, dir: { value: new THREE.Vector2() } }, `${POS} uniform sampler2D tA; uniform vec2 px,dir;
void main(){ float z=vp(v).z,s=0.,w=0.; for(int i=-3;i<=3;i++){ vec2 u=v+dir*px*float(i); float k=exp(-float(i*i)*.16)*exp(-abs(vp(u).z-z)*30./abs(z)); s+=textureLod(tA,u,0.).r*k; w+=k; } gl_FragColor=vec4(vec3(s/w),1.); }`);
  const out = mk({ tC: { value: main.texture }, tA: { value: a.texture } }, `uniform sampler2D tC,tA; varying vec2 v;
void main(){ vec3 c=texture2D(tC,v).rgb; float A=texture2D(tA,v).r; c*=mix(vec3(.2,.3,.33),vec3(1.),A);
 vec2 q=v-.5; c*=1.-dot(q,q)*.12; gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`);
  const go = (q, rt) => { renderer.setRenderTarget(rt); q.render(renderer); };
  const s = new THREE.Vector2();
  return {
    resize() { renderer.getDrawingBufferSize(s); main.setSize(s.x, s.y); const w = Math.ceil(s.x / 2), h = Math.ceil(s.y / 2); a.setSize(w, h); b.setSize(w, h); px.value.set(1 / w, 1 / h); },
    render(scene, cam, radius) {
      renderer.setRenderTarget(main); renderer.render(scene, cam);
      iP.value.copy(cam.projectionMatrixInverse); ao.material.uniforms.R.value = radius; ao.material.uniforms.sc.value = cam.projectionMatrix.elements[5] * 0.5;
      go(ao, a);
      const u = blur.material.uniforms; u.tA.value = a.texture; u.dir.value.set(1, 0); go(blur, b); u.tA.value = b.texture; u.dir.value.set(0, 1); go(blur, a);
      go(out, null);
    },
  };
}
