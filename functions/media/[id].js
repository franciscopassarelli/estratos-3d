// GET /media/<id> — foto subida desde el panel. ?s=chica devuelve la versión chica.
import { b64ToBytes } from '../../server/catalogo.js';

export const onRequestGet = async ({ params, request, env }) => {
  const id = String(params.id || '');
  if (!/^[a-z0-9]{8,32}$/.test(id) || !env.DB) return new Response('No encontrada', { status: 404 });
  const small = new URL(request.url).searchParams.get('s') === 'chica';
  const row = await env.DB.prepare(`SELECT ${small ? 'thumb' : 'full'} AS img FROM catalog_media WHERE id = ?`).bind(id).first();
  if (!row) return new Response('No encontrada', { status: 404, headers: { 'Cache-Control': 'no-store' } });
  return new Response(b64ToBytes(row.img), {
    headers: { 'Content-Type': 'image/webp', 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff' },
  });
};
