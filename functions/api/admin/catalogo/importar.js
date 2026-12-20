// POST /api/admin/catalogo/importar — pasa al panel el contenido que trae la web (una sola vez).
// Body: { meta: { plazo, actualizado }, items: [{ kind, id, hidden, data, photos }] }
import { json, handle, readJson, HttpError } from '../../../../server/http.js';
import { KINDS, cleanData, cleanPhotos, checkId, getMeta, setMeta } from '../../../../server/catalogo.js';

export const onRequestPost = handle(async ({ request, env }) => {
  const meta = await getMeta(env.DB);
  if (meta.seeded) throw new HttpError(409, 'El contenido ya se importó antes.');
  const body = await readJson(request, 1024 * 1024);
  const items = Array.isArray(body.items) ? body.items.slice(0, 500) : [];
  const pos = { producto: 0, trabajo: 0 };
  const stmts = [];
  const seen = new Set();
  for (const it of items) {
    if (!KINDS.includes(it.kind)) continue;
    const id = checkId(it.id);
    if (seen.has(`${it.kind}:${id}`)) continue;
    seen.add(`${it.kind}:${id}`);
    stmts.push(env.DB.prepare('INSERT OR IGNORE INTO catalog_items (id, kind, data, photos, position, hidden) VALUES (?, ?, ?, ?, ?, ?)')
      .bind(it.kind === 'trabajo' ? `t-${id}`.slice(0, 60) : id, it.kind, JSON.stringify(cleanData(it.kind, it.data)), JSON.stringify(cleanPhotos(it.photos)), pos[it.kind]++, it.hidden ? 1 : 0));
  }
  const clean = (v) => String(v ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 60);
  stmts.push(setMeta(env.DB, 'plazo', clean(body.meta?.plazo)), setMeta(env.DB, 'actualizado', clean(body.meta?.actualizado)), setMeta(env.DB, 'seeded', true));
  await env.DB.batch(stmts);
  return json({ ok: true, imported: seen.size });
});
