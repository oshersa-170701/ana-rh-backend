-- Módulo de horarios (ANA RH)
-- Plantillas de horario por sucursal y asignación por empleado.
-- El proyecto usa synchronize:false, así que este script se aplica a mano:
--   docker exec -i ana_db_container sh -c 'mysql -uroot -p"$MYSQL_ROOT_PASSWORD" ana_rh_db' < database/migrations/2026-11-29_horarios.sql

CREATE TABLE IF NOT EXISTS `horarios` (
  `id` varchar(36) NOT NULL,
  `tenant_id` varchar(36) NOT NULL,
  `sucursal_id` varchar(36) NOT NULL,
  `nombre` varchar(100) NOT NULL,
  `hora_entrada` time NOT NULL,
  `hora_salida` time NOT NULL,
  `hora_inicio_comida` time DEFAULT NULL,
  `hora_fin_comida` time DEFAULT NULL,
  -- Días ISO separados por coma: 1 = lunes … 7 = domingo
  `dias_laborales` varchar(20) NOT NULL DEFAULT '1,2,3,4,5',
  -- Minutos de gracia antes de considerar retardo
  `tolerancia_min` smallint NOT NULL DEFAULT 10,
  -- Minutos antes de cada hora programada en que se habilita el botón del kiosco
  `anticipacion_min` smallint NOT NULL DEFAULT 30,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `horarios_tenant_id` (`tenant_id`),
  KEY `horarios_sucursal_id` (`sucursal_id`),
  CONSTRAINT `fk_horarios_empresa` FOREIGN KEY (`tenant_id`) REFERENCES `empresas` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_horarios_sucursal` FOREIGN KEY (`sucursal_id`) REFERENCES `sucursales` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Asignación: un horario vigente por empleado (al borrar el horario queda sin asignar)
SET @existe := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'empleados' AND COLUMN_NAME = 'horario_id'
);
SET @sql := IF(@existe = 0,
  'ALTER TABLE `empleados`
     ADD COLUMN `horario_id` varchar(36) DEFAULT NULL,
     ADD KEY `empleados_horario_id` (`horario_id`),
     ADD CONSTRAINT `fk_empleados_horario` FOREIGN KEY (`horario_id`) REFERENCES `horarios` (`id`) ON DELETE SET NULL',
  'SELECT ''horario_id ya existe''');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;
