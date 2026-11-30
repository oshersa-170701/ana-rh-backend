-- Planes por administrador y supervisores bajo su mando (ANA RH).
--   docker exec -i ana_db_container sh -c 'mysql -uroot -p"$MYSQL_ROOT_PASSWORD" ana_rh_db' < database/migrations/2026-11-30_planes_y_jefes.sql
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

-- Plan del administrador: BASICO (Escenario 2) o INTEGRAL (Escenario 3); lo asigna el superadmin
CALL ana_agregar_columna('empleados', 'plan', 'varchar(12) DEFAULT NULL');
-- Tope de colaboradores activos por sucursal para las empresas del administrador
CALL ana_agregar_columna('empleados', 'limite_empleados', 'int DEFAULT NULL');

DROP PROCEDURE IF EXISTS ana_agregar_columna;

-- Los administradores que ya existen quedan con el plan integral (no pierden funciones)
UPDATE `empleados` SET `plan` = 'INTEGRAL', `limite_empleados` = 25
WHERE `tipo_acceso` = 'ADMINISTRADOR' AND `plan` IS NULL;

-- Administradores a cargo de cada supervisor (nunca se borran: se inactivan)
CREATE TABLE IF NOT EXISTS `supervisor_jefes` (
  `id` varchar(36) NOT NULL,
  `supervisor_id` varchar(36) NOT NULL,
  `admin_id` varchar(36) NOT NULL,
  `creado_por` varchar(36) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `inactivado_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `supervisor_jefes_supervisor` (`supervisor_id`),
  KEY `supervisor_jefes_admin` (`admin_id`),
  CONSTRAINT `fk_supervisor_jefes_supervisor` FOREIGN KEY (`supervisor_id`) REFERENCES `empleados` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_supervisor_jefes_admin` FOREIGN KEY (`admin_id`) REFERENCES `empleados` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Supervisores existentes: quedan a cargo de los administradores que tienen sus mismas empresas
INSERT INTO `supervisor_jefes` (`id`, `supervisor_id`, `admin_id`)
SELECT UUID(), s.id, a.id
FROM `empleados` s
JOIN `supervisor_alcances` sa ON sa.empleado_id = s.id AND sa.inactivado_at IS NULL
JOIN `supervisor_alcances` aa ON aa.tenant_id = sa.tenant_id AND aa.inactivado_at IS NULL
JOIN `empleados` a ON a.id = aa.empleado_id AND a.tipo_acceso = 'ADMINISTRADOR'
WHERE s.tipo_acceso = 'SUPERVISOR'
  AND NOT EXISTS (SELECT 1 FROM `supervisor_jefes` j WHERE j.supervisor_id = s.id)
GROUP BY s.id, a.id;
