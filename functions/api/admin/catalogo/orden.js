// POST /api/admin/catalogo/orden — guarda el orden de las tarjetas de un tipo: { kind, ids: [...] }.
import { json, handle, readJson, HttpError } from '../../../../server/http.js';
import { KINDS } from '../../../../server/catalogo.js';

export const onRequestPost = handle(async ({ request, env }) => {
  const { kind, ids } = await readJson(request, 16 * 1024);
  if (!KINDS.includes(kind) || !Array.isArray(ids) || ids.length > 500) throw new HttpError(400, 'Pedido no válido.');
  await env.DB.batch(ids.map((id, i) => env.DB.prepare('UPDATE catalog_items SET position = ? WHERE id = ? AND kind = ?').bind(i, String(id), kind)));
  return json({ ok: true });
});
