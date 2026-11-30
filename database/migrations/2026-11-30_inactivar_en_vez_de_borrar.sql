-- ANA RH no elimina registros: se inactivan.
--   docker exec -i ana_db_container sh -c 'mysql -uroot -p"$MYSQL_ROOT_PASSWORD" ana_rh_db' < database/migrations/2026-11-30_inactivar_en_vez_de_borrar.sql
-- Idempotente: se puede correr varias veces.

DROP PROCEDURE IF EXISTS ana_agregar_columna;
DELIMITER //
CREATE PROCEDURE ana_agregar_columna(IN tabla VARCHAR(64), IN columna VARCHAR(64), IN definicion TEXT)
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = tabla AND COLUMN_NAME = columna
  ) THEN
    SET @sql := CONCAT('ALTER TABLE `', tabla, '` ADD COLUMN `', columna, '` ', definicion);
    PREPARE stmt FROM @sql;
    EXECUTE stmt;
    DEALLOCATE PREPARE stmt;
  END IF;
END //
DELIMITER ;

-- Catálogos con estado visible (se pueden reactivar)
CALL ana_agregar_columna('sucursales', 'activo', 'tinyint(1) NOT NULL DEFAULT 1');
CALL ana_agregar_columna('horarios', 'activo', 'tinyint(1) NOT NULL DEFAULT 1');
-- Acceso de supervisor suspendido sin perder su usuario
CALL ana_agregar_columna('empleados', 'acceso_activo', 'tinyint(1) NOT NULL DEFAULT 1');

-- Registros de operación: se marcan con la fecha en que se inactivaron y las
-- consultas los ignoran; quedan en la base para auditoría.
CALL ana_agregar_columna('asistencias', 'inactivado_at', 'timestamp NULL DEFAULT NULL');
CALL ana_agregar_columna('dias_inhabiles', 'inactivado_at', 'timestamp NULL DEFAULT NULL');
CALL ana_agregar_columna('excepciones_calendario', 'inactivado_at', 'timestamp NULL DEFAULT NULL');
CALL ana_agregar_columna('empleado_horarios', 'inactivado_at', 'timestamp NULL DEFAULT NULL');

DROP PROCEDURE IF EXISTS ana_agregar_columna;

-- Nóminas: en lugar de borrarlas se cancelan
ALTER TABLE `nominas`
  MODIFY COLUMN `estatus` enum('BORRADOR','TIMBRADA','PAGADA','CANCELADA') NOT NULL DEFAULT 'BORRADOR';
