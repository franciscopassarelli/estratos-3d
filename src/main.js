// Arranque de la app: estilos, enrutador y montaje de cada vista.
import './styles.css';
import { header, footer, bindHeader } from './ui/layout.js';
import { renderThumbnails } from './ui/thumbnails.js';
import { loadAdsense, activateAds } from './ui/ads.js';
import { startRouter, currentLocation } from './router.js';
import { resolve } from './routes.js';
import { SITE } from './config.js';
import { trackPage, trackEvent } from './ui/analytics.js';
import { applyCached, refreshCatalogo, liveReady } from './content/live.js';

const app = document.getElementById('app');
let cleanup = () => {};
let firstRender = true;

function setMeta(meta, path) {
  document.title = meta.title;
  let robots = document.head.querySelector('meta[name="robots"]');
  if (meta.noindex) { if (!robots) { robots = document.createElement('meta'); robots.name = 'robots'; document.head.appendChild(robots); } robots.content = 'noindex'; }
  else robots?.remove();
  const set = (sel, attr, value) => { const el = document.head.querySelector(sel); if (el) el.setAttribute(attr, value); };
  set('meta[name="description"]', 'content', meta.description || '');
  set('link[rel="canonical"]', 'href', SITE.url + (path === '/' ? '/' : path));
}

function render({ keepScroll = false } = {}) {
  cleanup();
  const { path, query, fragment } = currentLocation();
  let { route, params } = resolve(path);
  // Un producto creado desde el panel todavía no llegó: se espera al contenido en vivo antes de decir que no existe.
  if (route.notFound && /^\/tienda\/[a-z0-9-]+$/.test(path) && !liveReady()) {
    app.innerHTML = header('tienda') + '<main class="wrap shop-page"><div class="admin-loading"><span class="spinner"></span> Cargando…</div></main>' + footer();
    bindHeader(app);
    cleanup = () => {};
    return;
  }
  // Las páginas sin publicidad no pueden quedar con el script de anuncios cargado.
  if (route.noAds && !firstRender && document.querySelector('script[src*="adsbygoogle.js"]')) { location.reload(); return; }
  app.innerHTML = header(route.section) + route.render(params, query) + footer();
  bindHeader(app);
  cleanup = route.mount(app, params, query) || (() => {});
  setMeta(route.meta(params), path);
  if (!route.noAds) { loadAdsense(); activateAds(app); }
  if (!keepScroll) trackPage(path, location.search);
  if (keepScroll) return;
  if (fragment) document.getElementById(fragment)?.scrollIntoView({ block: 'start' });
  else if (!firstRender) window.scrollTo(0, 0);
  firstRender = false;
}

// Pedidos por WhatsApp: cualquier botón con data-order se cuenta como evento.
document.addEventListener('click', (e) => {
  const a = e.target.closest?.('[data-order]');
  if (a) trackEvent('pedido_whatsapp', { origen: a.dataset.order, objeto: a.dataset.objeto || '' });
});

// Contenido editable desde el panel: se muestra lo último que se vio y se actualiza apenas llega lo nuevo.
applyCached();
startRouter(() => render());
renderThumbnails();
refreshCatalogo().then((changed) => {
  const { path } = currentLocation();
  const { route } = resolve(path);
  const wasMissing = route.notFound && /^\/tienda\//.test(path);
  if ((changed && route.live) || wasMissing) {
    if (window.__lightboxOpen) return;
    const y = window.scrollY;
    render({ keepScroll: !wasMissing });
    if (!wasMissing) window.scrollTo(0, y);
  }
});
