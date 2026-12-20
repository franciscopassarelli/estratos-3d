// PUT    /api/admin/catalogo/<id> — guarda los cambios de una tarjeta: { data, photos, hidden }.
// DELETE /api/admin/catalogo/<id> — la borra junto con sus fotos subidas.
import { json, handle, readJson, HttpError } from '../../../../server/http.js';
import { cleanData, cleanPhotos, parseRow, mediaIdOf, checkId } from '../../../../server/catalogo.js';

const ORPHANS = `DELETE FROM catalog_media WHERE created_at < strftime('%Y-%m-%dT%H:%M:%SZ','now','-1 day')
  AND NOT EXISTS (SELECT 1 FROM catalog_items WHERE instr(catalog_items.photos, '/media/' || catalog_media.id) > 0)`;

async function mediaDeletes(db, before, after) {
  const keep = new Set(after.map((p) => mediaIdOf(p.src)).filter(Boolean));
  return before.map((p) => mediaIdOf(p.src)).filter((m) => m && !keep.has(m)).map((m) => db.prepare('DELETE FROM catalog_media WHERE id = ?').bind(m));
}

export const onRequestPut = handle(async ({ request, env, params }) => {
  const id = checkId(params.id);
  const row = await env.DB.prepare('SELECT * FROM catalog_items WHERE id = ?').bind(id).first();
  if (!row) throw new HttpError(404, 'Esa tarjeta ya no existe.');
  const body = await readJson(request, 64 * 1024);
  const data = cleanData(row.kind, body.data);
  const photos = cleanPhotos(body.photos);
  const stmts = [
    env.DB.prepare("UPDATE catalog_items SET data = ?, photos = ?, hidden = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%SZ','now') WHERE id = ?")
      .bind(JSON.stringify(data), JSON.stringify(photos), body.hidden ? 1 : 0, id),
    ...(await mediaDeletes(env.DB, JSON.parse(row.photos || '[]'), photos)),
    env.DB.prepare(ORPHANS),
  ];
  await env.DB.batch(stmts);
  return json({ ok: true, item: parseRow(await env.DB.prepare('SELECT * FROM catalog_items WHERE id = ?').bind(id).first()) });
});

export const onRequestDelete = handle(async ({ env, params }) => {
  const id = checkId(params.id);
  const row = await env.DB.prepare('SELECT * FROM catalog_items WHERE id = ?').bind(id).first();
  if (!row) return json({ ok: true });
  await env.DB.batch([
    ...(await mediaDeletes(env.DB, JSON.parse(row.photos || '[]'), [])),
    env.DB.prepare('DELETE FROM catalog_items WHERE id = ?').bind(id),
  ]);
  return json({ ok: true });
});
