-- Tipo de acceso del empleado (ANA RH): SUPERVISOR o ADMINISTRADOR.
--   docker exec -i ana_db_container sh -c 'mysql -uroot -p"$MYSQL_ROOT_PASSWORD" ana_rh_db' < database/migrations/2026-11-30_tipo_acceso_empleado.sql
-- Idempotente. NULL = sin acceso al panel. Los alcances (empresas/sucursales)
-- viven en supervisor_alcances para ambos tipos; el administrador siempre
-- tiene empresas completas (sucursal_id NULL).

SET @existe := (SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'empleados' AND COLUMN_NAME = 'tipo_acceso');
SET @sql := IF(@existe = 0,
  'ALTER TABLE `empleados` ADD COLUMN `tipo_acceso` enum(''SUPERVISOR'',''ADMINISTRADOR'') DEFAULT NULL AFTER `password_hash`',
  'SELECT ''tipo_acceso ya existe''');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- Quien ya tiene usuario es supervisor
UPDATE `empleados` SET `tipo_acceso` = 'SUPERVISOR' WHERE `user` IS NOT NULL AND `tipo_acceso` IS NULL;
