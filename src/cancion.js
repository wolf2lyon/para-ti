// Reproductor oficial de YouTube. Se maneja con postMessage, sin cargar scripts de terceros
// en la pagina: asi nadie mas puede leer la llave del enlace ni las fotos.
const ORIGEN = 'https://www.youtube-nocookie.com';
export function crearCancion(id, caja, alCambiar) {
  const f = document.createElement('iframe');
  f.title = 'Imagine Dragons, Next To Me (Live in Vegas), reproductor de YouTube';
  f.allow = 'autoplay; encrypted-media; picture-in-picture'; f.allowFullscreen = true;
  f.referrerPolicy = 'strict-origin-when-cross-origin';
  f.src = `${ORIGEN}/embed/${encodeURIComponent(id)}?enablejsapi=1&playsinline=1&rel=0&origin=${encodeURIComponent(location.origin)}`;
  const decir = (d) => f.contentWindow?.postMessage(JSON.stringify({ id: 1, channel: 'widget', ...d }), ORIGEN);
  const orden = (func, args = []) => decir({ event: 'command', func, args });
  let suena = false, intentos = 0;
  f.onload = () => { const t = setInterval(() => { decir({ event: 'listening' }); if (++intentos > 12) clearInterval(t); }, 500); };
  addEventListener('message', (e) => {
    if (e.origin !== ORIGEN || e.source !== f.contentWindow) return;
    let d; try { d = JSON.parse(e.data); } catch { return; }
    const p = d.event === 'onStateChange' ? d.info : d.info?.playerState; if (typeof p !== 'number') return;
    const ahora = p === 1 || (p === 3 && suena); if (ahora !== suena) { suena = ahora; alCambiar(suena, p); }
  });
  caja.append(f);
  return { pausar: () => orden('pauseVideo'), silenciar: (si) => orden(si ? 'mute' : 'unMute'), get suena() { return suena; } };
}
