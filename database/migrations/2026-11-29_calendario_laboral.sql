-- Calendario laboral (ANA RH)
--  1. empleado_horarios: historial de asignaciones de horario (desde/hasta)
--  2. dias_inhabiles: festivos y cierres por empresa o sucursal
--  3. excepciones_calendario: descanso otorgado, reposición, turno especial y día extra por empleado
--  4. nominas_detalles: columnas para días pagados sin trabajar y días especiales
--   docker exec -i ana_db_container sh -c 'mysql -uroot -p"$MYSQL_ROOT_PASSWORD" ana_rh_db' < database/migrations/2026-11-29_calendario_laboral.sql

CREATE TABLE IF NOT EXISTS `empleado_horarios` (
  `id` varchar(36) NOT NULL,
  `empleado_id` varchar(36) NOT NULL,
  `horario_id` varchar(36) NOT NULL,
  `desde` date NOT NULL,
  -- NULL = vigente
  `hasta` date DEFAULT NULL,
  `creado_por` varchar(36) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `empleado_horarios_empleado` (`empleado_id`, `desde`),
  CONSTRAINT `fk_empleado_horarios_empleado` FOREIGN KEY (`empleado_id`) REFERENCES `empleados` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_empleado_horarios_horario` FOREIGN KEY (`horario_id`) REFERENCES `horarios` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Las asignaciones actuales pasan al historial (vigentes desde el alta del empleado)
INSERT INTO `empleado_horarios` (`id`, `empleado_id`, `horario_id`, `desde`)
SELECT UUID(), e.id, e.horario_id, DATE(COALESCE(e.created_at, NOW()))
FROM `empleados` e
WHERE e.horario_id IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM `empleado_horarios` eh WHERE eh.empleado_id = e.id);

CREATE TABLE IF NOT EXISTS `dias_inhabiles` (
  `id` varchar(36) NOT NULL,
  `tenant_id` varchar(36) NOT NULL,
  -- NULL = aplica a toda la empresa
  `sucursal_id` varchar(36) DEFAULT NULL,
  `fecha` date NOT NULL,
  `nombre` varchar(120) NOT NULL,
  `tipo` enum('FESTIVO','CIERRE') NOT NULL DEFAULT 'FESTIVO',
  -- Se paga el día aunque no se trabaje
  `se_paga` tinyint(1) NOT NULL DEFAULT 1,
  `creado_por` varchar(36) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `dias_inhabiles_tenant_fecha` (`tenant_id`, `fecha`),
  CONSTRAINT `fk_dias_inhabiles_empresa` FOREIGN KEY (`tenant_id`) REFERENCES `empresas` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_dias_inhabiles_sucursal` FOREIGN KEY (`sucursal_id`) REFERENCES `sucursales` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS `excepciones_calendario` (
  `id` varchar(36) NOT NULL,
  `tenant_id` varchar(36) NOT NULL,
  `empleado_id` varchar(36) NOT NULL,
  `fecha` date NOT NULL,
  `tipo` enum('DESCANSO','REPOSICION','TURNO_ESPECIAL','DIA_EXTRA') NOT NULL,
  -- Solo DESCANSO: si el día libre se paga
  `con_goce` tinyint(1) DEFAULT NULL,
  -- Horario a usar ese día (obligatorio en TURNO_ESPECIAL; opcional en REPOSICION y DIA_EXTRA)
  `horario_id` varchar(36) DEFAULT NULL,
  -- Solo REPOSICION: la falta que se repone
  `repone_fecha` date DEFAULT NULL,
  `motivo` text NOT NULL,
  `creado_por` varchar(36) NOT NULL,
  `creado_por_nombre` varchar(150) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `excepciones_empleado_fecha` (`empleado_id`, `fecha`),
  CONSTRAINT `fk_excepciones_empleado` FOREIGN KEY (`empleado_id`) REFERENCES `empleados` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_excepciones_empresa` FOREIGN KEY (`tenant_id`) REFERENCES `empresas` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_excepciones_horario` FOREIGN KEY (`horario_id`) REFERENCES `horarios` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

SET @existe := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'nominas_detalles' AND COLUMN_NAME = 'dias_pagados_sin_trabajar'
);
SET @sql := IF(@existe = 0,
  'ALTER TABLE `nominas_detalles`
     ADD COLUMN `dias_pagados_sin_trabajar` int NOT NULL DEFAULT 0 AFTER `dias_permiso`,
     ADD COLUMN `faltas_repuestas` int NOT NULL DEFAULT 0 AFTER `faltas`,
     ADD COLUMN `dias_extra` int NOT NULL DEFAULT 0 AFTER `faltas_repuestas`,
     ADD COLUMN `festivos_trabajados` int NOT NULL DEFAULT 0 AFTER `dias_extra`,
     ADD COLUMN `pago_dias_especiales` decimal(10,2) NOT NULL DEFAULT 0.00 AFTER `pago_horas_extra`',
  'SELECT ''columnas de calendario ya existen''');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;
