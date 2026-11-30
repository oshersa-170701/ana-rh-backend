-- Salidas anticipadas y horas extra automáticas (ANA RH).
--   docker exec -i ana_db_container sh -c 'mysql -uroot -p"$MYSQL_ROOT_PASSWORD" ana_rh_db' < database/migrations/2026-11-30_salidas_horas_extra.sql
-- Idempotente.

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

-- Minutos después de la hora de salida a partir de los cuales se detecta tiempo extra
CALL ana_agregar_columna('horarios', 'minutos_minimos_extra', 'smallint NOT NULL DEFAULT 30');

-- MANUAL = capturada por el supervisor; AUTOMATICA = detectada por la checada de salida y aprobada/rechazada
CALL ana_agregar_columna('incidencias', 'origen', 'varchar(12) NOT NULL DEFAULT ''MANUAL''');

-- Prenómina: salidas anticipadas (informativas) y horas extra dobles/triples (LFT arts. 67 y 68)
CALL ana_agregar_columna('nominas_detalles', 'salidas_anticipadas', 'int NOT NULL DEFAULT 0');
CALL ana_agregar_columna('nominas_detalles', 'minutos_salida_anticipada', 'int NOT NULL DEFAULT 0');
CALL ana_agregar_columna('nominas_detalles', 'horas_extra_dobles', 'decimal(6,2) NOT NULL DEFAULT 0');
CALL ana_agregar_columna('nominas_detalles', 'horas_extra_triples', 'decimal(6,2) NOT NULL DEFAULT 0');
CALL ana_agregar_columna('nominas_detalles', 'horas_extra_por_aprobar', 'decimal(6,2) NOT NULL DEFAULT 0');

DROP PROCEDURE IF EXISTS ana_agregar_columna;
