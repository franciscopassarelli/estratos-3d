// Contenido en vivo: la tienda y «Nuestros trabajos» se editan desde el panel (/admin) y se leen de /api/catalogo.
// Mientras el panel no tenga contenido (o si no hay conexión) la web usa el que trae incluido (tienda.js y gallery.js).
// La última respuesta se guarda en el navegador para que la próxima visita ya arranque con el contenido actualizado.
const KEY = 'estratos:catalogo:1';
let live = null, sig = '', ready = false;

export const getLive = () => live;
export const liveReady = () => ready;

export function applyCached() {
  try {
    const s = localStorage.getItem(KEY);
    const d = s && JSON.parse(s);
    if (d?.seeded) { live = d; sig = s; }
  } catch { /* sin almacenamiento */ }
}

/** Pide el contenido al servidor. Devuelve true si cambió respecto de lo que ya se estaba mostrando. */
export async function refreshCatalogo() {
  try {
    const r = await fetch('/api/catalogo', { headers: { Accept: 'application/json' } });
    const d = r.ok ? await r.json() : null;
    if (!d?.ok) return false;
    const s = JSON.stringify(d.seeded ? d : { seeded: false });
    const changed = s !== sig;
    sig = s; live = d.seeded ? d : null;
    try { localStorage.setItem(KEY, s); } catch { /* sin almacenamiento */ }
    return changed;
  } catch {
    return false;
  } finally {
    ready = true;
  }
}
