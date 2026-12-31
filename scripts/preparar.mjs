// Optimiza las fotos y las cifra junto con los textos (AES-256-GCM).
// La llave vive en privado/clave.txt y viaja solo en el enlace, despues del "#".
import sharp from 'sharp';
import { createCipheriv, createHmac, randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const CLAVE = 'privado/clave.txt', SALIDA = 'public/d';
if (!existsSync(CLAVE)) writeFileSync(CLAVE, randomBytes(32).toString('base64url'));
const clave = Buffer.from(readFileSync(CLAVE, 'utf8').trim(), 'base64url');
if (clave.length !== 32) throw new Error('privado/clave.txt no es una llave valida');

const cifrar = (datos) => {
  // IV derivado del contenido: si la foto no cambia, el archivo tampoco.
  const iv = createHmac('sha256', clave).update(datos).digest().subarray(0, 12);
  const c = createCipheriv('aes-256-gcm', clave, iv);
  return Buffer.concat([iv, c.update(datos), c.final(), c.getAuthTag()]);
};

const m = JSON.parse(readFileSync('privado/mensajes.json', 'utf8'));
rmSync(SALIDA, { recursive: true, force: true });
mkdirSync(SALIDA, { recursive: true });

let total = 0;
await Promise.all(m.fotos.map(async (f, i) => {
  let buf = await sharp(`privado/fotos/${f.n}.jpg`).rotate().toBuffer();
  if (f.girar) buf = await sharp(buf).rotate(f.girar).toBuffer();
  if (f.recorte) {
    const { width: w, height: h } = await sharp(buf).metadata();
    const [x, y, a, b] = f.recorte;
    buf = await sharp(buf).extract({ left: Math.round(x * w), top: Math.round(y * h), width: Math.round(a * w), height: Math.round(b * h) }).toBuffer();
  }
  const { data, info } = await sharp(buf).resize(1080, 1350, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 80 }).toBuffer({ resolveWithObject: true });
  f.w = info.width; f.h = info.height;
  const c = cifrar(data);
  total += c.length;
  writeFileSync(`${SALIDA}/${String(i).padStart(2, '0')}.bin`, c);
}));
writeFileSync(`${SALIDA}/c.bin`, cifrar(Buffer.from(JSON.stringify(m))));
console.log(`${m.fotos.length} fotos cifradas, ${(total / 1048576).toFixed(1)} MB`);
