-- Correcciones auditadas de asistencia (ANA RH)
-- Se aplica a mano (synchronize:false):
--   docker exec -i ana_db_container sh -c 'mysql -uroot -p"$MYSQL_ROOT_PASSWORD" ana_rh_db' < database/migrations/2026-11-29_correcciones_asistencia.sql

-- Bitácora: cada alta, cambio o baja manual de una checada queda registrada.
CREATE TABLE IF NOT EXISTS `asistencias_correcciones` (
  `id` varchar(36) NOT NULL,
  `tenant_id` varchar(36) NOT NULL,
  `empleado_id` varchar(36) NOT NULL,
  -- La checada afectada (sin FK: debe sobrevivir a una eliminación)
  `asistencia_id` varchar(36) NOT NULL,
  `fecha` date NOT NULL,
  `tipo_evento` enum('ENTRADA','INICIO_ALMUERZO','FIN_ALMUERZO','SALIDA') NOT NULL,
  `accion` enum('CREAR','EDITAR','ELIMINAR') NOT NULL,
  `hora_anterior` time DEFAULT NULL,
  `hora_nueva` time DEFAULT NULL,
  `motivo` text NOT NULL,
  -- Usuario que corrigió: id de empleados (supervisor) o de usuarios (superadmin)
  `realizado_por` varchar(36) NOT NULL,
  `realizado_por_rol` varchar(20) NOT NULL,
  `realizado_por_nombre` varchar(150) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `correcciones_empleado_fecha` (`empleado_id`, `fecha`),
  KEY `correcciones_tenant` (`tenant_id`),
  CONSTRAINT `fk_correcciones_empleado` FOREIGN KEY (`empleado_id`) REFERENCES `empleados` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_correcciones_empresa` FOREIGN KEY (`tenant_id`) REFERENCES `empresas` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Marca visible en la propia checada
SET @existe := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'asistencias' AND COLUMN_NAME = 'motivo_correccion'
);
SET @sql := IF(@existe = 0,
  'ALTER TABLE `asistencias`
     ADD COLUMN `registrado_por` varchar(36) DEFAULT NULL,
     ADD COLUMN `motivo_correccion` text DEFAULT NULL',
  'SELECT ''columnas de corrección ya existen''');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;
