// Reproductor propio: Next To Me (Live in Vegas) sale de un archivo de la misma pagina,
// asi no hay anuncios ni terceros que puedan ver la llave del enlace.
const ARCHIVO = `${import.meta.env.BASE_URL}next-to-me.m4a`;
const tiempo = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export function crearCancion(_id, caja, alCambiar) {
  const a = new Audio(); a.preload = 'metadata'; a.src = ARCHIVO; a.loop = true; a.playsInline = true;
  const r = document.createElement('div'); r.className = 'reproductor';
  r.innerHTML = '<div class="disco" aria-hidden="true"></div><div class="datos"><b>Next To Me</b><span>Imagine Dragons · Live in Vegas</span></div>'
    + '<button type="button" class="dale" aria-label="Reproducir"><svg viewBox="0 0 24 24"><path class="ic-play" d="M8 5v14l11-7z"/><path class="ic-pausa" d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg></button>'
    + '<input type="range" class="barra" min="0" max="1000" value="0" step="1" aria-label="Posición de la canción"><span class="hora">0:00</span>';
  const boton = r.querySelector('.dale'), barra = r.querySelector('.barra'), hora = r.querySelector('.hora');
  let suena = false, arrastra = false;
  const poner = (x) => {
    if (x === suena) return; suena = x; r.classList.toggle('suena', x);
    boton.setAttribute('aria-label', x ? 'Pausar' : 'Reproducir'); alCambiar(x);
  };
  const pintar = () => {
    const d = a.duration; if (!isFinite(d) || !d) return;
    if (!arrastra) barra.value = Math.round(a.currentTime / d * 1000);
    barra.style.setProperty('--p', `${barra.value / 10}%`); hora.textContent = tiempo(a.currentTime);
  };
  boton.onclick = () => { if (a.paused) a.play().catch(() => poner(false)); else a.pause(); };
  a.addEventListener('playing', () => poner(true)); a.addEventListener('pause', () => poner(false));
  a.addEventListener('timeupdate', pintar); a.addEventListener('loadedmetadata', pintar);
  barra.addEventListener('input', () => { arrastra = true; if (a.duration) a.currentTime = barra.value / 1000 * a.duration; pintar(); });
  barra.addEventListener('change', () => { arrastra = false; });
  caja.append(r);
  return {
    pausar: () => a.pause(),
    silenciar: (si) => { a.muted = !!si; },
    get suena() { return suena; },
  };
}
