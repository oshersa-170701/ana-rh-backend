-- Un supervisor puede supervisar varias empresas y/o sucursales (ANA RH).
--   docker exec -i ana_db_container sh -c 'mysql -uroot -p"$MYSQL_ROOT_PASSWORD" ana_rh_db' < database/migrations/2026-11-30_supervisor_varios_alcances.sql
-- Idempotente. Cada fila es "toda la empresa" (sucursal_id NULL) o "una sucursal".
-- Nunca se borran filas: al cambiar el alcance, las anteriores se inactivan.

CREATE TABLE IF NOT EXISTS `supervisor_alcances` (
  `id` varchar(36) NOT NULL,
  `empleado_id` varchar(36) NOT NULL,
  `tenant_id` varchar(36) NOT NULL,
  -- NULL = todas las sucursales de la empresa
  `sucursal_id` varchar(36) DEFAULT NULL,
  `creado_por` varchar(36) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `inactivado_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `supervisor_alcances_empleado` (`empleado_id`),
  CONSTRAINT `fk_supervisor_alcances_empleado` FOREIGN KEY (`empleado_id`) REFERENCES `empleados` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_supervisor_alcances_empresa` FOREIGN KEY (`tenant_id`) REFERENCES `empresas` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_supervisor_alcances_sucursal` FOREIGN KEY (`sucursal_id`) REFERENCES `sucursales` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Los supervisores actuales conservan su alcance (su sucursal o toda su empresa)
INSERT INTO `supervisor_alcances` (`id`, `empleado_id`, `tenant_id`, `sucursal_id`)
SELECT UUID(), e.id, e.tenant_id,
       CASE WHEN e.alcance_supervisor = 'EMPRESA' THEN NULL ELSE e.sucursal_id END
FROM `empleados` e
WHERE e.user IS NOT NULL
  AND e.tenant_id IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM `supervisor_alcances` a WHERE a.empleado_id = e.id);
