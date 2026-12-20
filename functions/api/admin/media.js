// POST /api/admin/media — sube una foto ya achicada por el navegador (multipart: full, thumb, w, h).
// Devuelve { photo: { src, chica, w, h } } con las rutas públicas de la foto.
import { json, handle, HttpError } from '../../../server/http.js';

const MAX_FULL = 700 * 1024, MAX_THUMB = 160 * 1024;

const isWebp = (b) => b.length > 12 && String.fromCharCode(...b.slice(0, 4)) === 'RIFF' && String.fromCharCode(...b.slice(8, 12)) === 'WEBP';
const toB64 = (bytes) => { let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000)); return btoa(s); };

export const onRequestPost = handle(async ({ request, env }) => {
  if (!(request.headers.get('Content-Type') || '').includes('multipart/form-data')) throw new HttpError(415, 'Formato no admitido.');
  const form = await request.formData();
  const full = form.get('full'), thumb = form.get('thumb');
  const w = Math.round(Number(form.get('w'))), h = Math.round(Number(form.get('h')));
  if (!(full instanceof Blob) || !(thumb instanceof Blob) || !(w > 0 && w <= 4000 && h > 0 && h <= 4000)) throw new HttpError(400, 'Faltan datos de la foto.');
  if (full.size > MAX_FULL || thumb.size > MAX_THUMB) throw new HttpError(413, 'La foto es demasiado pesada incluso después de achicarla.');
  const fb = new Uint8Array(await full.arrayBuffer()), tb = new Uint8Array(await thumb.arrayBuffer());
  if (!isWebp(fb) || !isWebp(tb)) throw new HttpError(415, 'La foto tiene que estar en formato WebP.');
  const id = crypto.randomUUID().replace(/-/g, '').slice(0, 20);
  await env.DB.prepare('INSERT INTO catalog_media (id, w, h, full, thumb) VALUES (?, ?, ?, ?, ?)').bind(id, w, h, toB64(fb), toB64(tb)).run();
  return json({ ok: true, photo: { src: `/media/${id}`, chica: `/media/${id}?s=chica`, w, h } }, 201);
});
