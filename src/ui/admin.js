// Panel privado: /admin. Es solo una cáscara; el panel de verdad se baja recién cuando alguien entra acá,
// así no pesa en el resto de la web. Todo lo sensible se valida en el servidor (functions/api/admin).
export function adminPage() {
  return `<main class="wrap admin" id="admin-root"><div class="admin-loading"><span class="spinner"></span> Cargando panel…</div></main>`;
}

export function mountAdmin(root) {
  let cleanup = () => {}, gone = false;
  import('./adminCatalogo.js')
    .then((m) => { if (!gone) cleanup = m.mountCatalogo(root.querySelector('#admin-root')) || cleanup; })
    .catch(() => { const el = root.querySelector('#admin-root'); if (el) el.innerHTML = '<p class="empty">No se pudo cargar el panel. Recargá la página.</p>'; });
  return () => { gone = true; cleanup(); };
}
