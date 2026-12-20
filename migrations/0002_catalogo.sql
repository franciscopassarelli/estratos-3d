-- Catálogo editable desde el panel (/admin): productos de la tienda y «Nuestros trabajos», con sus fotos.
-- Se ejecuta una sola vez desde la consola de D1. Se puede volver a ejecutar sin problemas.

-- Cada tarjeta (un producto o un trabajo). `data` es un JSON con sus textos y `photos` un JSON con la lista de fotos.
CREATE TABLE IF NOT EXISTS catalog_items (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('producto', 'trabajo')),
  data TEXT NOT NULL DEFAULT '{}',
  photos TEXT NOT NULL DEFAULT '[]',
  position INTEGER NOT NULL DEFAULT 0,
  hidden INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);
CREATE INDEX IF NOT EXISTS idx_catalog_items_kind ON catalog_items (kind, position);

-- Fotos subidas desde el panel (ya achicadas por el navegador, en base64).
CREATE TABLE IF NOT EXISTS catalog_media (
  id TEXT PRIMARY KEY,
  w INTEGER NOT NULL,
  h INTEGER NOT NULL,
  full TEXT NOT NULL,
  thumb TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

-- Ajustes sueltos (plazo de entrega, fecha de actualización de precios, si ya se importó el contenido).
CREATE TABLE IF NOT EXISTS catalog_meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

-- Anti fuerza bruta del login del panel (ya existía si usaste los sorteos).
CREATE TABLE IF NOT EXISTS login_attempts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ip_hash TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);
