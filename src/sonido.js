// Mar y cajita de musica generados al vuelo: no hay archivos ni derechos de autor.
let ctx, salida, reloj, mudo = false, cedido = false;
const volumen = () => (mudo || cedido ? 0 : 0.5);
export function sonar() {
  if (ctx) return;
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  ctx = new AC(); salida = ctx.createGain(); salida.gain.value = 0; salida.connect(ctx.destination);
  salida.gain.linearRampToValueAtTime(volumen(), ctx.currentTime + 3);
  const n = ctx.createBuffer(1, ctx.sampleRate * 6, ctx.sampleRate), d = n.getChannelData(0); let v = 0;
  for (let i = 0; i < d.length; i++) { v = (v + 0.03 * (Math.random() * 2 - 1)) / 1.03; d[i] = v * 3; }
  for (const [f, vel, g] of [[520, 0.085, 0.2], [900, 0.13, 0.09]]) {
    const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), a = ctx.createGain(), l = ctx.createOscillator(), lg = ctx.createGain();
    s.buffer = n; s.loop = true; b.type = 'lowpass'; b.frequency.value = f; a.gain.value = g; l.frequency.value = vel; lg.gain.value = g * 0.7;
    l.connect(lg).connect(a.gain); s.connect(b).connect(a).connect(salida); s.start(); l.start();
  }
  const eco = ctx.createDelay(1), re = ctx.createGain(); eco.delayTime.value = 0.42; re.gain.value = 0.32; eco.connect(re).connect(eco); eco.connect(salida);
  const nota = (m, t, g) => { const f = 440 * 2 ** ((m - 69) / 12); [[1, g], [2.001, g * 0.22], [4.01, g * 0.06]].forEach(([k, q]) => { const o = ctx.createOscillator(), a = ctx.createGain(); o.frequency.value = f * k; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(q, t + 0.008); a.gain.exponentialRampToValueAtTime(0.0001, t + 2.4 / k + 0.3); o.connect(a); a.connect(salida); a.connect(eco); o.start(t); o.stop(t + 3); }); };
  const acordes = [[53, 60, 65, 69, 72], [52, 60, 64, 67, 72], [50, 57, 62, 65, 69], [46, 58, 62, 65, 70]], orden = [0, 2, 3, 4, 3, 2, 1, 3];
  let paso = 0, prox = ctx.currentTime + 1.2;
  reloj = setInterval(() => { if (document.hidden) { prox = Math.max(prox, ctx.currentTime + 0.2); return; } while (prox < ctx.currentTime + 0.5) { const a = acordes[Math.floor(paso / 8) % 4], k = paso % 8; if (k === 0 || Math.random() > 0.22) nota(a[orden[k]] + 12, prox, k ? 0.055 : 0.085); prox += 0.46; paso++; } }, 160);
  document.addEventListener('visibilitychange', () => (document.hidden ? ctx.suspend() : ctx.resume()));
}
const ajustar = () => { if (ctx) { salida.gain.cancelScheduledValues(ctx.currentTime); salida.gain.setTargetAtTime(volumen(), ctx.currentTime, 0.25); } };
export function alternar() { mudo = !mudo; ajustar(); return mudo; }
// Mientras suena su cancion, el mar se calla.
export function ceder(si) { if (cedido !== si) { cedido = si; ajustar(); } }
