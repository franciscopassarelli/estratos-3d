-- OPCIONAL: borra las tablas de los sorteos, que ya no existen en la web.
-- Ejecutalo solo si no necesitás conservar la lista de inscriptos (exportala antes desde /admin si la querés).
DROP TABLE IF EXISTS draws;
DROP TABLE IF EXISTS promo_state;
DROP TABLE IF EXISTS participants;
