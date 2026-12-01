-- Módulo Planes (ANA RH): el superadmin crea los planes y se los asigna a cada sucursal.
--   docker exec -i ana_db_container sh -c 'mysql -uroot -p"$MYSQL_ROOT_PASSWORD" ana_rh_db' < database/migrations/2026-11-30_modulo_planes.sql
-- Idempotente. No crea planes: los da de alta el superadmin. Una sucursal sin
-- plan asignado no tiene restricciones.

CREATE TABLE IF NOT EXISTS `planes` (
  `id` varchar(36) NOT NULL,
  `nombre` varchar(100) NOT NULL,
  `descripcion` text DEFAULT NULL,
  -- Pago único por sucursal (configuración e implementación)
  `precio_configuracion` decimal(10,2) NOT NULL DEFAULT 0,
  -- Suscripción mensual por sucursal
  `precio_mensual` decimal(10,2) NOT NULL DEFAULT 0,
  -- Tope de colaboradores activos por sucursal
  `limite_empleados` int NOT NULL DEFAULT 25,
  -- {"incidencias":bool,"horasExtra":bool,"nomina":bool,"exportacion":bool,"calendario":bool,"kioscoSinConexion":bool}
  `funciones` json NOT NULL,
  `activo` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Plan de cada sucursal con su vigencia. Al cambiarlo, la asignación anterior
-- se inactiva (queda el historial).
CREATE TABLE IF NOT EXISTS `sucursal_planes` (
  `id` varchar(36) NOT NULL,
  `sucursal_id` varchar(36) NOT NULL,
  `plan_id` varchar(36) NOT NULL,
  `vigente_desde` date NOT NULL,
  -- NULL = sin vencimiento
  `vigente_hasta` date DEFAULT NULL,
  `notas` varchar(255) DEFAULT NULL,
  `creado_por` varchar(36) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `inactivado_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `sucursal_planes_sucursal` (`sucursal_id`),
  KEY `sucursal_planes_plan` (`plan_id`),
  CONSTRAINT `fk_sucursal_planes_sucursal` FOREIGN KEY (`sucursal_id`) REFERENCES `sucursales` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_sucursal_planes_plan` FOREIGN KEY (`plan_id`) REFERENCES `planes` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Los planes fijos por administrador quedan sin uso (el plan ahora es por sucursal)
UPDATE `empleados` SET `plan` = NULL, `limite_empleados` = NULL WHERE `plan` IS NOT NULL;
