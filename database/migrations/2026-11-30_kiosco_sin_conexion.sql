-- Kiosco sin conexión (ANA RH): las checadas capturadas sin internet se
-- sincronizan después sin duplicarse.
--   docker exec -i ana_db_container sh -c 'mysql -uroot -p"$MYSQL_ROOT_PASSWORD" ana_rh_db' < database/migrations/2026-11-30_kiosco_sin_conexion.sql
-- Idempotente.

-- Id que genera la tableta para cada checada: si se reenvía, no se duplica
SET @existe := (SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'asistencias' AND COLUMN_NAME = 'id_cliente');
SET @sql := IF(@existe = 0,
  'ALTER TABLE `asistencias`
     ADD COLUMN `id_cliente` varchar(36) DEFAULT NULL AFTER `kiosco_id`,
     ADD UNIQUE KEY `asistencias_id_cliente` (`id_cliente`)',
  'SELECT ''id_cliente ya existe''');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- 1 = se capturó sin internet (fecha/hora de la tableta) y se sincronizó después
SET @existe := (SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'asistencias' AND COLUMN_NAME = 'capturada_sin_conexion');
SET @sql := IF(@existe = 0,
  'ALTER TABLE `asistencias`
     ADD COLUMN `capturada_sin_conexion` tinyint(1) NOT NULL DEFAULT 0 AFTER `id_cliente`,
     ADD COLUMN `sincronizada_at` timestamp NULL DEFAULT NULL AFTER `capturada_sin_conexion`',
  'SELECT ''capturada_sin_conexion ya existe''');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;
