import * as THREE from 'three';
import { luz } from './mundo.js';

export const comun = { uEspejo: { value: 1 } };

// Papel que se pliega en tres, se curva con el viento y tiene dos caras impresas.
const VERTICE = /* glsl */`
  uniform vec2 uMedida; uniform float uPliegueA, uPliegueB, uCurva, uViento, uTiempo;
  varying vec2 vUv; varying vec3 vN, vW;
  vec3 deformar(vec3 p){
    float c = uMedida.y/6.;
    if (p.y > c) { float a = uPliegueA, d = p.y-c; p.y = c + d*cos(a); p.z += d*sin(a); }
    else if (p.y < -c) { float a = uPliegueB, d = -c-p.y; p.y = -c - d*cos(a); p.z += d*sin(a); }
    float k = uCurva;
    if (abs(k) > .001) { float a = p.x*k; p.x = sin(a)/k; p.z += (1.-cos(a))/k; }
    p.z += sin(p.x*1.6 + p.y*1.1 + uTiempo*1.7)*uViento;
    return p;
  }
  void main(){
    vUv = uv; vec3 p = deformar(position); float e = .01;
    vec3 n = cross(deformar(position+vec3(e,0,0))-p, deformar(position+vec3(0,e,0))-p);
    vN = normalize(mat3(modelMatrix)*n);
    vec4 w = modelMatrix*vec4(p,1.); vW = w.xyz;
    gl_Position = projectionMatrix*viewMatrix*w;
  }`;
const FRAGMENTO = /* glsl */`
  uniform sampler2D uFrente, uDorso, uDorsoB, uTinta; uniform float uMezcla, uEscrito, uLineas, uEspejo, uRadio, uAlfa, uPlano;
  uniform vec2 uCaja, uMedida; uniform vec3 uH, uM, uSolDir;
  varying vec2 vUv; varying vec3 vN, vW;
  void main(){
    if (vW.y*uEspejo < 0.) discard;
    bool frente = gl_FrontFacing; vec2 uv = frente ? vUv : vec2(1.-vUv.x, vUv.y);
    vec4 c = frente ? texture2D(uFrente, uv) : mix(texture2D(uDorso, uv), texture2D(uDorsoB, uv), uMezcla);
    if (frente && uLineas > 0.) {
      float y = (uCaja.x - uv.y)/uCaja.y*uLineas, linea = floor(y);
      float listo = smoothstep(0., .04, uEscrito*(uLineas+1.) - linea - uv.x);
      vec4 t = texture2D(uTinta, uv); c.rgb = mix(c.rgb, t.rgb/max(t.a,.001), t.a*listo);
    }
    vec2 q = abs(vUv-.5)*uMedida - uMedida*.5 + uRadio;
    float borde = length(max(q,0.)) + min(max(q.x,q.y),0.) - uRadio, f = fwidth(borde);
    float alfa = c.a * (1.-smoothstep(-f, f*.3, borde)) * uAlfa;
    if (alfa < .02) discard;
    vec3 n = normalize(vN); vec3 v = normalize(cameraPosition - vW); if (dot(n,v) < 0.) n = -n;
    vec3 l = normalize(vec3(-.35,.75,.9));
    float dif = .74 + .3*max(dot(n,l),0.);
    vec3 tinte = mix(vec3(1.), uH/max(max(uH.r,uH.g),uH.b), .16);
    float contra = pow(1.-abs(dot(n,v)),3.);
    vec3 lit = c.rgb*dif*tinte + uH*contra*.22;
    float d = distance(cameraPosition, vW);
    lit = mix(lit, mix(uH,uM,.3), smoothstep(15.,44.,d)*.85);
    gl_FragColor = vec4(mix(lit, c.rgb, uPlano), alfa);
    #include <colorspace_fragment>
  }`;

const vacia = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1); vacia.needsUpdate = true;

export function crearPapel(w, h, { frente, dorso = frente, dorsoB = dorso, tinta = vacia, lineas = 0, caja = [1, 1], radio = 0.05, seg = [20, 24] }) {
  const u = {
    ...luz, ...comun, uMedida: { value: new THREE.Vector2(w, h) }, uPliegueA: { value: 0 }, uPliegueB: { value: 0 }, uCurva: { value: 0 }, uViento: { value: 0 },
    uFrente: { value: frente }, uDorso: { value: dorso }, uDorsoB: { value: dorsoB }, uTinta: { value: tinta }, uMezcla: { value: 0 }, uEscrito: { value: 0 },
    uLineas: { value: lineas }, uCaja: { value: new THREE.Vector2(...caja) }, uRadio: { value: radio }, uAlfa: { value: 1 }, uPlano: { value: 0 },
  };
  const malla = new THREE.Mesh(new THREE.PlaneGeometry(w, h, ...seg), new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERTICE, fragmentShader: FRAGMENTO, side: THREE.DoubleSide, transparent: true }));
  malla.frustumCulled = false;
  malla.userData = { w, h };
  return Object.assign(malla, { u });
}

let anis = 4;
export const usarAnisotropia = (n) => { anis = Math.min(8, n); };
export function textura(cv) {
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = anis;
  return t;
}
export function hoja(w, h, pintar) {
  const cv = document.createElement('canvas'); cv.width = Math.round(w); cv.height = Math.round(h);
  const g = cv.getContext('2d'); pintar(g, cv.width, cv.height);
  return cv;
}
export function fibra(g, w, h, base, fuerza = 0.035) {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  const n = Math.round(w * h / 420);
  for (let i = 0; i < n; i++) {
    g.fillStyle = Math.random() > 0.5 ? `rgba(255,255,255,${fuerza})` : `rgba(60,10,30,${fuerza})`;
    g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * w * 0.012, 1);
  }
}
export function partir(g, texto, ancho) {
  const r = []; let l = '';
  for (const p of texto.split(' ')) { const t = l ? `${l} ${p}` : p; if (l && g.measureText(t).width > ancho) { r.push(l); l = p; } else l = t; }
  r.push(l); return r;
}
// Mismo numero de renglones, pero parejos: sin una palabra suelta al final.
export function parejo(g, texto, ancho) {
  const n = partir(g, texto, ancho).length; let r = partir(g, texto, ancho);
  for (let a = ancho; a > ancho * 0.4; a -= ancho * 0.02) { const t = partir(g, texto, a); if (t.length > n) break; r = t; }
  return r;
}
export function cubrir(g, f, x, y, w, h) {
  const e = Math.max(w / f.w, h / f.h), sw = w / e, sh = h / e, [fx, fy] = f.foco;
  g.drawImage(f.img, THREE.MathUtils.clamp(fx * f.w - sw / 2, 0, f.w - sw), THREE.MathUtils.clamp(fy * f.h - sh / 2, 0, f.h - sh), sw, sh, x, y, w, h);
}
