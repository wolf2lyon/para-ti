// Descifra en el navegador lo que scripts/preparar.mjs cifro. La llave llega tras el "#".
const b64 = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

function leerClave() {
  const enlace = location.hash.slice(1);
  if (/^[\w-]{43}$/.test(enlace)) {
    try { localStorage.setItem('para-ti', enlace); } catch { /* modo privado */ }
    return enlace;
  }
  try { return localStorage.getItem('para-ti'); } catch { return null; }
}

export async function cargar(avance) {
  const texto = leerClave();
  if (!texto) throw new Error('SIN_CLAVE');
  const clave = await crypto.subtle.importKey('raw', b64(texto), 'AES-GCM', false, ['decrypt']);
  const abrir = async (ruta) => {
    const r = await fetch(`./d/${ruta}.bin`);
    if (!r.ok) throw new Error('RED');
    const b = new Uint8Array(await r.arrayBuffer());
    try { return await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.subarray(0, 12) }, clave, b.subarray(12)); }
    catch { throw new Error('SIN_CLAVE'); }
  };
  const m = JSON.parse(new TextDecoder().decode(await abrir('c')));
  let listas = 0;
  await Promise.all(m.fotos.map(async (f, i) => {
    const url = URL.createObjectURL(new Blob([await abrir(String(i).padStart(2, '0'))], { type: 'image/webp' }));
    f.img = new Image();
    f.img.src = url;
    await f.img.decode();
    avance(++listas / m.fotos.length);
  }));
  return m;
}
