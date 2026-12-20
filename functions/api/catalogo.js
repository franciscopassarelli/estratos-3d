// GET /api/catalogo — lo que muestra la web pública: productos y trabajos visibles, con sus fotos.
// Si el contenido todavía no se importó al panel, responde seeded:false y la web usa el contenido que trae incluido.
import { json, handle } from '../../server/http.js';
import { allItems, getMeta } from '../../server/catalogo.js';

const CACHE = { 'Cache-Control': 'public, max-age=20, s-maxage=20, stale-while-revalidate=300' };

export const onRequestGet = handle(async ({ env }) => {
  if (!env.DB) return json({ ok: true, seeded: false }, 200, CACHE);
  let items, meta;
  try { [items, meta] = await Promise.all([allItems(env.DB), getMeta(env.DB)]); } catch { return json({ ok: true, seeded: false }, 200, { 'Cache-Control': 'no-store' }); }
  if (!meta.seeded) return json({ ok: true, seeded: false }, 200, CACHE);
  const visible = items.filter((i) => !i.hidden);
  const clean = ({ kind, hidden, position, updated_at, ...rest }) => rest;
  return json({
    ok: true, seeded: true,
    tienda: { plazo: meta.plazo || '', actualizado: meta.actualizado || '' },
    productos: visible.filter((i) => i.kind === 'producto').map(clean),
    trabajos: visible.filter((i) => i.kind === 'trabajo').map(clean),
  }, 200, CACHE);
});
