import * as THREE from 'three';
import { hoja, textura, cubrir, comun } from './papel.js';
import { luz } from './mundo.js';

// Contornos de corazon concentricos, con las fotos a la misma distancia una de otra.
function contorno(e, n) {
  const p = [], largo = [0], M = 720;
  for (let i = 0; i <= M; i++) { const t = (i / M) * Math.PI * 2; p.push([e * Math.sin(t) ** 3, e * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t) + 2.5) / 16]); if (i) largo.push(largo[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); }
  const r = []; let j = 0;
  for (let k = 0; k < n; k++) { const d = ((k + 0.5) / n) * largo[M]; while (largo[j] < d) j++; r.push(p[j]); }
  return r;
}

export function crearCorazon(fotos) {
  const cw = 200, ch = 200, cols = 5, filas = 4;
  const atlas = textura(hoja(cw * cols, ch * filas, (g) => fotos.concat(fotos[0]).slice(0, 20).forEach((f, i) => { const x = (i % cols) * cw, y = Math.floor(i / cols) * ch; g.fillStyle = '#fff3dc'; g.fillRect(x, y, cw, ch); cubrir(g, f, x + 9, y + 9, cw - 18, ch - 18); })));
  const paso = 0.148, B = [[1.03, 44], [0.88, 37], [0.73, 30]].flatMap(([e, n]) => contorno(e, n));
  const N = B.length, g = new THREE.InstancedBufferGeometry();
  const base = new THREE.PlaneGeometry(1, 1); g.index = base.index; g.setAttribute('position', base.attributes.position); g.setAttribute('uv', base.attributes.uv);
  const aB = new Float32Array(N * 2), aR = new Float32Array(N * 4), aC = new Float32Array(N * 2);
  B.forEach(([x, y], i) => { aB.set([x, y], i * 2); aR.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4); const k = (i * 7 + Math.floor(i / 19) * 3) % 19; aC.set([k % cols, filas - 1 - Math.floor(k / cols)], i * 2); });
  g.setAttribute('aB', new THREE.InstancedBufferAttribute(aB, 2)); g.setAttribute('aR', new THREE.InstancedBufferAttribute(aR, 4)); g.setAttribute('aC', new THREE.InstancedBufferAttribute(aC, 2));
  g.instanceCount = N;
  const u = { ...luz, ...comun, uAtlas: { value: atlas }, uForma: { value: 0 }, uEstallido: { value: 0 }, uPulso: { value: 1 }, uLado: { value: paso * 0.95 }, uCentroY: { value: 0 } };
  const malla = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, side: THREE.DoubleSide,
    vertexShader: /* glsl */`
      attribute vec2 aB, aC; attribute vec4 aR; uniform float uForma,uEstallido,uPulso,uLado,uTiempo; varying vec2 vUv; varying float vY, vL;
      mat3 giro(vec3 r){ vec3 s=sin(r), c=cos(r); return mat3(c.y*c.z,c.y*s.z,-s.y, s.x*s.y*c.z-c.x*s.z,s.x*s.y*s.z+c.x*c.z,s.x*c.y, c.x*s.y*c.z+s.x*s.z,c.x*s.y*s.z-s.x*c.z,c.x*c.y); }
      void main(){
        float t = clamp((uForma - aR.x*.45)/.55, 0., 1.); t = 1.-pow(1.-t,3.);
        vec3 fin = vec3(aB*uPulso, sin(uTiempo*.8+aR.y*6.3)*.02);
        vec3 ini = vec3((aR.y-.5)*5., -2.6-aR.z*1.4, (aR.w-.5)*3.+.6);
        float arco = sin(t*3.1416); vec3 p = mix(ini, fin, t);
        p.xz += vec2(cos(aR.w*6.3+t*5.), sin(aR.w*6.3+t*5.))*arco*.8;
        p += normalize(vec3(aB, aR.z-.35))*uEstallido*(.5+aR.x*1.1);
        float suelto = (1.-t) + uEstallido;
        vec3 q = giro(vec3(aR.y*9.,aR.z*9.,aR.w*5.)*suelto + vec3(sin(uTiempo+aR.x*6.)*.09, cos(uTiempo*.9+aR.y*6.)*.12, 0.)) * vec3(position.xy*uLado, 0.);
        vUv = (uv + aC)/vec2(5.,4.); vL = .82 + .2*sin(uTiempo*.7+aR.z*6.3)*.5 + .12*aR.x;
        vec4 w = modelMatrix*vec4(p+q,1.); vY = w.y; gl_Position = projectionMatrix*viewMatrix*w;
      }`,
    fragmentShader: 'uniform sampler2D uAtlas; uniform float uEspejo; varying vec2 vUv; varying float vY,vL; void main(){ if (vY*uEspejo<0.) discard; gl_FragColor = vec4(texture2D(uAtlas,vUv).rgb*vL,1.);\n#include <colorspace_fragment>\n}' }));
  malla.frustumCulled = false; malla.visible = false;
  return Object.assign(malla, { u });
}

export function crearPetalos() {
  const N = 130, g = new THREE.InstancedBufferGeometry(), b = new THREE.PlaneGeometry(0.15, 0.17, 8, 10), p = b.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); const k = (y + 0.085) / 0.17; p.setX(i, x * (0.25 + 1.0 * Math.pow(Math.sin(Math.min(k * 0.86 + 0.06, 1) * Math.PI), 0.7))); p.setZ(i, x * x * 6 + y * y * 2.5); }
  g.index = b.index; g.setAttribute('position', p);
  const r = new Float32Array(N * 4).map(() => Math.random()); g.setAttribute('aR', new THREE.InstancedBufferAttribute(r, 4)); g.instanceCount = N;
  const u = { ...luz, uCantidad: { value: 0 }, uFondo: { value: 0 } };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, side: THREE.DoubleSide,
    vertexShader: /* glsl */`attribute vec4 aR; uniform float uTiempo,uCantidad,uFondo; varying float vL;
      void main(){ float t = uTiempo*(.05+aR.w*.05)+aR.y; vec3 c = vec3((aR.x-.5)*11.+sin(uTiempo*.5+aR.z*9.)*.6, 6.5-fract(t)*8., -4.2-uFondo-aR.z*7.);
        vec3 r = vec3(uTiempo*(.6+aR.x)+aR.y*9., uTiempo*.5+aR.z*9., aR.w*6.); vec3 s=sin(r),k=cos(r); vec3 q=position*step(aR.y,uCantidad);
        q.yz = mat2(k.x,s.x,-s.x,k.x)*q.yz; q.xy = mat2(k.z,s.z,-s.z,k.z)*q.xy; vL = .72+.28*k.x; gl_Position = projectionMatrix*viewMatrix*modelMatrix*vec4(c+q,1.); }`,
    fragmentShader: 'varying float vL; void main(){ gl_FragColor = vec4(mix(vec3(1.,.38,.03),vec3(1.,.58,.06),vL)*(.45+.55*vL),1.);\n#include <colorspace_fragment>\n}' }));
  m.frustumCulled = false; m.renderOrder = 8;
  return Object.assign(m, { u });
}
