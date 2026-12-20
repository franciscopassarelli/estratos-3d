# Panel de contenido (tienda y Nuestros trabajos)

Desde `/admin` cargás, editás, ordenás, ocultás y borrás las tarjetas de la **Tienda** y de **Nuestros trabajos**, cada una con **varias fotos**. Las fotos y los textos se guardan en la base D1 que ya tenés; no hace falta tocar archivos ni hacer push para cambiar contenido.

## Puesta en marcha (una sola vez)

1. En Cloudflare → **Workers & Pages → D1 →** tu base → **Console**, pegá y ejecutá el contenido de `migrations/0002_catalogo.sql`.
   (Opcional: `migrations/0003_quitar_sorteos.sql` borra las tablas viejas de los sorteos.)
2. El binding `DB` y los secretos `ADMIN_PASSWORD` (12+ caracteres) y `SESSION_SECRET` (32+) ya existen; no se cambian.
3. Hacé el commit y el push. Cloudflare publica solo.
4. Entrá a `https://estratos3d.com/admin`, ingresá la contraseña y apretá **Importar contenido actual**. Eso pasa al panel todo lo que hoy está en `tienda.js` y `gallery.js` (con sus precios y descripciones). Se hace una sola vez.

Desde ahí, lo que ves en el panel es lo que muestra la web. Mientras no importes nada, la web sigue usando los archivos.

## Uso diario

- **Agregar**: botón *Agregar*, completás los datos y subís las fotos (podés elegir varias juntas). Se achican y convierten a WebP en tu navegador antes de subir.
- **Fotos**: la primera es la portada; podés moverlas, cambiar la portada o quitarlas.
- **Ordenar**: flechas ↑ ↓ en la lista. Lo nuevo se agrega arriba.
- **Ocultar / Eliminar**: *Ocultar* lo saca de la web sin perderlo; *Eliminar* (pide confirmación) lo borra con sus fotos.
- **Plazo y fecha de precios**: arriba de la lista de la Tienda.
- En los trabajos, «Id del producto» muestra el botón *Ver en la tienda* y «Id de diseño» el botón *Diseñá el tuyo*.

## Cosas para saber

- Los cambios se ven en la web en unos 20 segundos.
- Los videos de los trabajos no se pueden subir desde el panel (siguen siendo archivos de `public/galeria/`); los que ya existen se pueden editar, ocultar o borrar.
- Los productos nuevos funcionan en `/tienda/<id>`, pero no figuran en `sitemap.xml` ni tienen HTML prerenderizado hasta el próximo cambio de archivos. Lo borrado u oculto sigue en el HTML prerenderizado hasta el próximo deploy, aunque el navegador lo actualiza al cargar.
- Cada foto pesa menos de ~700 KB (más una miniatura); D1 aguanta cómodamente cientos de fotos.
- `tienda.js` y `gallery.js` quedan como respaldo y para el prerenderizado; después de importar ya no hace falta tocarlos.
