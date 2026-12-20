// GET  /api/admin/catalogo — todo el contenido (incluye lo oculto) y los ajustes.
// POST /api/admin/catalogo — crea una tarjeta nueva: { kind, id?, data, photos }.
import { json, handle, readJson, HttpError } from '../../../../server/http.js';
import { KINDS, allItems, getMeta, cleanData, cleanPhotos, checkId, slugify, parseRow } from '../../../../server/catalogo.js';

export const onRequestGet = handle(async ({ env }) => {
  const [items, meta] = await Promise.all([allItems(env.DB), getMeta(env.DB)]);
  return json({ ok: true, seeded: !!meta.seeded, meta: { plazo: meta.plazo || '', actualizado: meta.actualizado || '' }, items });
});

export const onRequestPost = handle(async ({ request, env }) => {
  const body = await readJson(request, 64 * 1024);
  if (!KINDS.includes(body.kind)) throw new HttpError(400, 'Tipo de tarjeta no válido.');
  const data = cleanData(body.kind, body.data);
  const photos = cleanPhotos(body.photos);
  const base = checkId(body.id || slugify(data.nombre || data.titulo) || 'item');
  let id = base;
  for (let n = 2; await env.DB.prepare('SELECT 1 FROM catalog_items WHERE id = ?').bind(id).first(); n++) id = `${base}-${n}`;
  const top = await env.DB.prepare('SELECT MIN(position) AS p FROM catalog_items WHERE kind = ?').bind(body.kind).first();
  const position = (top?.p ?? 1) - 1;
  await env.DB.prepare('INSERT INTO catalog_items (id, kind, data, photos, position, hidden) VALUES (?, ?, ?, ?, ?, ?)')
    .bind(id, body.kind, JSON.stringify(data), JSON.stringify(photos), position, body.hidden ? 1 : 0).run();
  const row = await env.DB.prepare('SELECT * FROM catalog_items WHERE id = ?').bind(id).first();
  return json({ ok: true, item: parseRow(row) }, 201);
});
