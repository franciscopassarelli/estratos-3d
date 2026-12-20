// Fichas de productos creados desde el panel: no existen como HTML en el build, así que si no hay
// una página estática para ese producto (y sí existe en la base) se entrega la de /tienda y la web arma la ficha en el navegador.
export const onRequestGet = async ({ request, next, env, params }) => {
  const res = await next();
  if (res.status !== 404) return res;
  let existe = false;
  try { existe = !!(await env.DB?.prepare("SELECT 1 FROM catalog_items WHERE id = ? AND kind = 'producto' AND hidden = 0").bind(String(params.id)).first()); } catch { /* sin base: 404 */ }
  if (!existe) return res;
  const shell = await env.ASSETS.fetch(new Request(new URL('/tienda/', request.url), { headers: request.headers }));
  return new Response(shell.body, { status: 200, headers: shell.headers });
};
