-- Nómina calculada desde el resumen diario (ANA RH)
-- Nuevas columnas del desglose por empleado. Se aplica a mano (synchronize:false):
--   docker exec -i ana_db_container sh -c 'mysql -uroot -p"$MYSQL_ROOT_PASSWORD" ana_rh_db' < database/migrations/2026-11-29_nomina_desde_resumen.sql

SET @existe := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'nominas_detalles' AND COLUMN_NAME = 'dias_vacaciones'
);
SET @sql := IF(@existe = 0,
  'ALTER TABLE `nominas_detalles`
     ADD COLUMN `dias_vacaciones` int NOT NULL DEFAULT 0 AFTER `dias_asistidos`,
     ADD COLUMN `dias_permiso` int NOT NULL DEFAULT 0 AFTER `dias_vacaciones`,
     ADD COLUMN `dias_sin_salida` int NOT NULL DEFAULT 0 AFTER `faltas`,
     ADD COLUMN `retardos` int NOT NULL DEFAULT 0 AFTER `dias_sin_salida`,
     ADD COLUMN `minutos_retardo` int NOT NULL DEFAULT 0 AFTER `retardos`',
  'SELECT ''columnas de nómina ya existen''');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;
