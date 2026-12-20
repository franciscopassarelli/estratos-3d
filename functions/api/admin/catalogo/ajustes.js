// POST /api/admin/catalogo/ajustes — plazo de entrega y fecha de actualización de precios de la tienda.
import { json, handle, readJson } from '../../../../server/http.js';
import { setMeta } from '../../../../server/catalogo.js';

export const onRequestPost = handle(async ({ request, env }) => {
  const b = await readJson(request, 2048);
  const clean = (v) => String(v ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 60);
  await env.DB.batch([setMeta(env.DB, 'plazo', clean(b.plazo)), setMeta(env.DB, 'actualizado', clean(b.actualizado))]);
  return json({ ok: true });
});
