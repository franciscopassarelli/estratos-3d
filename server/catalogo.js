// Catálogo editable: lectura y escritura en D1 (productos de la tienda y trabajos, con sus fotos).
import { HttpError } from './http.js';

export const KINDS = ['producto', 'trabajo'];
const ID_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const slugify = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);

const str = (v, max = 400) => String(v ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').trim().slice(0, max);
const bool = (v) => v === true || v === 1 || v === '1';
const list = (v, maxItems, maxLen) => (Array.isArray(v) ? v : []).map((x) => str(x, maxLen)).filter(Boolean).slice(0, maxItems);
const num = (v) => { const n = Number(v); return Number.isFinite(n) && n > 0 ? Math.round(n) : null; };
const localPath = (v) => { const s = str(v, 200); return /^\/[A-Za-z0-9._/~-]*(\?s=chica)?$/.test(s) && !s.includes('..') && !s.startsWith('//') ? s : ''; };

/** Limpia y valida los textos de una tarjeta según su tipo. Lo que no es un campo conocido se descarta. */
export function cleanData(kind, d = {}) {
  if (kind === 'producto') {
    const out = {
      nombre: str(d.nombre, 80), categoria: str(d.categoria, 30) || 'otros', precio: num(d.precio),
      descripcion: str(d.descripcion, 700), detalles: list(d.detalles, 12, 160), colores: list(d.colores, 16, 30),
      plazo: str(d.plazo, 40), destacado: bool(d.destacado),
    };
    const m = d.mayor && num(d.mayor.desde) && num(d.mayor.precio) ? { desde: num(d.mayor.desde), precio: num(d.mayor.precio) } : null;
    if (m) out.mayor = m;
    if (!out.nombre) throw new HttpError(400, 'Poné el nombre del producto.');
    return out;
  }
  const out = {
    titulo: str(d.titulo, 120), alt: str(d.alt, 300), descripcion: str(d.descripcion, 700), categoria: str(d.categoria, 30),
    producto: str(d.producto, 60), diseno: str(d.diseno, 60), fecha: /^\d{4}-\d{2}-\d{2}$/.test(str(d.fecha, 10)) ? str(d.fecha, 10) : '',
    autor: str(d.autor, 80), imprimio: str(d.imprimio, 80), enlace: /^https?:\/\//i.test(str(d.enlace, 200)) ? str(d.enlace, 200) : '',
  };
  if (!out.titulo) throw new HttpError(400, 'Poné un título.');
  return out;
}

/** Lista de fotos: cada una con rutas propias del sitio (/media/…, /tienda/…, /galeria/…), sin enlaces externos. */
export function cleanPhotos(photos) {
  return (Array.isArray(photos) ? photos : []).slice(0, 30).map((p) => {
    const src = localPath(p?.src), chica = localPath(p?.chica) || src, w = num(p?.w), h = num(p?.h);
    if (!src || !w || !h) return null;
    const out = { src, chica, w, h };
    const video = localPath(p?.video);
    if (video) out.video = video;
    return out;
  }).filter(Boolean);
}

export const parseRow = (r) => ({
  id: r.id, kind: r.kind, hidden: !!r.hidden, position: r.position, updated_at: r.updated_at,
  ...JSON.parse(r.data || '{}'), fotos: JSON.parse(r.photos || '[]'),
});

export async function getMeta(db) {
  const { results } = await db.prepare('SELECT key, value FROM catalog_meta').all();
  const m = {};
  for (const r of results || []) { try { m[r.key] = JSON.parse(r.value); } catch { /* ignorado */ } }
  return m;
}
export const setMeta = (db, key, value) => db.prepare('INSERT INTO catalog_meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').bind(key, JSON.stringify(value));

export async function allItems(db) {
  const { results } = await db.prepare('SELECT * FROM catalog_items ORDER BY kind, position, created_at DESC').all();
  return (results || []).map(parseRow);
}

export function checkId(id) {
  if (!ID_RE.test(id || '') || id.length > 60) throw new HttpError(400, 'El identificador solo puede tener letras minúsculas, números y guiones.');
  return id;
}

/** Id de una foto subida desde el panel (/media/<id>). */
export const mediaIdOf = (src) => (/^\/media\/([a-z0-9]+)/.exec(src || '') || [])[1] || null;

export function b64ToBytes(b64) {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
