// Panel de contenido: tienda y «Nuestros trabajos». Fotos y textos se guardan en la base D1.
import { esc, icon, toast } from './dom.js';
import { TIENDA } from '../content/tienda.js';
import FOTOS from '../content/tienda-fotos.js';
import { GALLERY, CATEGORIAS } from '../content/gallery.js';
import SIZES from '../content/gallery-sizes.js';

async function api(path, opts = {}) {
  const init = { credentials: 'same-origin', ...opts };
  if (opts.json !== undefined) { init.method = init.method || 'POST'; init.headers = { 'Content-Type': 'application/json' }; init.body = JSON.stringify(opts.json); }
  const r = await fetch(path, init);
  const data = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(data.error || data.message || `Error ${r.status}`); e.status = r.status; throw e; }
  return data;
}

const slugify = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50);

/** Achica una foto en el navegador y la pasa a WebP: la versión grande y la miniatura. */
async function resize(file, max, q) {
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const w = Math.round(bmp.width * k), h = Math.round(bmp.height * k);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  c.getContext('2d').drawImage(bmp, 0, 0, w, h);
  bmp.close?.();
  const blob = await new Promise((res) => c.toBlob(res, 'image/webp', q));
  if (!blob || blob.type !== 'image/webp') throw new Error('Tu navegador no puede convertir fotos a WebP.');
  return { blob, w, h };
}

async function subirFoto(file) {
  let full = await resize(file, 1400, 0.82);
  if (full.blob.size > 690 * 1024) full = await resize(file, 1200, 0.72);
  const thumb = await resize(file, 640, 0.78);
  const fd = new FormData();
  fd.append('full', full.blob, 'f.webp'); fd.append('thumb', thumb.blob, 't.webp');
  fd.append('w', full.w); fd.append('h', full.h);
  return (await api('/api/admin/media', { method: 'POST', body: fd })).photo;
}

/** El contenido que trae la web hoy, listo para pasarlo al panel. */
function contenidoActual() {
  const items = [];
  for (const p of TIENDA.productos) {
    const { id, oculto, ...data } = p;
    items.push({ kind: 'producto', id, hidden: !!oculto, data, photos: (FOTOS[id] || []).map(([f, w, h]) => ({ src: `/tienda/${f}`, chica: `/tienda/${f.replace(/\.webp$/, '-chica.webp')}`, w, h })) });
  }
  const used = new Set();
  for (const g of GALLERY) {
    const s = SIZES[g.foto]; if (!s) continue;
    let id = slugify(g.foto.replace(/\.webp$/, '')) || 'trabajo'; for (let n = 2; used.has(id); n++) id = `${id}-${n}`; used.add(id);
    const ph = { src: `/galeria/${g.foto}`, chica: `/galeria/${g.foto.replace(/\.webp$/, '-chica.webp')}`, w: s[0], h: s[1] };
    if (g.video) ph.video = `/galeria/${g.video}`;
    const { foto, video, ...data } = g;
    items.push({ kind: 'trabajo', id, hidden: false, data, photos: [ph] });
  }
  return { meta: { plazo: TIENDA.plazo, actualizado: TIENDA.actualizado }, items };
}

const field = (label, name, val = '', extra = '') => `<label class="field"><span>${label}</span><input name="${name}" value="${esc(val)}" ${extra}></label>`;
const area = (label, name, val = '', rows = 3) => `<label class="field"><span>${label}</span><textarea name="${name}" rows="${rows}">${esc(val)}</textarea></label>`;

export function mountCatalogo(root) {
  const S = { tab: 'producto', items: [], meta: {}, seeded: false, editing: null, draft: null, busy: false, confirm: '' };
  const ac = new AbortController(); const on = (t, fn) => root.addEventListener(t, fn, { signal: ac.signal });

  const cover = (it) => { const f = it.fotos?.[0]; return f ? `<img src="${esc(f.chica)}" alt="" loading="lazy">` : '<span class="ac-nofoto">Sin foto</span>'; };
  const title = (it) => it.nombre || it.titulo || it.id;
  const list = () => S.items.filter((i) => i.kind === S.tab);

  function loginView(msg = '') {
    root.innerHTML = `<form class="admin-login" id="ac-login"><h1>Panel</h1><p class="muted">Ingresá la contraseña de administración.</p>
      <input type="password" name="pw" autocomplete="current-password" placeholder="Contraseña" required autofocus>
      ${msg ? `<p class="form-error">${esc(msg)}</p>` : ''}<button class="btn btn-primary" type="submit">Entrar</button></form>`;
  }

  async function load() {
    try {
      const d = await api('/api/admin/catalogo');
      Object.assign(S, { items: d.items, meta: d.meta, seeded: d.seeded });
      draw();
    } catch (e) {
      if (e.status === 401) loginView(); else root.innerHTML = `<p class="empty">${esc(e.message)}</p>`;
    }
  }

  function draw() { S.editing ? drawEditor() : drawList(); }

  function drawList() {
    const rows = list();
    root.innerHTML = `
      <div class="admin-top"><div class="admin-title"><h1>Contenido</h1></div>
        <div class="admin-top-actions"><a class="btn btn-sm" href="/" target="_blank" rel="noopener">Ver la web</a><button class="btn btn-sm" data-a="logout">Salir</button></div></div>
      ${S.seeded ? '' : `<div class="admin-panel"><b>Todavía no pasaste el contenido de la web al panel.</b>
        <p class="muted">Mientras no lo hagas, la web sigue mostrando lo que tiene en sus archivos. Al importar, vas a poder editar, ordenar, ocultar y borrar todo desde acá.</p>
        <button class="btn btn-primary" data-a="importar">Importar contenido actual</button></div>`}
      <div class="seg ac-tabs" role="tablist"><button data-tab="producto" aria-pressed="${S.tab === 'producto'}">Tienda</button><button data-tab="trabajo" aria-pressed="${S.tab === 'trabajo'}">Nuestros trabajos</button></div>
      ${S.tab === 'producto' ? `<div class="admin-panel ac-ajustes"><form id="ac-ajustes" class="ac-row">
        ${field('Plazo de entrega general', 'plazo', S.meta.plazo)}${field('Precios actualizados', 'actualizado', S.meta.actualizado)}
        <button class="btn btn-sm" type="submit">Guardar</button></form></div>` : ''}
      <div class="admin-panel"><div class="admin-panel-head"><h2>${S.tab === 'producto' ? 'Productos' : 'Trabajos'} (${rows.length})</h2>
        <button class="btn btn-primary btn-sm" data-a="nuevo">${icon.plus} Agregar</button></div>
        <div class="ac-list">${rows.map((it, i) => `
          <div class="ac-item${it.hidden ? ' is-hidden' : ''}" data-id="${esc(it.id)}">
            <div class="ac-cover">${cover(it)}${it.fotos?.length > 1 ? `<span class="gal-multi">${it.fotos.length}</span>` : ''}</div>
            <div class="ac-info"><b>${esc(title(it))}</b>
              <small>${it.kind === 'producto' ? (it.precio ? '$' + Number(it.precio).toLocaleString('es-AR') : 'Sin precio') : esc(it.categoria || '')}${it.hidden ? ' · <span class="ac-badge">Oculto</span>' : ''}</small></div>
            <div class="ac-actions">
              <button class="btn btn-sm btn-ghost" data-a="up" ${i === 0 ? 'disabled' : ''} aria-label="Subir">↑</button>
              <button class="btn btn-sm btn-ghost" data-a="down" ${i === rows.length - 1 ? 'disabled' : ''} aria-label="Bajar">↓</button>
              <button class="btn btn-sm" data-a="edit">Editar</button>
              <button class="btn btn-sm" data-a="toggle">${it.hidden ? 'Mostrar' : 'Ocultar'}</button>
              <button class="btn btn-sm ${S.confirm === it.id ? 'btn-primary' : ''}" data-a="del">${S.confirm === it.id ? '¿Seguro? Borrar' : 'Eliminar'}</button>
            </div></div>`).join('') || '<p class="empty">No hay nada todavía.</p>'}</div></div>`;
  }

  function drawEditor() {
    const d = S.draft, prod = d.kind === 'producto';
    const cats = prod ? TIENDA.categorias : CATEGORIAS;
    root.innerHTML = `
      <div class="admin-top"><div class="admin-title"><button class="btn btn-sm" data-a="back">← Volver</button><h1>${d.isNew ? 'Nuevo' : 'Editar'} ${prod ? 'producto' : 'trabajo'}</h1></div>
        <div class="admin-top-actions"><button class="btn btn-primary" data-a="save" ${S.busy ? 'disabled' : ''}>Guardar</button></div></div>
      <div class="admin-panel"><div class="admin-panel-head"><h2>Fotos (${d.fotos.length})</h2>
        <label class="btn btn-sm"><input type="file" id="ac-file" accept="image/*" multiple hidden>${icon.plus} Subir fotos</label></div>
        <p class="muted">La primera es la portada. Se achican solas antes de subirse.${prod ? '' : ' Los videos no se pueden subir desde acá.'}</p>
        <div class="ac-fotos">${d.fotos.map((f, i) => `<div class="ac-foto" data-i="${i}"><img src="${esc(f.chica)}" alt="">${f.video ? '<span class="ac-badge">Video</span>' : ''}${i === 0 ? '<span class="ac-badge ac-portada">Portada</span>' : ''}
          <div class="ac-fotos-act"><button data-a="f-left" ${i === 0 ? 'disabled' : ''} aria-label="Mover a la izquierda">←</button><button data-a="f-right" ${i === d.fotos.length - 1 ? 'disabled' : ''} aria-label="Mover a la derecha">→</button>${i ? '<button data-a="f-cover">Portada</button>' : ''}<button data-a="f-del" aria-label="Quitar">×</button></div></div>`).join('') || '<p class="empty">Sin fotos.</p>'}</div>
        <p class="muted" id="ac-prog"></p></div>
      <form class="admin-panel ac-form" id="ac-form" autocomplete="off">
        ${prod ? `${field('Nombre', 'nombre', d.nombre, 'required maxlength="80"')}
          <label class="field"><span>Categoría</span><select name="categoria">${cats.map((c) => `<option value="${c.id}" ${c.id === d.categoria ? 'selected' : ''}>${esc(c.titulo)}</option>`).join('')}</select></label>
          <div class="ac-row">${field('Precio (pesos, vacío = «Consultá»)', 'precio', d.precio ?? '', 'inputmode="numeric"')}${field('Plazo propio (opcional)', 'plazo', d.plazo)}</div>
          <div class="ac-row">${field('Precio mayorista desde (unidades)', 'mayorDesde', d.mayor?.desde ?? '', 'inputmode="numeric"')}${field('Precio por unidad', 'mayorPrecio', d.mayor?.precio ?? '', 'inputmode="numeric"')}</div>
          ${area('Descripción', 'descripcion', d.descripcion)}${area('Detalles (uno por línea)', 'detalles', (d.detalles || []).join('\n'), 5)}${field('Colores (separados por coma)', 'colores', (d.colores || []).join(', '))}
          <label class="switch"><span>Mostrar en el inicio</span><input type="checkbox" name="destacado" ${d.destacado ? 'checked' : ''}></label>`
        : `${field('Título', 'titulo', d.titulo, 'required maxlength="120"')}
          <label class="field"><span>Categoría</span><select name="categoria">${cats.map((c) => `<option value="${c.id}" ${c.id === d.categoria ? 'selected' : ''}>${esc(c.titulo)}</option>`).join('')}</select></label>
          ${area('Descripción (se ve debajo de la foto)', 'descripcion', d.descripcion)}${field('Texto alternativo de la foto (para Google y lectores)', 'alt', d.alt)}
          <div class="ac-row">${field('Id del producto de la tienda (botón «Ver en la tienda»)', 'producto', d.producto)}${field('Id de diseño del editor (botón «Diseñá el tuyo»)', 'diseno', d.diseno)}</div>
          <div class="ac-row">${field('Fecha', 'fecha', d.fecha, 'type="date"')}${field('Autor', 'autor', d.autor)}</div>
          <div class="ac-row">${field('Imprimió', 'imprimio', d.imprimio)}${field('Enlace', 'enlace', d.enlace, 'type="url"')}</div>`}
        <label class="switch"><span>Oculto (no se ve en la web)</span><input type="checkbox" name="hidden" ${d.hidden ? 'checked' : ''}></label>
      </form>`;
  }

  const num = (v) => { const n = Math.round(Number(String(v).replace(/[^\d.]/g, ''))); return n > 0 ? n : null; };
  function readForm() {
    const f = new FormData(root.querySelector('#ac-form')), g = (k) => String(f.get(k) ?? '').trim();
    const d = S.draft;
    d.hidden = f.has('hidden');
    if (d.kind === 'producto') {
      Object.assign(d, { nombre: g('nombre'), categoria: g('categoria'), precio: num(g('precio')), plazo: g('plazo'), descripcion: g('descripcion'),
        detalles: g('detalles').split('\n').map((s) => s.trim()).filter(Boolean), colores: g('colores').split(',').map((s) => s.trim()).filter(Boolean), destacado: f.has('destacado') });
      d.mayor = num(g('mayorDesde')) && num(g('mayorPrecio')) ? { desde: num(g('mayorDesde')), precio: num(g('mayorPrecio')) } : null;
    } else Object.assign(d, Object.fromEntries(['titulo', 'categoria', 'descripcion', 'alt', 'producto', 'diseno', 'fecha', 'autor', 'imprimio', 'enlace'].map((k) => [k, g(k)])));
  }

  const dataOf = (d) => d.kind === 'producto'
    ? { nombre: d.nombre, categoria: d.categoria, precio: d.precio, descripcion: d.descripcion, detalles: d.detalles, colores: d.colores, plazo: d.plazo, destacado: d.destacado, mayor: d.mayor }
    : Object.fromEntries(['titulo', 'categoria', 'descripcion', 'alt', 'producto', 'diseno', 'fecha', 'autor', 'imprimio', 'enlace'].map((k) => [k, d[k]]));

  async function guard(fn) { try { await fn(); } catch (e) { if (e.status === 401) { loginView('La sesión venció. Entrá de nuevo.'); } else toast(e.message, 'error'); } }

  async function reorder(id, dir) {
    const rows = list(), i = rows.findIndex((x) => x.id === id), j = i + dir;
    if (j < 0 || j >= rows.length) return;
    [rows[i], rows[j]] = [rows[j], rows[i]];
    const others = S.items.filter((x) => x.kind !== S.tab);
    S.items = S.tab === 'producto' ? [...rows, ...others] : [...others, ...rows]; drawList();
    await guard(() => api('/api/admin/catalogo/orden', { json: { kind: S.tab, ids: rows.map((x) => x.id) } }));
  }

  on('submit', async (e) => {
    e.preventDefault();
    if (e.target.id === 'ac-login') {
      const pw = new FormData(e.target).get('pw');
      try { await api('/api/admin/login', { json: { password: pw, contrasena: pw } }); await load(); } catch (err) { loginView(err.message); }
    } else if (e.target.id === 'ac-ajustes') {
      const f = new FormData(e.target);
      await guard(async () => { await api('/api/admin/catalogo/ajustes', { json: { plazo: f.get('plazo'), actualizado: f.get('actualizado') } }); S.meta = { plazo: f.get('plazo'), actualizado: f.get('actualizado') }; toast('Guardado', 'success'); });
    }
  });

  on('change', async (e) => {
    if (e.target.id !== 'ac-file') return;
    const files = [...e.target.files]; e.target.value = '';
    readForm();
    const prog = root.querySelector('#ac-prog'); S.busy = true;
    for (let n = 0; n < files.length; n++) {
      if (S.draft.fotos.length >= 30) { toast('Máximo 30 fotos por tarjeta.', 'error'); break; }
      if (prog) prog.textContent = `Subiendo ${n + 1} de ${files.length}…`;
      try { S.draft.fotos.push(await subirFoto(files[n])); } catch (err) { toast(`${files[n].name}: ${err.message}`, 'error'); if (err.status === 401) break; }
    }
    S.busy = false; drawEditor();
  });

  on('click', async (e) => {
    const tab = e.target.closest('[data-tab]'); if (tab) { S.tab = tab.dataset.tab; S.confirm = ''; return drawList(); }
    const b = e.target.closest('[data-a]'); if (!b) return;
    const a = b.dataset.a, id = b.closest('[data-id]')?.dataset.id, idx = Number(b.closest('[data-i]')?.dataset.i);
    const it = S.items.find((x) => x.id === id);
    if (a === 'logout') { await api('/api/admin/login', { method: 'DELETE' }).catch(() => {}); loginView(); }
    else if (a === 'importar') guard(async () => { b.disabled = true; const r = await api('/api/admin/catalogo/importar', { json: contenidoActual() }); toast(`Se importaron ${r.imported} tarjetas.`, 'success'); await load(); });
    else if (a === 'nuevo') { S.draft = { kind: S.tab, isNew: true, fotos: [], hidden: false, categoria: (S.tab === 'producto' ? TIENDA.categorias : CATEGORIAS)[0].id }; S.editing = true; draw(); window.scrollTo(0, 0); }
    else if (a === 'edit' && it) { S.draft = JSON.parse(JSON.stringify(it)); S.draft.fotos ||= []; S.editing = it.id; draw(); window.scrollTo(0, 0); }
    else if (a === 'back') { S.editing = null; S.draft = null; drawList(); }
    else if (a === 'up' || a === 'down') reorder(id, a === 'up' ? -1 : 1);
    else if (a === 'toggle' && it) guard(async () => { await api(`/api/admin/catalogo/${encodeURIComponent(id)}`, { method: 'PUT', json: { data: dataOf(it), photos: it.fotos, hidden: !it.hidden } }); it.hidden = !it.hidden; drawList(); });
    else if (a === 'del' && it) {
      if (S.confirm !== id) { S.confirm = id; drawList(); return; }
      guard(async () => { await api(`/api/admin/catalogo/${encodeURIComponent(id)}`, { method: 'DELETE' }); S.items = S.items.filter((x) => x.id !== id); S.confirm = ''; drawList(); toast('Eliminado', 'success'); });
    }
    else if (a === 'f-del') { readForm(); S.draft.fotos.splice(idx, 1); drawEditor(); }
    else if (a === 'f-cover') { readForm(); S.draft.fotos.unshift(...S.draft.fotos.splice(idx, 1)); drawEditor(); }
    else if (a === 'f-left' || a === 'f-right') { readForm(); const j = idx + (a === 'f-left' ? -1 : 1), p = S.draft.fotos; [p[idx], p[j]] = [p[j], p[idx]]; drawEditor(); }
    else if (a === 'save') {
      readForm(); const d = S.draft;
      if (!(d.nombre || d.titulo)) return toast('Falta el nombre o el título.', 'error');
      guard(async () => {
        S.busy = true; b.disabled = true;
        try {
          const body = { kind: d.kind, data: dataOf(d), photos: d.fotos, hidden: d.hidden };
          if (d.isNew) await api('/api/admin/catalogo', { json: body });
          else await api(`/api/admin/catalogo/${encodeURIComponent(S.editing)}`, { method: 'PUT', json: body });
        } finally { S.busy = false; }
        toast('Guardado', 'success'); S.editing = null; S.draft = null; await load();
      });
    }
  });

  load();
  return () => ac.abort();
}
