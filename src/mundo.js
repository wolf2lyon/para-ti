import * as THREE from 'three';

const col = (h) => new THREE.Color(h);
// Cada momento del recorrido tiene su luz: de la tarde de las fotos hasta la noche.
const MOMENTOS = [
  { s: 0, H: '#ffb860', M: '#ee7f63', T: '#5f5a8c', mar: '#2f3a55', sol: '#ffe2a0', alto: 0.115, estrellas: 0 },
  { s: 5, H: '#ff9d55', M: '#dd6067', T: '#4b3d78', mar: '#2b2a4c', sol: '#ffd080', alto: 0.075, estrellas: 0 },
  { s: 9.6, H: '#ff7f50', M: '#a94070', T: '#2f2158', mar: '#251d42', sol: '#ffae62', alto: 0.03, estrellas: 0.15 },
  { s: 11.6, H: '#b04a6c', M: '#54265f', T: '#1a1238', mar: '#1b1236', sol: '#ff8a5a', alto: -0.05, estrellas: 0.6 },
  { s: 14.6, H: '#5b3a80', M: '#261c50', T: '#0c0a22', mar: '#100c28', sol: '#ffcf66', alto: -0.12, estrellas: 1 },
].map((m) => ({ ...m, H: col(m.H), M: col(m.M), T: col(m.T), mar: col(m.mar), sol: col(m.sol) }));

export const luz = {
  uH: { value: col('#fff') }, uM: { value: col('#fff') }, uT: { value: col('#fff') }, uMar: { value: col('#fff') },
  uSol: { value: col('#fff') }, uSolDir: { value: new THREE.Vector3(0.16, 0.1, -1) }, uEstrellas: { value: 0 },
  uTiempo: { value: 0 }, uLuna: { value: 0 },
};

export function iluminar(s) {
  let i = 0;
  while (i < MOMENTOS.length - 2 && s > MOMENTOS[i + 1].s) i++;
  const a = MOMENTOS[i], b = MOMENTOS[i + 1], k = THREE.MathUtils.smoothstep(s, a.s, b.s);
  for (const [u, c] of [['uH', 'H'], ['uM', 'M'], ['uT', 'T'], ['uMar', 'mar'], ['uSol', 'sol']]) luz[u].value.lerpColors(a[c], b[c], k);
  luz.uSolDir.value.set(0.16, THREE.MathUtils.lerp(a.alto, b.alto, k), -1).normalize();
  luz.uEstrellas.value = THREE.MathUtils.lerp(a.estrellas, b.estrellas, k);
}

const CIELO = /* glsl */`
  uniform vec3 uH, uM, uT, uMar, uSol, uSolDir; uniform float uEstrellas, uTiempo, uLuna;
  float azar(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
  float ruido(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(azar(i),azar(i+vec2(1,0)),f.x), mix(azar(i+vec2(0,1)),azar(i+vec2(1,1)),f.x), f.y); }
  vec3 cielo(vec3 d){
    float y = max(d.y, 0.);
    vec3 c = mix(uH, uM, smoothstep(0., .2, y));
    c = mix(c, uT, smoothstep(.13, .72, y));
    float a = max(dot(d, uSolDir), 0.), dia = 1. - uEstrellas;
    c += uSol * (pow(a, 9.)*.2 + pow(a, 90.)*.32) * dia;
    return c;
  }`;

const VISTA_CIELO = /* glsl */`
  varying vec3 vDir; ${CIELO}
  void main(){
    vec3 d = normalize(vDir), c = cielo(d);
    if (d.y > 0.) {
      vec2 p = d.xz/(d.y+.16);
      float n = ruido(p*vec2(.9,3.2)+uTiempo*.006)*.55 + ruido(p*vec2(2.1,7.)-uTiempo*.004)*.3 + ruido(p*vec2(5.,15.))*.15;
      float nube = smoothstep(.52,.86,n)*smoothstep(.02,.16,d.y)*smoothstep(1.,.35,d.y);
      c = mix(c, mix(uH*1.05, uM, .35), nube*.6*(1.-uEstrellas*.75));
      c += uSol * smoothstep(.99915,.99955,dot(d,uSolDir)) * (1.-uEstrellas);
      vec2 g = vec2(atan(d.x,-d.z)*34., asin(d.y)*34.), id = floor(g);
      float r = azar(id), t = azar(id+7.1);
      vec2 q = fract(g)-.5-(vec2(t,azar(id+3.3))-.5)*.7;
      float brillo = step(.8,r)*smoothstep(.055+.05*t,0.,length(q))*(.65+.35*sin(uTiempo*(.6+t*1.7)+t*40.));
      c += vec3(1.,.93,.82)*brillo*uEstrellas*smoothstep(.03,.2,d.y);
    }
    gl_FragColor = vec4(c + (azar(gl_FragCoord.xy*.013)-.5)*.006, 1.);
    #include <colorspace_fragment>
  }`;

const VISTA_MAR = /* glsl */`
  varying vec3 vP; uniform sampler2D uReflejo; uniform vec2 uPantalla; uniform vec3 uLunaPos; ${CIELO}
  vec2 grad(vec2 p){ float e=.35, a=ruido(p); return vec2(ruido(p+vec2(e,0))-a, ruido(p+vec2(0,e))-a)/e; }
  void main(){
    vec3 v = normalize(vP - cameraPosition); float dist = length(vP - cameraPosition);
    float cerca = 1./(1.+dist*.03);
    vec2 p = vP.xz; float t = uTiempo;
    vec2 g = grad(p*vec2(.35,.55)+vec2(t*.12,t*.22))*.55 + grad(p*vec2(1.1,1.9)+vec2(-t*.3,t*.42))*.42 + grad(p*vec2(3.1,4.6)+vec2(t*.6,t*.3))*.22*cerca;
    g *= .34*mix(.35,1.,cerca);
    vec3 n = normalize(vec3(-g.x,1.,-g.y));
    vec3 r = reflect(v,n); r.y = abs(r.y);
    float fres = .06 + .94*pow(1.-max(dot(-v,n),0.),4.);
    vec3 c = mix(uMar*.62, cielo(r), clamp(fres*1.08,0.,1.));
    vec2 uv = gl_FragCoord.xy/uPantalla + vec2(g.x*.16, g.y*.3)*mix(.4,1.,cerca);
    vec4 ref = texture2D(uReflejo, clamp(uv,.001,.999));
    c = mix(c, ref.rgb*.82, ref.a*clamp(.32+fres*.75,0.,.85));
    c += uSol*pow(max(dot(r,uSolDir),0.),260.)*1.5*(1.-uEstrellas);
    vec3 l = normalize(uLunaPos - vP);
    c += vec3(1.,.72,.26)*(pow(max(dot(r,l),0.),70.)*.5 + pow(max(dot(r,l),0.),500.)*1.1)*uLuna;
    c = mix(c, uH, smoothstep(50.,230.,dist)*.8);
    gl_FragColor = vec4(c,1.);
    #include <colorspace_fragment>
  }`;

export function crearMundo(escena) {
  const cielo = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 20), new THREE.ShaderMaterial({
    uniforms: luz, side: THREE.BackSide, depthWrite: false, fragmentShader: VISTA_CIELO,
    vertexShader: 'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  }));
  cielo.renderOrder = -10;

  const reflejo = new THREE.WebGLRenderTarget(512, 512, { samples: 0 });
  const uMar = { ...luz, uReflejo: { value: reflejo.texture }, uPantalla: { value: new THREE.Vector2(1, 1) }, uLunaPos: { value: new THREE.Vector3() } };
  const mar = new THREE.Mesh(new THREE.PlaneGeometry(800, 800).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    uniforms: uMar, fragmentShader: VISTA_MAR,
    vertexShader: 'varying vec3 vP; void main(){ vec4 w = modelMatrix*vec4(position,1.); vP = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }',
  }));
  mar.renderOrder = -5;

  // Las islas del horizonte siguen el perfil de las que aparecen en sus fotos.
  const perfil = (pts) => { const f = new THREE.Shape(); f.moveTo(pts[0][0], -1); f.lineTo(...pts[0]); f.splineThru(pts.slice(1).map(([x, y]) => new THREE.Vector2(x, y))); f.lineTo(pts.at(-1)[0], -1); return new THREE.ShapeGeometry(f, 10); };
  const colorIsla = { value: new THREE.Color() };
  const matIsla = new THREE.ShaderMaterial({
    uniforms: { uC: colorIsla, ...luz }, fog: false,
    vertexShader: 'varying float y; void main(){ y = position.y; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform vec3 uC,uH; varying float y; void main(){ gl_FragColor = vec4(mix(mix(uC,uH,.35),uC,smoothstep(0.,9.,y)),1.);\n#include <colorspace_fragment>\n}',
  });
  const islas = new THREE.Group();
  const a = new THREE.Mesh(perfil([[-34, 0], [-31, 4], [-27, 6.5], [-22, 6.8], [-18, 5.4], [-12, 8.6], [-5, 11], [2, 11.4], [8, 10.4], [14, 12], [20, 13.6], [23, 12.2], [25, 7], [26, 0]]), matIsla);
  a.position.set(-62, 0, -230);
  const b = new THREE.Mesh(perfil([[-70, 0], [-67, 7], [-58, 12], [-46, 14], [-36, 19], [-20, 22], [-4, 27], [14, 29], [34, 34], [60, 31], [90, 36], [130, 30], [170, 0]]), matIsla);
  b.position.set(118, 0, -250);
  const c = new THREE.Mesh(perfil([[-6, 0], [-3, 2], [1, 2.6], [5, 1.4], [7, 0]]), matIsla);
  c.position.set(-14, 0, -235);
  islas.add(a, b, c);
  escena.add(cielo, islas, mar);

  return {
    cielo, mar, islas, reflejo, uMar,
    seguir(cam) {
      cielo.position.copy(cam.position);
      mar.position.set(cam.position.x, 0, cam.position.z);
      islas.position.set(cam.position.x, 0, cam.position.z);
      colorIsla.value.lerpColors(luz.uM.value, luz.uT.value, 0.62);
    },
  };
}
