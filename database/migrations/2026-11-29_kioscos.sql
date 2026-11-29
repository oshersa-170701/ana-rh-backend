-- Kioscos (tabletas de checado) por sucursal (ANA RH)
-- Cada kiosco se activa con un código que solo se guarda como hash SHA-256.
--   docker exec -i ana_db_container sh -c 'mysql -uroot -p"$MYSQL_ROOT_PASSWORD" ana_rh_db' < database/migrations/2026-11-29_kioscos.sql

CREATE TABLE IF NOT EXISTS `kioscos` (
  `id` varchar(36) NOT NULL,
  `tenant_id` varchar(36) NOT NULL,
  `sucursal_id` varchar(36) NOT NULL,
  `nombre` varchar(100) NOT NULL,
  -- SHA-256 (hex) del código de activación; el código en claro nunca se guarda
  `token_hash` char(64) NOT NULL,
  -- Últimos 4 caracteres del código, solo para identificarlo en pantalla
  `token_pista` varchar(4) NOT NULL,
  `creado_por` varchar(36) NOT NULL,
  -- El superadmin suspende el kiosco (p. ej. por falta de pago) sin invalidar su código
  `activo` tinyint(1) NOT NULL DEFAULT 1,
  `ultimo_uso` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `kioscos_token_hash` (`token_hash`),
  KEY `kioscos_sucursal` (`sucursal_id`),
  CONSTRAINT `fk_kioscos_empresa` FOREIGN KEY (`tenant_id`) REFERENCES `empresas` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_kioscos_sucursal` FOREIGN KEY (`sucursal_id`) REFERENCES `sucursales` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Para bases que ya tenían la tabla sin la columna activo
SET @existe := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'kioscos' AND COLUMN_NAME = 'activo'
);
SET @sql := IF(@existe = 0,
  'ALTER TABLE `kioscos` ADD COLUMN `activo` tinyint(1) NOT NULL DEFAULT 1 AFTER `creado_por`',
  'SELECT ''activo ya existe''');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Qué kiosco registró cada checada (null = captura manual o anterior a este cambio)
SET @existe := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'asistencias' AND COLUMN_NAME = 'kiosco_id'
);
SET @sql := IF(@existe = 0,
  'ALTER TABLE `asistencias`
     ADD COLUMN `kiosco_id` varchar(36) DEFAULT NULL,
     ADD KEY `asistencias_kiosco` (`kiosco_id`),
     ADD CONSTRAINT `fk_asistencias_kiosco` FOREIGN KEY (`kiosco_id`) REFERENCES `kioscos` (`id`) ON DELETE SET NULL',
  'SELECT ''kiosco_id ya existe''');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;
