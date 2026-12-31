import './style.css';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import gsap from 'gsap';
import { cargar } from './datos.js';
import { crearMundo, iluminar, luz } from './mundo.js';
import { crearPapel, hoja, textura, fibra, partir, cubrir, comun, usarAnisotropia } from './papel.js';
import { crearSobre } from './sobre.js';
import { crearColgante, siluetaDije } from './dije.js';
import { crearCorazon, crearPetalos } from './corazon.js';
import { sonar, alternar } from './sonido.js';

const $ = (id) => document.getElementById(id);
const { lerp, clamp, smoothstep } = THREE.MathUtils;
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
history.scrollRestoration = 'manual';

iniciar().catch((e) => {
  if (e.message !== 'SIN_CLAVE') console.error(e);
  $('carga').classList.add('fallo');
  $('carga-texto').textContent = e.message === 'SIN_CLAVE' ? 'Esta carta tiene dueña. Ábrela con el enlace completo que te enviaron.'
    : e.message === 'RED' || e instanceof TypeError ? 'No llegaron todas las fotos. Revisa tu conexión y vuelve a cargar la página.'
      : 'Este navegador no pudo mostrar la carta. Prueba abriendo el enlace en Chrome o Safari.';
});

async function iniciar() {
  const [m] = await Promise.all([
    cargar((p) => { $('carga-hilo').style.transform = `scaleX(${p})`; }),
    document.fonts.load('40px Mynerve', 'áñ'), document.fonts.load('700 40px "Sansita Swashed Variable"', 'áñ'),
  ]);

  const poner = (id, t) => { $(id).textContent = t; };
  poner('t-titulo', m.titulo); poner('abrir', m.abrir); poner('t-camino', m.camino); poner('t-cartas', m.cartas_titulo); poner('t-ayuda', m.cartas_ayuda); poner('t-final', m.final); poner('latir', m.final_ayuda);

  const chico = Math.min(innerWidth, innerHeight) < 600;
  const render = new THREE.WebGLRenderer({ canvas: $('lienzo'), antialias: true, powerPreference: 'high-performance' });
  let dpr = Math.min(devicePixelRatio, chico ? 2 : 1.75);
  usarAnisotropia(render.capabilities.getMaxAnisotropy());
  const escena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, 1, 0.1, 900);
  const pm = new THREE.PMREMGenerator(render); escena.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  const mundo = crearMundo(escena);
  const cosas = new THREE.Group(); escena.add(cosas); // todo lo que se refleja en el mar

  const TAN = Math.tan(THREE.MathUtils.degToRad(25));
  let asp = innerWidth / innerHeight;
  const vertical = asp < 0.8;
  const distPara = (w, h, fw, fh) => Math.max(w / (2 * TAN * asp * fw), h / (2 * TAN * fh));

  /* ---------- objetos ---------- */
  const sobre = crearSobre(m, vertical); cosas.add(sobre.grupo, sobre.carta);

  const anchoTex = chico ? 640 : 880;
  const dorsoFoto = textura(hoja(256, 320, (g, w, h) => fibra(g, w, h, '#ffe3ab')));
  const fotos = m.fotos.map((f, i) => {
    const r = f.h / f.w, horizontal = r < 0.95;
    const w = horizontal ? 3.05 : r > 1.1 ? 2.35 : 2.6, marco = w * 0.045, pie = w * 0.16;
    const ih = (w - marco * 2) * Math.min(r, 1.45), h = ih + marco + pie, k = anchoTex / w;
    const cv = hoja(w * k, h * k, (g, a, b) => {
      fibra(g, a, b, '#fff4df', 0.03); cubrir(g, f, marco * k, marco * k, (w - marco * 2) * k, ih * k);
      let t = pie * k * 0.46; g.fillStyle = '#5a1029'; g.textAlign = 'center'; g.textBaseline = 'middle';
      do { g.font = `${t}px Mynerve`; t -= 1; } while (g.measureText(f.texto).width > a * 0.92);
      g.fillText(f.texto, a / 2, b - pie * k * 0.47);
    });
    const p = crearPapel(w, h, { frente: textura(cv), dorso: dorsoFoto, radio: 0.045, seg: [16, 12] });
    const lado = i % 2 ? 1 : -1;
    Object.assign(p.userData, { tipo: 'foto', i, lado, inclinado: Math.sin(i * 7.3) * 0.06, foco: 0 });
    cosas.add(p); return p;
  });

  const COLORES = [['#7a1a37', '#ffc53d'], ['#ffc53d', '#6d1730'], ['#33506b', '#ffe0a3'], ['#ef7f5f', '#4a0d20'], ['#4a2a68', '#ffc53d'], ['#ffc53d', '#6d1730'], ['#7a1a37', '#ffc53d'], ['#33506b', '#ffe0a3']];
  const CW = 2, CH = 2.95, ck = (chico ? 560 : 720) / CW, NC = m.cartas.length;
  const dijeEn = (g, x, y, e, color) => { g.save(); g.translate(x, y); g.scale(e, -e); g.fillStyle = color; const s = siluetaDije(); g.beginPath(); for (const c of [s, ...s.holes]) c.getPoints(24).forEach((q, j) => g[j ? 'lineTo' : 'moveTo'](q.x, q.y)); g.fill('evenodd'); g.restore(); };
  const marcoCarta = (g, a, b, c) => { g.strokeStyle = c; g.lineWidth = a * 0.012; g.beginPath(); g.roundRect(a * 0.055, a * 0.055, a * 0.89, b - a * 0.11, a * 0.05); g.stroke(); };
  const cartas = m.cartas.map((c, i) => {
    const [fondo, tinta] = COLORES[i % COLORES.length];
    const frente = textura(hoja(CW * ck, CH * ck, (g, a, b) => {
      fibra(g, a, b, fondo); marcoCarta(g, a, b, tinta); g.fillStyle = tinta; g.textAlign = 'center'; g.textBaseline = 'middle';
      dijeEn(g, a / 2, b * 0.29, a * 0.19, tinta);
      g.font = `600 ${a * 0.092}px "Sansita Swashed Variable"`; g.fillText('Ábrela cuando', a / 2, b * 0.59);
      g.font = `800 ${a * 0.158}px "Sansita Swashed Variable"`; partir(g, c.cuando, a * 0.8).forEach((l, j) => g.fillText(l, a / 2, b * 0.7 + j * a * 0.165));
    }));
    const patron = textura(hoja(CW * ck / 2, CH * ck / 2, (g, a, b) => { fibra(g, a, b, fondo); for (let y = 0; y < 7; y++) for (let x = 0; x < 4; x++) dijeEn(g, a * (0.17 + x * 0.22), b * (0.12 + y * 0.127), a * 0.035, tinta); marcoCarta(g, a, b, tinta); }));
    const mensaje = textura(hoja(CW * ck, CH * ck, (g, a, b) => {
      fibra(g, a, b, '#fff0cf', 0.04); const f = m.fotos.find((x) => x.n === c.foto), mg = a * 0.055, fh = b * 0.42;
      g.save(); g.beginPath(); g.roundRect(mg, mg, a - mg * 2, fh, a * 0.04); g.clip(); cubrir(g, f, mg, mg, a - mg * 2, fh); g.restore();
      g.fillStyle = '#5a1029'; g.textAlign = 'center'; g.textBaseline = 'middle';
      let t = a * 0.1, l; const libre = b - fh - mg * 3.2;
      do { t -= 1; g.font = `${t}px Mynerve`; l = partir(g, c.mensaje, a * 0.84); } while (l.length * t * 1.3 > libre);
      const y0 = fh + mg * 1.6 + (libre - l.length * t * 1.3) / 2; l.forEach((x, j) => g.fillText(x, a / 2, y0 + t * 1.3 * (j + 0.5)));
    }));
    const p = crearPapel(CW, CH, { frente, dorso: patron, dorsoB: mensaje, radio: 0.12, seg: [16, 12] });
    Object.assign(p.userData, { tipo: 'carta', i, foco: 0 }); cosas.add(p); return p;
  });

  const oro = new THREE.MeshStandardMaterial({ color: '#ffb52e', metalness: 1, roughness: 0.2, envMapIntensity: 1.9, emissive: '#7a3a00', emissiveIntensity: 0.45 });
  const colgante = crearColgante(oro), halo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uA: { value: 0 } }, vertexShader: 'varying vec2 v; void main(){ v=uv-.5; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 v; uniform float uA; void main(){ float r=length(v)*2.; float k=pow(max(1.-r,0.),2.6); gl_FragColor=vec4(vec3(1.,.55,.18)*k*uA,1.); }' }));
  halo.scale.setScalar(9); halo.position.z = -0.4; colgante.add(halo);
  const lampara = new THREE.DirectionalLight('#ffe2b8', 2.2); lampara.position.set(-7, 7, 5); escena.add(lampara);
  const corazon = crearCorazon(m.fotos); cosas.add(colgante, corazon);
  const petalos = crearPetalos(); escena.add(petalos);

  const velo = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { uA: { value: 0 } }, vertexShader: 'void main(){ gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'uniform float uA; void main(){ gl_FragColor=vec4(.035,.01,.05,uA); }' }));
  velo.frustumCulled = false; velo.renderOrder = 50; velo.visible = false; escena.add(velo);

  /* ---------- recorrido ---------- */
  const NF = fotos.length, S_FOTOS = 2.3, POR_FOTO = 0.46, S_ULT = S_FOTOS + (NF - 1) * POR_FOTO;
  const S_CARTAS = S_ULT + 1.1, S_CARTAS_FIN = S_CARTAS + 1.7, S_FINAL = S_CARTAS_FIN + 1.5, S_FIN = S_FINAL + 0.7;
  const SEP = 6, Z_F0 = -13; let dFoto, zInicio, zCartas, zFinal, dAro, R;
  const zFoto = (i) => Z_F0 - i * SEP;
  const luzS = (s) => s < S_ULT ? (s / S_ULT) * 9.6 : s < S_CARTAS ? lerp(9.6, 11.6, (s - S_ULT) / (S_CARTAS - S_ULT)) : s < S_CARTAS_FIN ? 11.6 : lerp(11.6, 14.6, clamp((s - S_CARTAS_FIN) / 1.5, 0, 1));
  const pausa = (f) => f - Math.sin(f * Math.PI * 2) / (Math.PI * 2) * 0.72;

  let H0 = innerHeight, W0 = 0;
  function medir() {
    const w = innerWidth, h = innerHeight;
    if (w !== W0 || Math.abs(h - H0) > 140) { W0 = w; H0 = h; $('recorrido').style.height = `${H0 * S_FIN + h}px`; }
    asp = w / h; cam.aspect = asp; cam.updateProjectionMatrix();
    render.setPixelRatio(dpr); render.setSize(w, h, false); render.getDrawingBufferSize(mundo.uMar.uPantalla.value);
    const q = chico ? 0.5 : 0.6; mundo.reflejo.setSize(Math.round(w * q), Math.round(h * q));
    zInicio = distPara(sobre.W, sobre.H, 0.84, 0.44); dFoto = Math.max(5, distPara(2.7, 3.6, 0.92, 0.7));
    R = asp < 0.8 ? 2.75 : 3.1; dAro = R + distPara(asp < 0.8 ? 2.5 : 5.5, CH, 0.95, 0.52); zCartas = zFoto(NF - 1) - 14; zFinal = zCartas - 22;
  }
  medir(); addEventListener('resize', medir);

  const estado = { s: 0, meta: 0, abierto: false, foco: null, giro: 0, giroVel: 0, intro: 0 };
  const zCam = (s) => {
    if (s < 1) return zInicio;
    if (s < S_FOTOS) return lerp(zInicio, zFoto(0) + dFoto, smoothstep(s, 1, S_FOTOS));
    if (s < S_ULT) { const u = (s - S_FOTOS) / POR_FOTO, i = Math.floor(u); return zFoto(i + pausa(u - i)) + dFoto; }
    if (s < S_CARTAS) return lerp(zFoto(NF - 1) + dFoto, zCartas + dAro, smoothstep(s, S_ULT, S_CARTAS));
    if (s < S_CARTAS_FIN) return zCartas + dAro;
    return lerp(zCartas + dAro, zFinal, smoothstep(s, S_CARTAS_FIN, S_FINAL));
  };
  const xFoto = (p) => p.userData.lado * (p.userData.w / 2 + (asp < 0.8 ? 0.42 : clamp(asp, 0.8, 1.7) * 0.75));

  const mira = new THREE.Vector3(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), e1 = new THREE.Euler();
  const media = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI);
  const puntero = { x: 0, y: 0, sx: 0, sy: 0 };

  function mezclarFoco(p, voltear) {
    const f = p.userData.foco; p.u.uPlano.value = f * 0.75;
    const al = f > 0.01; p.renderOrder = al ? 60 : 3; p.material.depthTest = !al;
    if (!al) return;
    const d = distPara(p.userData.w, p.userData.h, 0.88, 0.8);
    v2.set(0, -0.01 * d, -d).applyQuaternion(cam.quaternion).add(cam.position);
    q2.copy(cam.quaternion); if (voltear) q2.multiply(media);
    p.position.lerp(v2, f); p.quaternion.slerp(q2, f);
    p.u.uCurva.value += Math.sin(f * Math.PI) * 0.35;
  }

  const cartaBase = { avance: 0, lee: 0 };
  function escenaEn(s, t, dt) {
    iluminar(luzS(s)); luz.uTiempo.value = t;
    /* camara */
    const z = zCam(s); let lx = 0, cx = 0;
    if (s > 1 && s < S_CARTAS) {
      const u = clamp((s - S_FOTOS) / POR_FOTO, 0, NF - 1), i = Math.min(Math.floor(u), NF - 2), k = smoothstep(u - i, 0.25, 0.8);
      const x = lerp(xFoto(fotos[i]), xFoto(fotos[i + 1]), k), dentro = smoothstep(s, 1.4, S_FOTOS) * (1 - smoothstep(s, S_ULT + 0.15, S_CARTAS - 0.2));
      lx = x * dentro * (asp < 0.8 ? 1 : 0.62); cx = -x * dentro * 0.12;
    }
    const fin = smoothstep(s, S_CARTAS_FIN + 0.3, S_FINAL);
    puntero.sx = lerp(puntero.sx, puntero.x, 1 - Math.exp(-dt * 3)); puntero.sy = lerp(puntero.sy, puntero.y, 1 - Math.exp(-dt * 3));
    cam.position.set(cx + puntero.sx * 0.18, 3 + (quieto ? 0 : Math.sin(t * 0.55) * 0.035) - puntero.sy * 0.08, z);
    const enAro = smoothstep(s, S_CARTAS - 0.4, S_CARTAS) * (1 - fin);
    mira.set(lx, 3 + enAro * 0.12 + fin * (asp < 0.8 ? 1.15 : 1.05), z - 7); cam.lookAt(mira); cam.updateMatrixWorld();
    mundo.seguir(cam);

    /* sobre y carta */
    const g = sobre.grupo; g.visible = s < 2 && g.position.y > -3;
    g.rotation.set(quieto ? 0 : Math.sin(t * 0.7) * 0.03 + puntero.sy * 0.05, (quieto ? 0 : Math.sin(t * 0.5) * 0.06) + puntero.sx * 0.12, quieto ? 0 : Math.sin(t * 0.43) * 0.012);
    g.position.y = 3 + (quieto ? 0 : Math.sin(t * 0.9) * 0.05) - cartaBase.hundir * 7;
    const c = sobre.carta; c.visible = s < 2.2;
    if (c.visible) {
      const lee = cartaBase.lee, dl = distPara(sobre.cw, sobre.ch, 0.9, 0.86), va = smoothstep(s, 0.75, 1.75);
      v1.set(0, -0.1 + cartaBase.avance * 2.2, 0.03).applyEuler(g.rotation); v1.y += 3 + (g.position.y - 3 + cartaBase.hundir * 7) * (1 - lee);
      v2.set(0, 3, zInicio - dl); c.position.lerpVectors(v1, v2, lee);
      c.position.x += va * va * -7; c.position.y += va * 3.4 + (quieto ? 0 : Math.sin(t * 0.8) * 0.02 * lee); c.position.z += Math.sin(va * Math.PI) * 0.8 - va * 5;
      q1.setFromEuler(g.rotation); q2.setFromEuler(e1.set(puntero.sy * 0.05 + va * 0.7, puntero.sx * 0.08 - va * 1.5, va * 0.9)); c.quaternion.slerpQuaternions(q1, q2, lee);
      c.u.uCurva.value = va * 0.75 + 0.03 * lee; c.u.uViento.value = va * 0.12 + 0.006 * lee; c.renderOrder = lee > 0.02 ? 7 : 2;
    }

    /* fotos: salen del mar al acercarse */
    for (const p of fotos) {
      const { i, lado, h } = p.userData, zf = zFoto(i), d = z - zf; p.visible = (d > -3 && d < 27 && s > 1.05) || p.userData.foco > 0.01; if (!p.visible) continue;
      const sube = 1 - Math.pow(1 - clamp((25 - d) / 11, 0, 1), 3);
      p.position.set(xFoto(p), lerp(-h / 2 - 0.3, Math.max(3.02, h / 2 + 0.7), sube) + (quieto ? 0 : Math.sin(t * 0.8 + i * 1.9) * 0.05), zf);
      p.rotation.set((1 - sube) * -0.9 + (quieto ? 0 : Math.sin(t * 0.6 + i) * 0.025), -lado * 0.2 + (1 - sube) * lado * 1.6, p.userData.inclinado);
      p.u.uCurva.value = (1 - sube) * 0.5 + 0.05 + clamp(estado.vel * 0.12, -0.22, 0.22) * lado; p.u.uViento.value = quieto ? 0 : 0.012 + Math.min(Math.abs(estado.vel) * 0.02, 0.05);
      mezclarFoco(p, false);
    }

    /* aro de cartas */
    const aroAct = s > S_ULT + 0.2 && s < S_CARTAS_FIN + 1;
    if (!estado.arrastra) { estado.giro += estado.giroVel * dt; estado.giroVel *= Math.exp(-dt * 2.6); if (!quieto && !estado.foco && Math.abs(estado.giroVel) < 0.05) estado.giro += dt * 0.05; }
    const giro = estado.giro + (s - S_CARTAS) * 0.9;
    for (const p of cartas) {
      const { i } = p.userData; p.visible = aroAct || p.userData.foco > 0.01; if (!p.visible) continue;
      const a = giro + (i / NC) * Math.PI * 2, sube = smoothstep(s, S_ULT + 0.35 + i * 0.05, S_CARTAS - 0.35 + i * 0.05) * (1 - smoothstep(s, S_CARTAS_FIN + 0.05 + i * 0.03, S_CARTAS_FIN + 0.6 + i * 0.03));
      const ab = a + (1 - sube) * 2.2;
      p.position.set(Math.sin(ab) * R, lerp(-2, 2.95, sube) + (quieto ? 0 : Math.sin(t * 0.9 + i * 0.8) * 0.06), zCartas + Math.cos(ab) * R);
      p.rotation.set((1 - sube) * 0.8, ab, 0); p.u.uCurva.value = -0.12; p.u.uViento.value = 0;
      p.u.uMezcla.value = p.userData.foco > 0.02 ? 1 : 0;
      mezclarFoco(p, true);
    }

    /* final */
    const noche = smoothstep(s, S_CARTAS_FIN + 0.3, S_FINAL - 0.1); corazon.visible = colgante.visible = noche > 0.001;
    luz.uLuna.value = noche;
    if (noche > 0.001) {
      const D = 15, medioW = D * TAN * asp, medioH = D * TAN, e = Math.min(medioW * 0.86, medioH * 0.56), yc = asp < 0.8 ? 6.4 : 7.05;
      corazon.position.set(0, yc, zFinal - D); corazon.scale.setScalar(e); corazon.rotation.y = quieto ? 0 : Math.sin(t * 0.35) * 0.12 + puntero.sx * 0.15;
      corazon.u.uForma.value = clamp((s - S_CARTAS_FIN - 0.35) / (S_FINAL - S_CARTAS_FIN), 0, 1);
      const cs = e * 0.3; colgante.scale.setScalar(cs); colgante.position.set(-cs * 0.05, yc - e * 0.02 + (1 - noche) * 9, zFinal - D + 0.05); colgante.rotation.set(0, quieto ? 0 : Math.sin(t * 0.6) * 0.5, quieto ? 0 : Math.sin(t * 0.8) * 0.03);
      halo.material.uniforms.uA.value = noche * 0.55; mundo.uMar.uLunaPos.value.copy(colgante.position);
    }
    petalos.position.set(cam.position.x, 0.4, cam.position.z); petalos.u.uFondo.value = s < 3 ? Math.max(0, distPara(sobre.cw, sobre.ch, 0.9, 0.86) - 3.6) : 0; petalos.u.uCantidad.value = quieto ? 0 : Math.max(cartaBase.petalos * (1 - smoothstep(s, 1.2, 2.2)), noche * 0.55);

    const f = [...fotos, ...cartas].reduce((x, p) => Math.max(x, p.userData.foco), 0); velo.visible = f > 0.01; velo.material.uniforms.uA.value = f * 0.72;
  }
  Object.assign(cartaBase, { hundir: 0, petalos: 0 });

  /* ---------- interfaz ---------- */
  const ver = (id, si) => $(id).classList.toggle('ver', !!si);
  function capas(s) {
    const libre = !estado.foco;
    ver('inicio', !estado.abierto); ver('camino', estado.listo && libre && s > 1.45 && s < 2.05);
    ver('cartas', libre && s > S_CARTAS - 0.25 && s < S_CARTAS_FIN + 0.15); ver('final', libre && s > S_FINAL - 0.05);
    ver('desliza', !!estado.listo && libre && s < 0.4); ver('cerrar', !!estado.foco);
  }

  function enfocar(p) {
    if (estado.foco === p) return soltar();
    if (estado.foco) soltar();
    estado.foco = p; estado.sFoco = estado.meta;
    gsap.killTweensOf(p.userData); gsap.to(p.userData, { foco: 1, duration: quieto ? 0.01 : 1.15, ease: 'power3.inOut' });
    if (p.userData.tipo === 'carta') poner('lector', m.cartas[p.userData.i].mensaje);
  }
  function soltar() {
    const p = estado.foco; if (!p) return; estado.foco = null;
    gsap.killTweensOf(p.userData); gsap.to(p.userData, { foco: 0, duration: quieto ? 0.01 : 0.9, ease: 'power3.inOut' });
  }

  const art = $('carta');
  function leerCarta() { art.replaceChildren(...[m.carta.saludo, ...m.carta.parrafos, m.carta.firma].map((x) => Object.assign(document.createElement('p'), { textContent: x }))); }
  const lector = Object.assign(document.createElement('p'), { id: 'lector', className: 'solo-lector' }); lector.setAttribute('aria-live', 'polite'); document.body.append(lector);
  m.cartas.forEach((c, i) => { const b = Object.assign(document.createElement('button'), { textContent: `Ábrela cuando ${c.cuando}` }); b.onclick = () => enfocar(cartas[i]); $('lista-cartas').append(b); });

  function abrir() {
    if (estado.abierto) return; estado.abierto = true; sonar(); $('sonido').classList.add('ver');
    const { sello, bisagra, solapa, carta } = sobre, u = carta.u;
    const tl = gsap.timeline({ defaults: { ease: 'power3.inOut' } });
    tl.to(sello.scale, { x: 0.86, y: 0.86, z: 0.6, duration: 0.16, ease: 'power2.out' })
      .to(sello.scale, { x: 1, y: 1, z: 1, duration: 0.5, ease: 'expo.out' })
      .to(bisagra.rotation, { x: -Math.PI - 0.22, duration: 1.5 }, 0.3)
      .call(() => { solapa.renderOrder = 0; }, null, 1.05)
      .to(cartaBase, { avance: 1, duration: 1.5 }, 1.45)
      .to(cartaBase, { petalos: 1, duration: 2.5, ease: 'none' }, 1.6)
      .to(cartaBase, { lee: 1, duration: 1.7 }, 2.75)
      .to(cartaBase, { hundir: 1, duration: 2.0, ease: 'power2.in' }, 2.7)
      .to(u.uPliegueB, { value: 0, duration: 1.3 }, 3.45)
      .to(u.uPliegueA, { value: 0, duration: 1.3 }, 3.8)
      .to(u.uEscrito, { value: 1, duration: 8, ease: 'none' }, 4.7)
      .call(() => { leerCarta(); }, null, 4.7)
      .call(() => { estado.listo = true; document.body.classList.remove('bloqueado'); }, null, 7);
    if (quieto) tl.timeScale(6);
    return tl;
  }
  $('abrir').onclick = abrir; $('cerrar').onclick = soltar;
  $('sonido').onclick = () => { const x = alternar(); $('sonido').setAttribute('aria-pressed', x); $('sonido').setAttribute('aria-label', x ? 'Activar sonido' : 'Silenciar'); };
  $('volver').onclick = () => scrollTo({ top: 0, behavior: 'instant' });
  function latir() {
    const u = corazon.u; gsap.killTweensOf([u.uEstallido, u.uPulso]);
    gsap.timeline().to(u.uPulso, { value: 1.1, duration: 0.18, ease: 'power2.out' }).to(u.uPulso, { value: 1, duration: 0.5, ease: 'expo.out' })
      .to(u.uEstallido, { value: quieto ? 0 : 0.85, duration: 1.1, ease: 'expo.out' }, 0.16).to(u.uEstallido, { value: 0, duration: 1.9, ease: 'power3.inOut' }, 1.25);
  }
  $('latir').onclick = latir;
  addEventListener('keydown', (e) => { if (e.key === 'Escape') soltar(); });

  const rayo = new THREE.Raycaster(), pt = new THREE.Vector2(), lz = $('lienzo'); let ini = null;
  const tocado = (e) => {
    pt.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); rayo.setFromCamera(pt, cam);
    if (!estado.abierto) return rayo.intersectObject(sobre.grupo, true).length ? 'sobre' : null;
    const s = estado.s; if (!estado.listo) return null;
    if (s > S_FINAL - 0.1) { const y = rayo.ray.at((corazon.position.z - cam.position.z) / rayo.ray.direction.z, v1).sub(corazon.position); return y.length() < corazon.scale.x * 1.1 ? 'corazon' : null; }
    const h = rayo.intersectObjects([...fotos, ...cartas].filter((p) => p.visible && p.position.y > 1), false).filter((x) => x.distance < 17)[0]; return h ? h.object : null;
  };
  const enCartas = () => estado.s > S_CARTAS - 0.4 && estado.s < S_CARTAS_FIN + 0.3;
  lz.addEventListener('pointerdown', (e) => { ini = { x: e.clientX, y: e.clientY, ux: e.clientX, t: performance.now(), mov: 0 }; if (enCartas() && !estado.foco) { estado.arrastra = true; estado.giroVel = 0; if (e.pointerType === 'mouse') lz.setPointerCapture(e.pointerId); } });
  addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') { puntero.x = e.clientX / innerWidth * 2 - 1; puntero.y = e.clientY / innerHeight * 2 - 1; if (!ini) lz.classList.toggle('mano', e.target === lz && !!(estado.foco || tocado(e))); }
    if (!ini) return; const dx = e.clientX - ini.ux; ini.ux = e.clientX; ini.mov = Math.max(ini.mov, Math.hypot(e.clientX - ini.x, e.clientY - ini.y));
    if (estado.arrastra) { const k = dx / Math.min(innerWidth, 900) * 3.4, ahora = performance.now(); estado.giro += k; estado.giroVel = lerp(estado.giroVel, k / Math.max((ahora - ini.t) / 1000, 0.008), 0.35); ini.t = ahora; }
  });
  const fin = (e) => {
    if (!ini) return; const clic = e.type === 'pointerup' && ini.mov < 9; estado.giroVel = clic ? 0 : clamp(estado.giroVel, -5, 5); estado.arrastra = false; ini = null;
    if (!clic || e.target !== lz) return; if (estado.foco) return soltar();
    const o = tocado(e); if (o === 'sobre') abrir(); else if (o === 'corazon') latir(); else if (o) enfocar(o);
  };
  addEventListener('pointerup', fin); addEventListener('pointercancel', fin);

  /* ---------- bucle ---------- */
  function dibujar() {
    const { cielo, mar, islas, reflejo } = mundo; cielo.visible = mar.visible = islas.visible = petalos.visible = false; const vv = velo.visible; velo.visible = false;
    cosas.scale.y = -1; comun.uEspejo.value = -1; cosas.updateMatrixWorld(true);
    render.setRenderTarget(reflejo); render.setClearColor(0, 0); render.clear(); render.render(escena, cam); render.setRenderTarget(null);
    cosas.scale.y = 1; comun.uEspejo.value = 1; cosas.updateMatrixWorld(true);
    cielo.visible = mar.visible = islas.visible = petalos.visible = true; velo.visible = vv; render.render(escena, cam);
  }
  estado.vel = 0; let antes = performance.now(), t = 0, lento = 0, cuenta = 0;
  function cuadro(ahora) {
    const crudo = (ahora - antes) / 1000; antes = ahora; const dt = Math.min(crudo, 0.05); t += dt;
    estado.meta = clamp(scrollY / H0, 0, S_FIN); const s0 = estado.s;
    estado.s = quieto ? estado.meta : lerp(estado.s, estado.meta, 1 - Math.exp(-dt * 5.5)); if (Math.abs(estado.s - estado.meta) < 0.0004) estado.s = estado.meta;
    estado.vel = lerp(estado.vel, (estado.s - s0) / Math.max(dt, 0.001), 0.15);
    if (estado.foco && Math.abs(estado.meta - estado.sFoco) > 0.22) soltar();
    escenaEn(estado.s, t, dt); capas(estado.s); dibujar();
    // Si el equipo no alcanza, baja la resolucion (solo hacia abajo, sin oscilar).
    if (crudo < 0.2 && ++cuenta > 60) { lento = lerp(lento, crudo, 0.04); if (lento > 0.027 && dpr > 1) { dpr = Math.max(1, dpr - 0.25); lento = 0.016; cuenta = 0; medir(); } }
  }
  for (const p of [sobre.carta, ...fotos, ...cartas]) for (const k of ['uFrente', 'uDorso', 'uDorsoB', 'uTinta']) render.initTexture(p.u[k].value);
  render.initTexture(corazon.u.uAtlas.value);
  escenaEn(0, 0, 0.016); [corazon, colgante, ...cartas, ...fotos].forEach((o) => { o.visible = true; }); render.compile(escena, cam); dibujar();
  render.setAnimationLoop(cuadro);
  if (import.meta.env.DEV) window.__ = { estado, cartaBase, cartas, fotos, abrir, enfocar, soltar, S: { S_FOTOS, POR_FOTO, S_ULT, S_CARTAS, S_CARTAS_FIN, S_FINAL, S_FIN }, H0: () => H0, render, ir(s) { scrollTo(0, s * H0); estado.s = s; }, foto(s) { estado.s = s; escenaEn(s, t, 0.016); dibujar(); return [render.info.render.calls, dpr]; } };
  $('carga').classList.add('fuera');
}
