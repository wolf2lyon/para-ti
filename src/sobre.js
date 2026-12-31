import * as THREE from 'three';
import { crearPapel, hoja, textura, fibra, partir } from './papel.js';
import { crearDije } from './dije.js';

const W = 3.4, H = 2.3, ALTO_SOLAPA = 1.42, PX = 340;
const VINO = '#7a1a37', TINTA = '#5a1029';

const triangulo = (g, pts) => { // esquinas suavizadas
  g.beginPath(); const n = pts.length;
  for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (!i) g.moveTo(...m); const c = pts[(i + 2) % n]; g.arcTo(b[0], b[1], (b[0] + c[0]) / 2, (b[1] + c[1]) / 2, 20); }
  g.closePath();
};
const rosa = (g, x, y, r, giro) => {
  g.save(); g.translate(x, y); g.rotate(giro);
  g.fillStyle = '#5f7a5a'; for (const a of [0.5, 2.5]) { g.beginPath(); g.ellipse(Math.cos(a) * r * 1.25, Math.sin(a) * r * 1.25, r * 0.62, r * 0.27, a, 0, 7); g.fill(); }
  ['#f0a51f', '#ffbd33', '#ffcf5c', '#f3a61d', '#ffd978', '#e08f12'].forEach((c, i) => { g.fillStyle = c; const q = r * (1 - i * 0.165); g.beginPath(); g.ellipse(Math.cos(i * 2.2) * r * 0.1, Math.sin(i * 2.2) * r * 0.1, q, q * 0.84, i * 1.05, 0, 7); g.fill(); });
  g.restore();
};
const forro = (g, w, h) => { // las rosas amarillas de la foto
  fibra(g, w, h, '#ffe3a8', 0.05);
  const p = 118; for (let j = -1, n = 0; j * p * 0.82 < h + p; j++) for (let i = -1; i * p < w + p; i++, n++) rosa(g, i * p + (j & 1 ? p / 2 : 0), j * p * 0.82, 31, n * 1.7);
};

export function crearCarta(texto, vertical) {
  // Carta
  const cw = 2.9, ch = cw * (vertical ? 1.62 : 1.3), cpx = 1300 / cw;
  const papel = hoja(cw * cpx, ch * cpx, (g, a, b) => {
    fibra(g, a, b, '#ffeab8', 0.045);
    for (const y of [1 / 3, 2 / 3]) { const s = g.createLinearGradient(0, b * y - 14, 0, b * y + 14); s.addColorStop(0, 'rgba(150,70,40,0)'); s.addColorStop(0.5, 'rgba(150,70,40,.17)'); s.addColorStop(0.52, 'rgba(255,255,255,.3)'); s.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = s; g.fillRect(0, b * y - 14, a, 28); }
    [[a * 0.9, b * 0.93, 46, 0], [a * 0.8, b * 0.955, 34, 1], [a * 0.945, b * 0.86, 32, 2]].forEach((r) => rosa(g, ...r));
  });
  let lineas = [], tam = 78, paso, top;
  const tinta = hoja(papel.width, papel.height, (g, a, b) => {
    const mx = a * 0.085;
    for (; tam > 30; tam -= 1) {
      g.font = `${tam}px Mynerve`; paso = tam * 1.36; lineas = [[texto.saludo, 0]];
      texto.parrafos.forEach((p) => partir(g, p, a - mx * 2).forEach((l, i) => lineas.push([l, i ? 0 : 0.45])));
      lineas.push([texto.firma, 0.5]);
      const alto = lineas.reduce((t, l) => t + paso * (1 + l[1]), 0);
      top = (b - alto) / 2;
      if (alto < b * 0.88) break;
    }
    g.fillStyle = TINTA; g.textBaseline = 'middle'; let y = top;
    for (const [l, extra] of lineas) { y += paso * extra; if (l === texto.firma) { g.font = `${tam * 1.35}px Mynerve`; const an = g.measureText(l).width, cabe = a * 0.7; if (an > cabe) g.font = `${tam * 1.35 * cabe / an}px Mynerve`; } g.fillText(l, mx, y + paso / 2); y += paso; }
  });
  const alto = lineas.reduce((t, l) => t + paso * (1 + l[1]), 0);
  // El barrido de escritura usa renglones uniformes sobre la caja de texto.
  const carta = crearPapel(cw, ch, { frente: textura(papel), dorso: textura(hoja(300, 300 * ch / cw, (g, a, b) => fibra(g, a, b, '#f7d58f'))), tinta: textura(tinta), lineas: Math.round(alto / paso), caja: [1 - top / papel.height, alto / papel.height], radio: 0.03, seg: [24, 36] });
  return Object.assign(carta, { cw, ch });
}

export function crearSobre(m, vertical) {
  const grupo = new THREE.Group(), w = W * PX, h = H * PX;
  const interior = textura(hoja(w, h, (g) => { forro(g, w, h); const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, 'rgba(80,16,40,.05)'); s.addColorStop(1, 'rgba(80,16,40,.6)'); g.fillStyle = s; g.fillRect(0, 0, w, h); }));
  const exterior = textura(hoja(w, h, (g) => fibra(g, w, h, VINO)));
  const fondo = crearPapel(W, H, { frente: interior, dorso: exterior, radio: 0.07, seg: [1, 1] }); fondo.renderOrder = 1;

  const bolsillo = crearPapel(W, H, { radio: 0.07, seg: [1, 1], dorso: exterior, frente: textura(hoja(w, h, (g) => {
    const cara = (pts, base, sombra) => { g.save(); g.shadowColor = `rgba(40,4,18,${sombra})`; g.shadowBlur = 26; g.shadowOffsetY = -5; triangulo(g, pts); g.fillStyle = base; g.fill(); g.restore(); };
    cara([[-60, -30], [w * 0.53, h * 0.55], [-60, h + 60]], '#701732', 0.2);
    cara([[w + 60, -30], [w * 0.47, h * 0.55], [w + 60, h + 60]], '#701732', 0.2);
    cara([[-80, h + 60], [w / 2, h * 0.43], [w + 80, h + 60]], VINO, 0.55);
    g.globalCompositeOperation = 'source-atop';
    for (let i = 0; i < 2600; i++) { g.fillStyle = i & 1 ? 'rgba(255,255,255,.035)' : 'rgba(40,4,18,.05)'; g.fillRect(Math.random() * w, Math.random() * h, 12, 1); }
  })) }); bolsillo.position.z = 0.06; bolsillo.renderOrder = 4;

  const fh = ALTO_SOLAPA * PX, forma = (g) => { triangulo(g, [[-220, -60], [w + 220, -60], [w / 2, fh]]); g.clip(); };
  const solapa = crearPapel(W, ALTO_SOLAPA, { radio: 0.06, seg: [1, 1],
    frente: textura(hoja(w, fh, (g) => { forma(g); fibra(g, w, fh, '#84203f'); const s = g.createLinearGradient(0, 0, 0, fh); s.addColorStop(0, 'rgba(50,4,22,.22)'); s.addColorStop(0.5, 'rgba(255,190,150,.07)'); g.fillStyle = s; g.fillRect(0, 0, w, fh); })),
    dorso: textura(hoja(w, fh, (g) => { forma(g); g.save(); forro(g, w, fh); g.restore(); triangulo(g, [[-220, -60], [w + 220, -60], [w / 2, fh]]); g.lineWidth = 34; g.strokeStyle = VINO; g.stroke(); })) });
  solapa.geometry.translate(0, -ALTO_SOLAPA / 2, 0); solapa.renderOrder = 5;
  const bisagra = new THREE.Group(); bisagra.position.set(0, H / 2, 0.075); bisagra.add(solapa);

  // Lacre: disco irregular con el dije en relieve
  const cera = new THREE.MeshStandardMaterial({ color: '#e08a00', roughness: 0.36, metalness: 0.05, envMapIntensity: 0.42 });
  const borde = new THREE.Shape();
  for (let i = 0; i <= 80; i++) { const a = (i / 80) * Math.PI * 2, r = 0.36 + Math.sin(a * 3 + 1) * 0.017 + Math.sin(a * 5) * 0.012 + Math.sin(a * 8 + 2) * 0.006; borde[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  const sello = new THREE.Group();
  sello.add(new THREE.Mesh(new THREE.ExtrudeGeometry(borde, { depth: 0.025, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 6 }), cera));
  const anillo = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.016, 10, 60), cera); anillo.position.z = 0.066; sello.add(anillo);
  const relieve = crearDije(cera, { fondo: 0.3, bisel: 0.07 }); relieve.scale.setScalar(0.2); relieve.position.set(0, 0, 0.07); sello.add(relieve);
  sello.position.set(0, -ALTO_SOLAPA + 0.2, 0.03); bisagra.add(sello);
  sello.traverse((o) => { o.renderOrder = 6; });

  const carta = crearCarta(m.carta, vertical), { cw, ch } = carta;
  carta.u.uPliegueA.value = 3.137; carta.u.uPliegueB.value = 3.131; carta.renderOrder = 2; carta.position.set(0, -0.1, 0.012);
  grupo.add(fondo, bolsillo, bisagra);
  return { grupo, bisagra, sello, solapa, carta, W, H, cw, ch };
}
