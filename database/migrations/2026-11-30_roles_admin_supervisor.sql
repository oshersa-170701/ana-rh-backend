-- Roles: superadmin, administrador (varias empresas) y supervisor (ANA RH)
--   docker exec -i ana_db_container sh -c 'mysql -uroot -p"$MYSQL_ROOT_PASSWORD" ana_rh_db' < database/migrations/2026-11-30_roles_admin_supervisor.sql
-- Idempotente: se puede correr varias veces.

-- usuarios.rol: 'superadmin' | 'admin_empresa' (los existentes quedan como superadmin)
SET @existe := (SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'usuarios' AND COLUMN_NAME = 'rol');
SET @sql := IF(@existe = 0,
  'ALTER TABLE `usuarios`
     ADD COLUMN `rol` varchar(20) NOT NULL DEFAULT ''superadmin'' AFTER `password_hash`,
     ADD COLUMN `nombre` varchar(150) DEFAULT NULL AFTER `rol`,
     ADD COLUMN `activo` tinyint(1) NOT NULL DEFAULT 1 AFTER `nombre`',
  'SELECT ''usuarios.rol ya existe''');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- Empresas que administra cada administrador
CREATE TABLE IF NOT EXISTS `usuarios_empresas` (
  `usuario_id` varchar(36) NOT NULL,
  `tenant_id` varchar(36) NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`usuario_id`, `tenant_id`),
  KEY `usuarios_empresas_tenant` (`tenant_id`),
  CONSTRAINT `fk_usuarios_empresas_usuario` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_usuarios_empresas_empresa` FOREIGN KEY (`tenant_id`) REFERENCES `empresas` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Alcance del supervisor: 'SUCURSAL' (solo la suya) o 'EMPRESA' (todas las de su empresa)
SET @existe := (SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'empleados' AND COLUMN_NAME = 'alcance_supervisor');
SET @sql := IF(@existe = 0,
  'ALTER TABLE `empleados` ADD COLUMN `alcance_supervisor` varchar(10) NOT NULL DEFAULT ''SUCURSAL''',
  'SELECT ''alcance_supervisor ya existe''');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- Incidencias aprobadas por un administrador (cuenta de usuarios, no empleado)
SET @existe := (SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'incidencias' AND COLUMN_NAME = 'aprobado_por_usuario');
SET @sql := IF(@existe = 0,
  'ALTER TABLE `incidencias`
     ADD COLUMN `aprobado_por_usuario` varchar(36) DEFAULT NULL AFTER `aprobado_por`,
     ADD KEY `incidencias_aprobador_usuario` (`aprobado_por_usuario`),
     ADD CONSTRAINT `fk_incidencias_aprobador_usuario` FOREIGN KEY (`aprobado_por_usuario`) REFERENCES `usuarios` (`id`) ON DELETE SET NULL',
  'SELECT ''aprobado_por_usuario ya existe''');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;
