-- Datos de ejemplo: 10 empresas, 20 sucursales, 30 colaboradores, 5 administradores y 5 supervisores.
-- SOLO ENTORNO LOCAL. Generado; se puede volver a correr (no duplica: revisa RFC/CURP).
--   docker exec -i ana_db_container sh -c 'mysql -uroot -p"$MYSQL_ROOT_PASSWORD" --default-character-set=utf8mb4 ana_rh_db' < database/seeds/demo_roles.sql
--
-- Cuentas de prueba (contraseña de todas: DemoAnaRh2026):
--   demo.admin1  ADMINISTRADOR  2 empresas completas · plan INTEGRAL
--   demo.admin2  ADMINISTRADOR  2 empresas completas · plan INTEGRAL
--   demo.admin3  ADMINISTRADOR  2 empresas completas · plan BASICO
--   demo.admin4  ADMINISTRADOR  2 empresas completas · plan INTEGRAL
--   demo.admin5  ADMINISTRADOR  2 empresas completas · plan INTEGRAL
--   demo.sup1    SUPERVISOR     3 alcances (empresa completa + sucursal) · a cargo de demo.admin1, demo.admin2
--   demo.sup2    SUPERVISOR     2 alcances (empresa completa + sucursal) · a cargo de demo.admin2
--   demo.sup3    SUPERVISOR     2 alcances (empresa completa + sucursal) · a cargo de demo.admin3
--   demo.sup4    SUPERVISOR     2 alcances (empresa completa + sucursal) · a cargo de demo.admin4
--   demo.sup5    SUPERVISOR     2 alcances (empresa completa + sucursal) · a cargo de demo.admin5
-- Las empresas tienen RFC que empieza con DEMO; los empleados, CURP que empieza con DEM.

SET NAMES utf8mb4;

INSERT INTO empresas (id, nombre, rfc, estatus)
SELECT '20390c4f-287d-4ae6-a2a3-5bafcc4f44bf', 'Abarrotes La Esperanza', 'DEMO260101A01', 1 FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM empresas WHERE rfc = 'DEMO260101A01');
INSERT INTO sucursales (id, tenant_id, nombre, direccion, activo)
SELECT '3067d954-7e8f-42ef-8925-f0eb97761fc7', (SELECT id FROM empresas WHERE rfc = 'DEMO260101A01'), 'Centro', 'Av. Centro #100', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260101A01' AND su.nombre = 'Centro');
INSERT INTO sucursales (id, tenant_id, nombre, direccion, activo)
SELECT '4fdcb585-acbe-43bb-947a-dff8d3c3ee78', (SELECT id FROM empresas WHERE rfc = 'DEMO260101A01'), 'Norte', 'Av. Norte #100', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260101A01' AND su.nombre = 'Norte');

INSERT INTO empresas (id, nombre, rfc, estatus)
SELECT '79dccb5e-d34b-4749-9f5e-5882fea42dbc', 'Ferretería El Tornillo', 'DEMO260102A02', 1 FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM empresas WHERE rfc = 'DEMO260102A02');
INSERT INTO sucursales (id, tenant_id, nombre, direccion, activo)
SELECT '843fc45b-66d7-40cc-abb5-fa2abaaaeee9', (SELECT id FROM empresas WHERE rfc = 'DEMO260102A02'), 'Centro', 'Av. Centro #101', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260102A02' AND su.nombre = 'Centro');
INSERT INTO sucursales (id, tenant_id, nombre, direccion, activo)
SELECT 'b6499530-2440-4807-b087-2e5ac4ecf6bf', (SELECT id FROM empresas WHERE rfc = 'DEMO260102A02'), 'Norte', 'Av. Norte #101', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260102A02' AND su.nombre = 'Norte');

INSERT INTO empresas (id, nombre, rfc, estatus)
SELECT 'a90e5700-9900-4b0a-acfa-801f01d62ee9', 'Farmacias Salud Total', 'DEMO260103A03', 1 FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM empresas WHERE rfc = 'DEMO260103A03');
INSERT INTO sucursales (id, tenant_id, nombre, direccion, activo)
SELECT 'a02f1424-ec60-4f40-8681-84c28788bbaf', (SELECT id FROM empresas WHERE rfc = 'DEMO260103A03'), 'Centro', 'Av. Centro #102', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260103A03' AND su.nombre = 'Centro');
INSERT INTO sucursales (id, tenant_id, nombre, direccion, activo)
SELECT '459708f7-9eab-4c6b-8001-f1b5968949e9', (SELECT id FROM empresas WHERE rfc = 'DEMO260103A03'), 'Norte', 'Av. Norte #102', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260103A03' AND su.nombre = 'Norte');

INSERT INTO empresas (id, nombre, rfc, estatus)
SELECT 'd96e8f48-6283-4ba2-a942-a709365ac734', 'Panadería San Ángel', 'DEMO260104A04', 1 FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM empresas WHERE rfc = 'DEMO260104A04');
INSERT INTO sucursales (id, tenant_id, nombre, direccion, activo)
SELECT '5ba8d9cb-fee4-4d2e-8e13-17f6335b2027', (SELECT id FROM empresas WHERE rfc = 'DEMO260104A04'), 'Centro', 'Av. Centro #103', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260104A04' AND su.nombre = 'Centro');
INSERT INTO sucursales (id, tenant_id, nombre, direccion, activo)
SELECT '45388883-2841-4730-87ab-44bf34f7b055', (SELECT id FROM empresas WHERE rfc = 'DEMO260104A04'), 'Norte', 'Av. Norte #103', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260104A04' AND su.nombre = 'Norte');

INSERT INTO empresas (id, nombre, rfc, estatus)
SELECT '38cbc2f6-fb50-4ae8-a51e-916cc7388a80', 'Transportes del Sureste', 'DEMO260105A05', 1 FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM empresas WHERE rfc = 'DEMO260105A05');
INSERT INTO sucursales (id, tenant_id, nombre, direccion, activo)
SELECT 'fa236602-31a3-4ef1-8210-007bbd5f72b7', (SELECT id FROM empresas WHERE rfc = 'DEMO260105A05'), 'Centro', 'Av. Centro #104', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260105A05' AND su.nombre = 'Centro');
INSERT INTO sucursales (id, tenant_id, nombre, direccion, activo)
SELECT 'c4d41322-5688-4bcb-8fdf-c7e2bd8cf342', (SELECT id FROM empresas WHERE rfc = 'DEMO260105A05'), 'Norte', 'Av. Norte #104', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260105A05' AND su.nombre = 'Norte');

INSERT INTO empresas (id, nombre, rfc, estatus)
SELECT 'dc814381-2dbc-45b0-8020-e4ec19fca395', 'Papelería Escolar Plus', 'DEMO260106A06', 1 FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM empresas WHERE rfc = 'DEMO260106A06');
INSERT INTO sucursales (id, tenant_id, nombre, direccion, activo)
SELECT '6af781b0-6084-4da5-892c-9784ddfb8646', (SELECT id FROM empresas WHERE rfc = 'DEMO260106A06'), 'Centro', 'Av. Centro #105', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260106A06' AND su.nombre = 'Centro');
INSERT INTO sucursales (id, tenant_id, nombre, direccion, activo)
SELECT 'df73b3c6-fe5e-44b8-bdce-01ae38f677ff', (SELECT id FROM empresas WHERE rfc = 'DEMO260106A06'), 'Norte', 'Av. Norte #105', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260106A06' AND su.nombre = 'Norte');

INSERT INTO empresas (id, nombre, rfc, estatus)
SELECT 'fb8f041f-0619-4ba5-83e7-347dad2b3fe5', 'Restaurante El Fogón', 'DEMO260107A07', 1 FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM empresas WHERE rfc = 'DEMO260107A07');
INSERT INTO sucursales (id, tenant_id, nombre, direccion, activo)
SELECT '48df825a-ed4c-4281-8e17-546f9ebef7ce', (SELECT id FROM empresas WHERE rfc = 'DEMO260107A07'), 'Centro', 'Av. Centro #106', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260107A07' AND su.nombre = 'Centro');
INSERT INTO sucursales (id, tenant_id, nombre, direccion, activo)
SELECT '78096bf7-773b-4e06-94cf-eec4d805d731', (SELECT id FROM empresas WHERE rfc = 'DEMO260107A07'), 'Norte', 'Av. Norte #106', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260107A07' AND su.nombre = 'Norte');

INSERT INTO empresas (id, nombre, rfc, estatus)
SELECT '22f8202e-911d-4f0a-9e9b-d3c4eadfa8a8', 'Moda Viva Boutique', 'DEMO260108A08', 1 FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM empresas WHERE rfc = 'DEMO260108A08');
INSERT INTO sucursales (id, tenant_id, nombre, direccion, activo)
SELECT '0b96c4ad-86c0-4f19-a112-934e571f3ed1', (SELECT id FROM empresas WHERE rfc = 'DEMO260108A08'), 'Centro', 'Av. Centro #107', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260108A08' AND su.nombre = 'Centro');
INSERT INTO sucursales (id, tenant_id, nombre, direccion, activo)
SELECT '10a45fe5-e925-4c96-9f68-70a749c20df7', (SELECT id FROM empresas WHERE rfc = 'DEMO260108A08'), 'Norte', 'Av. Norte #107', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260108A08' AND su.nombre = 'Norte');

INSERT INTO empresas (id, nombre, rfc, estatus)
SELECT '1cb57e9c-c73b-4283-a5bd-c4df21ed9d85', 'Taller Mecánico Rápido', 'DEMO260109A09', 1 FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM empresas WHERE rfc = 'DEMO260109A09');
INSERT INTO sucursales (id, tenant_id, nombre, direccion, activo)
SELECT 'a1e68d24-516e-48bf-b19c-a8c3e300b2a6', (SELECT id FROM empresas WHERE rfc = 'DEMO260109A09'), 'Centro', 'Av. Centro #108', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260109A09' AND su.nombre = 'Centro');
INSERT INTO sucursales (id, tenant_id, nombre, direccion, activo)
SELECT 'af5a4446-444a-4ca5-a971-ea927fd568e7', (SELECT id FROM empresas WHERE rfc = 'DEMO260109A09'), 'Norte', 'Av. Norte #108', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260109A09' AND su.nombre = 'Norte');

INSERT INTO empresas (id, nombre, rfc, estatus)
SELECT '2a3f8e9d-2548-41ae-a46e-fe01e242a56f', 'Lavandería Burbujas', 'DEMO260110A10', 1 FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM empresas WHERE rfc = 'DEMO260110A10');
INSERT INTO sucursales (id, tenant_id, nombre, direccion, activo)
SELECT 'a843b14e-2d02-43d8-9ea6-4ba2e3168258', (SELECT id FROM empresas WHERE rfc = 'DEMO260110A10'), 'Centro', 'Av. Centro #109', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260110A10' AND su.nombre = 'Centro');
INSERT INTO sucursales (id, tenant_id, nombre, direccion, activo)
SELECT '8c6b5059-4c24-4f4b-9f02-1946091c48da', (SELECT id FROM empresas WHERE rfc = 'DEMO260110A10'), 'Norte', 'Av. Norte #109', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260110A10' AND su.nombre = 'Norte');

INSERT INTO empleados (id, tenant_id, sucursal_id, nombre_completo, curp, salario_diario, puesto, estatus)
SELECT 'ba21d702-483a-479c-a94e-010d137b191d', (SELECT id FROM empresas WHERE rfc = 'DEMO260101A01'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260101A01' AND su.nombre = 'Centro'), 'CARLOS MÉNDEZ RUIZ', 'DEMB000001HOCXXX01', 350, 'Cajero', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM empleados WHERE curp = 'DEMB000001HOCXXX01');

INSERT INTO empleados (id, tenant_id, sucursal_id, nombre_completo, curp, salario_diario, puesto, estatus)
SELECT '82d2cd9f-e33c-438f-95c5-b6faa16be7a6', (SELECT id FROM empresas WHERE rfc = 'DEMO260101A01'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260101A01' AND su.nombre = 'Norte'), 'PATRICIA OCHOA LEÓN', 'DEMB000002HOCXXX02', 390, 'Vendedor', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM empleados WHERE curp = 'DEMB000002HOCXXX02');

INSERT INTO empleados (id, tenant_id, sucursal_id, nombre_completo, curp, salario_diario, puesto, estatus)
SELECT '2b0d74b9-245b-4430-abb9-1ca71d4b7916', (SELECT id FROM empresas WHERE rfc = 'DEMO260101A01'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260101A01' AND su.nombre = 'Centro'), 'RICARDO VÁZQUEZ MORA', 'DEMB000003HOCXXX03', 430, 'Almacén', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM empleados WHERE curp = 'DEMB000003HOCXXX03');

INSERT INTO empleados (id, tenant_id, sucursal_id, nombre_completo, curp, salario_diario, puesto, estatus)
SELECT '293e5a45-62c4-4659-835d-57c7c73b6a5c', (SELECT id FROM empresas WHERE rfc = 'DEMO260102A02'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260102A02' AND su.nombre = 'Centro'), 'ELENA GUZMÁN RÍOS', 'DEMB000004HOCXXX04', 470, 'Vendedor', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM empleados WHERE curp = 'DEMB000004HOCXXX04');

INSERT INTO empleados (id, tenant_id, sucursal_id, nombre_completo, curp, salario_diario, puesto, estatus)
SELECT '271dcb0b-fb0b-4a0c-97b4-4b6581c138f4', (SELECT id FROM empresas WHERE rfc = 'DEMO260102A02'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260102A02' AND su.nombre = 'Norte'), 'FERNANDO ORTIZ LARA', 'DEMB000005HOCXXX05', 510, 'Almacén', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM empleados WHERE curp = 'DEMB000005HOCXXX05');

INSERT INTO empleados (id, tenant_id, sucursal_id, nombre_completo, curp, salario_diario, puesto, estatus)
SELECT 'bf197be7-190a-47ce-950a-f0b39ab834c2', (SELECT id FROM empresas WHERE rfc = 'DEMO260102A02'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260102A02' AND su.nombre = 'Centro'), 'GABRIELA PINEDA CRUZ', 'DEMB000006HOCXXX06', 550, 'Encargado', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM empleados WHERE curp = 'DEMB000006HOCXXX06');

INSERT INTO empleados (id, tenant_id, sucursal_id, nombre_completo, curp, salario_diario, puesto, estatus)
SELECT '93fda2a5-55b5-450e-a70d-d08f52142a5b', (SELECT id FROM empresas WHERE rfc = 'DEMO260103A03'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260103A03' AND su.nombre = 'Centro'), 'RAÚL DOMÍNGUEZ PAZ', 'DEMB000007HOCXXX07', 350, 'Almacén', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM empleados WHERE curp = 'DEMB000007HOCXXX07');

INSERT INTO empleados (id, tenant_id, sucursal_id, nombre_completo, curp, salario_diario, puesto, estatus)
SELECT 'b5df2875-1542-4d5b-8b2b-d24e02f0d89e', (SELECT id FROM empresas WHERE rfc = 'DEMO260103A03'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260103A03' AND su.nombre = 'Norte'), 'DANIELA IBARRA SOTO', 'DEMB000008HOCXXX08', 390, 'Encargado', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM empleados WHERE curp = 'DEMB000008HOCXXX08');

INSERT INTO empleados (id, tenant_id, sucursal_id, nombre_completo, curp, salario_diario, puesto, estatus)
SELECT 'f6cda9b6-e5e1-4c2b-9ac4-0fb0af140818', (SELECT id FROM empresas WHERE rfc = 'DEMO260103A03'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260103A03' AND su.nombre = 'Centro'), 'ÓSCAR MEDINA LUNA', 'DEMB000009HOCXXX09', 430, 'Auxiliar', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM empleados WHERE curp = 'DEMB000009HOCXXX09');

INSERT INTO empleados (id, tenant_id, sucursal_id, nombre_completo, curp, salario_diario, puesto, estatus)
SELECT 'ef40e041-c742-47b8-b3b1-c77e1f39af10', (SELECT id FROM empresas WHERE rfc = 'DEMO260104A04'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260104A04' AND su.nombre = 'Centro'), 'KARLA NAVARRO GIL', 'DEMB000010HOCXXX10', 470, 'Encargado', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM empleados WHERE curp = 'DEMB000010HOCXXX10');

INSERT INTO empleados (id, tenant_id, sucursal_id, nombre_completo, curp, salario_diario, puesto, estatus)
SELECT '0e26a51d-2762-4150-b1fc-2bb04c1e9f00', (SELECT id FROM empresas WHERE rfc = 'DEMO260104A04'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260104A04' AND su.nombre = 'Norte'), 'LUIS ÁNGEL ROJAS', 'DEMB000011HOCXXX11', 510, 'Auxiliar', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM empleados WHERE curp = 'DEMB000011HOCXXX11');

INSERT INTO empleados (id, tenant_id, sucursal_id, nombre_completo, curp, salario_diario, puesto, estatus)
SELECT 'f534fd4b-1976-44f2-8f22-f96fb4705a5a', (SELECT id FROM empresas WHERE rfc = 'DEMO260104A04'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260104A04' AND su.nombre = 'Centro'), 'MARIANA CORTÉS VEGA', 'DEMB000012HOCXXX12', 550, 'Chofer', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM empleados WHERE curp = 'DEMB000012HOCXXX12');

INSERT INTO empleados (id, tenant_id, sucursal_id, nombre_completo, curp, salario_diario, puesto, estatus)
SELECT '6a2a1bd8-45dc-4f35-9ba3-e606bd76637e', (SELECT id FROM empresas WHERE rfc = 'DEMO260105A05'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260105A05' AND su.nombre = 'Centro'), 'IVÁN HERRERA SOLÍS', 'DEMB000013HOCXXX13', 350, 'Auxiliar', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM empleados WHERE curp = 'DEMB000013HOCXXX13');

INSERT INTO empleados (id, tenant_id, sucursal_id, nombre_completo, curp, salario_diario, puesto, estatus)
SELECT '5dd9d0d3-e522-40a8-8937-51d03928872a', (SELECT id FROM empresas WHERE rfc = 'DEMO260105A05'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260105A05' AND su.nombre = 'Norte'), 'PAOLA JIMÉNEZ ARIAS', 'DEMB000014HOCXXX14', 390, 'Chofer', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM empleados WHERE curp = 'DEMB000014HOCXXX14');

INSERT INTO empleados (id, tenant_id, sucursal_id, nombre_completo, curp, salario_diario, puesto, estatus)
SELECT '57634f62-60db-49e5-8476-55b542c705db', (SELECT id FROM empresas WHERE rfc = 'DEMO260105A05'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260105A05' AND su.nombre = 'Centro'), 'TOMÁS FUENTES REY', 'DEMB000015HOCXXX15', 430, 'Cajero', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM empleados WHERE curp = 'DEMB000015HOCXXX15');

INSERT INTO empleados (id, tenant_id, sucursal_id, nombre_completo, curp, salario_diario, puesto, estatus)
SELECT '9542ccf8-5952-4c1d-aa0f-1e799cbf18ef', (SELECT id FROM empresas WHERE rfc = 'DEMO260106A06'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260106A06' AND su.nombre = 'Centro'), 'ROCÍO SALAZAR MENA', 'DEMB000016HOCXXX16', 470, 'Chofer', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM empleados WHERE curp = 'DEMB000016HOCXXX16');

INSERT INTO empleados (id, tenant_id, sucursal_id, nombre_completo, curp, salario_diario, puesto, estatus)
SELECT 'bfb3c87b-79d7-4695-8deb-6c64bcbcdba7', (SELECT id FROM empresas WHERE rfc = 'DEMO260106A06'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260106A06' AND su.nombre = 'Norte'), 'EMILIO CASTRO NAVA', 'DEMB000017HOCXXX17', 510, 'Cajero', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM empleados WHERE curp = 'DEMB000017HOCXXX17');

INSERT INTO empleados (id, tenant_id, sucursal_id, nombre_completo, curp, salario_diario, puesto, estatus)
SELECT '560c7a94-e8d2-425f-bf6f-14e9ca7c3be1', (SELECT id FROM empresas WHERE rfc = 'DEMO260106A06'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260106A06' AND su.nombre = 'Centro'), 'BRENDA LOZANO RUIZ', 'DEMB000018HOCXXX18', 550, 'Vendedor', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM empleados WHERE curp = 'DEMB000018HOCXXX18');

INSERT INTO empleados (id, tenant_id, sucursal_id, nombre_completo, curp, salario_diario, puesto, estatus)
SELECT 'f596fd22-b7f0-47aa-acda-b8dbdf960334', (SELECT id FROM empresas WHERE rfc = 'DEMO260107A07'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260107A07' AND su.nombre = 'Centro'), 'ADRIÁN PEÑA OCHOA', 'DEMB000019HOCXXX19', 350, 'Cajero', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM empleados WHERE curp = 'DEMB000019HOCXXX19');

INSERT INTO empleados (id, tenant_id, sucursal_id, nombre_completo, curp, salario_diario, puesto, estatus)
SELECT '31d4723f-b164-4a5a-9d73-6e092e20feff', (SELECT id FROM empresas WHERE rfc = 'DEMO260107A07'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260107A07' AND su.nombre = 'Norte'), 'NATALIA RÍOS BRAVO', 'DEMB000020HOCXXX20', 390, 'Vendedor', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM empleados WHERE curp = 'DEMB000020HOCXXX20');

INSERT INTO empleados (id, tenant_id, sucursal_id, nombre_completo, curp, salario_diario, puesto, estatus)
SELECT 'c7c8b41e-dece-4d10-b6c3-e3f24bfe9afd', (SELECT id FROM empresas WHERE rfc = 'DEMO260107A07'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260107A07' AND su.nombre = 'Centro'), 'SERGIO CAMPOS LIRA', 'DEMB000021HOCXXX21', 430, 'Almacén', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM empleados WHERE curp = 'DEMB000021HOCXXX21');

INSERT INTO empleados (id, tenant_id, sucursal_id, nombre_completo, curp, salario_diario, puesto, estatus)
SELECT 'b7ce349e-69ab-4c3f-a30e-8a1b79a1bc5f', (SELECT id FROM empresas WHERE rfc = 'DEMO260108A08'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260108A08' AND su.nombre = 'Centro'), 'ITZEL ROMERO VELA', 'DEMB000022HOCXXX22', 470, 'Vendedor', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM empleados WHERE curp = 'DEMB000022HOCXXX22');

INSERT INTO empleados (id, tenant_id, sucursal_id, nombre_completo, curp, salario_diario, puesto, estatus)
SELECT 'a71abc4e-22a2-4994-9b4e-0c8110b66111', (SELECT id FROM empresas WHERE rfc = 'DEMO260108A08'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260108A08' AND su.nombre = 'Norte'), 'JULIO CÉSAR MORA', 'DEMB000023HOCXXX23', 510, 'Almacén', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM empleados WHERE curp = 'DEMB000023HOCXXX23');

INSERT INTO empleados (id, tenant_id, sucursal_id, nombre_completo, curp, salario_diario, puesto, estatus)
SELECT 'd3dce0c0-b4d0-4d90-bc61-1e6d3c1f9b5b', (SELECT id FROM empresas WHERE rfc = 'DEMO260108A08'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260108A08' AND su.nombre = 'Centro'), 'ANDREA MOLINA PAZ', 'DEMB000024HOCXXX24', 550, 'Encargado', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM empleados WHERE curp = 'DEMB000024HOCXXX24');

INSERT INTO empleados (id, tenant_id, sucursal_id, nombre_completo, curp, salario_diario, puesto, estatus)
SELECT '21078b15-9a04-42de-8a63-79eb5939cb0c', (SELECT id FROM empresas WHERE rfc = 'DEMO260109A09'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260109A09' AND su.nombre = 'Centro'), 'GERARDO SILVA TAPIA', 'DEMB000025HOCXXX25', 350, 'Almacén', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM empleados WHERE curp = 'DEMB000025HOCXXX25');

INSERT INTO empleados (id, tenant_id, sucursal_id, nombre_completo, curp, salario_diario, puesto, estatus)
SELECT 'c21ab3ba-2c4f-4cea-a1b0-91ddcfb83bfa', (SELECT id FROM empresas WHERE rfc = 'DEMO260109A09'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260109A09' AND su.nombre = 'Norte'), 'LILIANA ACOSTA REY', 'DEMB000026HOCXXX26', 390, 'Encargado', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM empleados WHERE curp = 'DEMB000026HOCXXX26');

INSERT INTO empleados (id, tenant_id, sucursal_id, nombre_completo, curp, salario_diario, puesto, estatus)
SELECT '0fc6d3c6-91fb-46a5-a34e-415d50af3cfb', (SELECT id FROM empresas WHERE rfc = 'DEMO260109A09'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260109A09' AND su.nombre = 'Centro'), 'MAURICIO VARGAS GIL', 'DEMB000027HOCXXX27', 430, 'Auxiliar', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM empleados WHERE curp = 'DEMB000027HOCXXX27');

INSERT INTO empleados (id, tenant_id, sucursal_id, nombre_completo, curp, salario_diario, puesto, estatus)
SELECT 'b62c3475-16e8-4923-8829-41c3226af041', (SELECT id FROM empresas WHERE rfc = 'DEMO260110A10'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260110A10' AND su.nombre = 'Centro'), 'FERNANDA LUNA CANO', 'DEMB000028HOCXXX28', 470, 'Encargado', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM empleados WHERE curp = 'DEMB000028HOCXXX28');

INSERT INTO empleados (id, tenant_id, sucursal_id, nombre_completo, curp, salario_diario, puesto, estatus)
SELECT '2d414648-e573-4afc-a4db-783c5bc63f64', (SELECT id FROM empresas WHERE rfc = 'DEMO260110A10'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260110A10' AND su.nombre = 'Norte'), 'ALBERTO REYES SOSA', 'DEMB000029HOCXXX29', 510, 'Auxiliar', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM empleados WHERE curp = 'DEMB000029HOCXXX29');

INSERT INTO empleados (id, tenant_id, sucursal_id, nombre_completo, curp, salario_diario, puesto, estatus)
SELECT '25ca37be-12cb-47d0-b72e-3ec749e7c7c0', (SELECT id FROM empresas WHERE rfc = 'DEMO260110A10'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260110A10' AND su.nombre = 'Centro'), 'XIMENA DUARTE LEAL', 'DEMB000030HOCXXX30', 550, 'Chofer', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM empleados WHERE curp = 'DEMB000030HOCXXX30');

INSERT INTO empleados (id, tenant_id, sucursal_id, nombre_completo, curp, salario_diario, puesto, estatus, user, password_hash, tipo_acceso, acceso_activo, plan, limite_empleados)
SELECT '649c7f72-bb22-4cff-b3cb-1825074e94dc', (SELECT id FROM empresas WHERE rfc = 'DEMO260101A01'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260101A01' AND su.nombre = 'Centro'), 'ADMIN DEMO 1 RAMÍREZ', 'DEMA000001HOCXXX01', 500, 'Administrador', 1, 'demo.admin1', '$2b$10$wZGPk1A6F5/aobXvHgSVdeylmeMZse28lXsYYQEoN3IZNSR0oyl1a', 'ADMINISTRADOR', 1, 'INTEGRAL', 25 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM empleados WHERE curp = 'DEMA000001HOCXXX01');
INSERT INTO supervisor_alcances (id, empleado_id, tenant_id, sucursal_id)
SELECT UUID(), (SELECT id FROM empleados WHERE curp = 'DEMA000001HOCXXX01'), (SELECT id FROM empresas WHERE rfc = 'DEMO260101A01'), NULL FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM supervisor_alcances WHERE inactivado_at IS NULL
  AND empleado_id = (SELECT id FROM empleados WHERE curp = 'DEMA000001HOCXXX01') AND tenant_id = (SELECT id FROM empresas WHERE rfc = 'DEMO260101A01')
  AND sucursal_id <=> NULL);
INSERT INTO supervisor_alcances (id, empleado_id, tenant_id, sucursal_id)
SELECT UUID(), (SELECT id FROM empleados WHERE curp = 'DEMA000001HOCXXX01'), (SELECT id FROM empresas WHERE rfc = 'DEMO260102A02'), NULL FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM supervisor_alcances WHERE inactivado_at IS NULL
  AND empleado_id = (SELECT id FROM empleados WHERE curp = 'DEMA000001HOCXXX01') AND tenant_id = (SELECT id FROM empresas WHERE rfc = 'DEMO260102A02')
  AND sucursal_id <=> NULL);

INSERT INTO empleados (id, tenant_id, sucursal_id, nombre_completo, curp, salario_diario, puesto, estatus, user, password_hash, tipo_acceso, acceso_activo, plan, limite_empleados)
SELECT 'bbd7583f-faf6-4293-a133-1a61c1b862a1', (SELECT id FROM empresas WHERE rfc = 'DEMO260103A03'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260103A03' AND su.nombre = 'Centro'), 'ADMIN DEMO 2 TORRES', 'DEMA000002HOCXXX02', 500, 'Administrador', 1, 'demo.admin2', '$2b$10$KDolSCKzsm2oDoO9UUeGiuACM5QSumI5bEJi7V1gVSZhK2j6Kqbu.', 'ADMINISTRADOR', 1, 'INTEGRAL', 25 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM empleados WHERE curp = 'DEMA000002HOCXXX02');
INSERT INTO supervisor_alcances (id, empleado_id, tenant_id, sucursal_id)
SELECT UUID(), (SELECT id FROM empleados WHERE curp = 'DEMA000002HOCXXX02'), (SELECT id FROM empresas WHERE rfc = 'DEMO260103A03'), NULL FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM supervisor_alcances WHERE inactivado_at IS NULL
  AND empleado_id = (SELECT id FROM empleados WHERE curp = 'DEMA000002HOCXXX02') AND tenant_id = (SELECT id FROM empresas WHERE rfc = 'DEMO260103A03')
  AND sucursal_id <=> NULL);
INSERT INTO supervisor_alcances (id, empleado_id, tenant_id, sucursal_id)
SELECT UUID(), (SELECT id FROM empleados WHERE curp = 'DEMA000002HOCXXX02'), (SELECT id FROM empresas WHERE rfc = 'DEMO260104A04'), NULL FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM supervisor_alcances WHERE inactivado_at IS NULL
  AND empleado_id = (SELECT id FROM empleados WHERE curp = 'DEMA000002HOCXXX02') AND tenant_id = (SELECT id FROM empresas WHERE rfc = 'DEMO260104A04')
  AND sucursal_id <=> NULL);

INSERT INTO empleados (id, tenant_id, sucursal_id, nombre_completo, curp, salario_diario, puesto, estatus, user, password_hash, tipo_acceso, acceso_activo, plan, limite_empleados)
SELECT '7878f1f1-2fbd-4781-b559-64578539d115', (SELECT id FROM empresas WHERE rfc = 'DEMO260105A05'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260105A05' AND su.nombre = 'Centro'), 'ADMIN DEMO 3 SÁNCHEZ', 'DEMA000003HOCXXX03', 500, 'Administrador', 1, 'demo.admin3', '$2b$10$cX/rk5s3TEFNu709Nybz9OT2.Qe9Y/412MnCWpiVSj2uw.7ySUBum', 'ADMINISTRADOR', 1, 'BASICO', 25 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM empleados WHERE curp = 'DEMA000003HOCXXX03');
INSERT INTO supervisor_alcances (id, empleado_id, tenant_id, sucursal_id)
SELECT UUID(), (SELECT id FROM empleados WHERE curp = 'DEMA000003HOCXXX03'), (SELECT id FROM empresas WHERE rfc = 'DEMO260105A05'), NULL FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM supervisor_alcances WHERE inactivado_at IS NULL
  AND empleado_id = (SELECT id FROM empleados WHERE curp = 'DEMA000003HOCXXX03') AND tenant_id = (SELECT id FROM empresas WHERE rfc = 'DEMO260105A05')
  AND sucursal_id <=> NULL);
INSERT INTO supervisor_alcances (id, empleado_id, tenant_id, sucursal_id)
SELECT UUID(), (SELECT id FROM empleados WHERE curp = 'DEMA000003HOCXXX03'), (SELECT id FROM empresas WHERE rfc = 'DEMO260106A06'), NULL FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM supervisor_alcances WHERE inactivado_at IS NULL
  AND empleado_id = (SELECT id FROM empleados WHERE curp = 'DEMA000003HOCXXX03') AND tenant_id = (SELECT id FROM empresas WHERE rfc = 'DEMO260106A06')
  AND sucursal_id <=> NULL);

INSERT INTO empleados (id, tenant_id, sucursal_id, nombre_completo, curp, salario_diario, puesto, estatus, user, password_hash, tipo_acceso, acceso_activo, plan, limite_empleados)
SELECT 'b96e9c9d-bc2d-40d4-8de8-250a9eae3cf4', (SELECT id FROM empresas WHERE rfc = 'DEMO260107A07'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260107A07' AND su.nombre = 'Centro'), 'ADMIN DEMO 4 FLORES', 'DEMA000004HOCXXX04', 500, 'Administrador', 1, 'demo.admin4', '$2b$10$juawHOojTkf.c13mGgWE4OD8UVarG/Cy10e04tLKtBaPzC1D75gTe', 'ADMINISTRADOR', 1, 'INTEGRAL', 25 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM empleados WHERE curp = 'DEMA000004HOCXXX04');
INSERT INTO supervisor_alcances (id, empleado_id, tenant_id, sucursal_id)
SELECT UUID(), (SELECT id FROM empleados WHERE curp = 'DEMA000004HOCXXX04'), (SELECT id FROM empresas WHERE rfc = 'DEMO260107A07'), NULL FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM supervisor_alcances WHERE inactivado_at IS NULL
  AND empleado_id = (SELECT id FROM empleados WHERE curp = 'DEMA000004HOCXXX04') AND tenant_id = (SELECT id FROM empresas WHERE rfc = 'DEMO260107A07')
  AND sucursal_id <=> NULL);
INSERT INTO supervisor_alcances (id, empleado_id, tenant_id, sucursal_id)
SELECT UUID(), (SELECT id FROM empleados WHERE curp = 'DEMA000004HOCXXX04'), (SELECT id FROM empresas WHERE rfc = 'DEMO260108A08'), NULL FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM supervisor_alcances WHERE inactivado_at IS NULL
  AND empleado_id = (SELECT id FROM empleados WHERE curp = 'DEMA000004HOCXXX04') AND tenant_id = (SELECT id FROM empresas WHERE rfc = 'DEMO260108A08')
  AND sucursal_id <=> NULL);

INSERT INTO empleados (id, tenant_id, sucursal_id, nombre_completo, curp, salario_diario, puesto, estatus, user, password_hash, tipo_acceso, acceso_activo, plan, limite_empleados)
SELECT '58a0b499-4372-4551-afd7-91c0f3be3529', (SELECT id FROM empresas WHERE rfc = 'DEMO260109A09'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260109A09' AND su.nombre = 'Centro'), 'ADMIN DEMO 5 MORALES', 'DEMA000005HOCXXX05', 500, 'Administrador', 1, 'demo.admin5', '$2b$10$sxu5WThehI3CVh0omcw6guNZDWZxtf0WCTZmSfLPNWl0LI5gAMfaS', 'ADMINISTRADOR', 1, 'INTEGRAL', 25 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM empleados WHERE curp = 'DEMA000005HOCXXX05');
INSERT INTO supervisor_alcances (id, empleado_id, tenant_id, sucursal_id)
SELECT UUID(), (SELECT id FROM empleados WHERE curp = 'DEMA000005HOCXXX05'), (SELECT id FROM empresas WHERE rfc = 'DEMO260109A09'), NULL FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM supervisor_alcances WHERE inactivado_at IS NULL
  AND empleado_id = (SELECT id FROM empleados WHERE curp = 'DEMA000005HOCXXX05') AND tenant_id = (SELECT id FROM empresas WHERE rfc = 'DEMO260109A09')
  AND sucursal_id <=> NULL);
INSERT INTO supervisor_alcances (id, empleado_id, tenant_id, sucursal_id)
SELECT UUID(), (SELECT id FROM empleados WHERE curp = 'DEMA000005HOCXXX05'), (SELECT id FROM empresas WHERE rfc = 'DEMO260110A10'), NULL FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM supervisor_alcances WHERE inactivado_at IS NULL
  AND empleado_id = (SELECT id FROM empleados WHERE curp = 'DEMA000005HOCXXX05') AND tenant_id = (SELECT id FROM empresas WHERE rfc = 'DEMO260110A10')
  AND sucursal_id <=> NULL);

INSERT INTO empleados (id, tenant_id, sucursal_id, nombre_completo, curp, salario_diario, puesto, estatus, user, password_hash, tipo_acceso, acceso_activo, plan, limite_empleados)
SELECT 'd461b5bd-cf5e-4436-9a37-1bc543ca396a', (SELECT id FROM empresas WHERE rfc = 'DEMO260101A01'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260101A01' AND su.nombre = 'Norte'), 'SUPERVISOR DEMO 1 GARCÍA', 'DEMS000001HOCXXX01', 500, 'Supervisor', 1, 'demo.sup1', '$2b$10$Z4HBtE2UGapaHi6m2Ak7z..F.PehjUCBYEt5ZRrHhLUfDPTdoGVwC', 'SUPERVISOR', 1, NULL, NULL FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM empleados WHERE curp = 'DEMS000001HOCXXX01');
INSERT INTO supervisor_alcances (id, empleado_id, tenant_id, sucursal_id)
SELECT UUID(), (SELECT id FROM empleados WHERE curp = 'DEMS000001HOCXXX01'), (SELECT id FROM empresas WHERE rfc = 'DEMO260101A01'), NULL FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM supervisor_alcances WHERE inactivado_at IS NULL
  AND empleado_id = (SELECT id FROM empleados WHERE curp = 'DEMS000001HOCXXX01') AND tenant_id = (SELECT id FROM empresas WHERE rfc = 'DEMO260101A01')
  AND sucursal_id <=> NULL);
INSERT INTO supervisor_alcances (id, empleado_id, tenant_id, sucursal_id)
SELECT UUID(), (SELECT id FROM empleados WHERE curp = 'DEMS000001HOCXXX01'), (SELECT id FROM empresas WHERE rfc = 'DEMO260102A02'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260102A02' AND su.nombre = 'Centro') FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM supervisor_alcances WHERE inactivado_at IS NULL
  AND empleado_id = (SELECT id FROM empleados WHERE curp = 'DEMS000001HOCXXX01') AND tenant_id = (SELECT id FROM empresas WHERE rfc = 'DEMO260102A02')
  AND sucursal_id <=> (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260102A02' AND su.nombre = 'Centro'));
INSERT INTO supervisor_alcances (id, empleado_id, tenant_id, sucursal_id)
SELECT UUID(), (SELECT id FROM empleados WHERE curp = 'DEMS000001HOCXXX01'), (SELECT id FROM empresas WHERE rfc = 'DEMO260103A03'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260103A03' AND su.nombre = 'Norte') FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM supervisor_alcances WHERE inactivado_at IS NULL
  AND empleado_id = (SELECT id FROM empleados WHERE curp = 'DEMS000001HOCXXX01') AND tenant_id = (SELECT id FROM empresas WHERE rfc = 'DEMO260103A03')
  AND sucursal_id <=> (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260103A03' AND su.nombre = 'Norte'));

INSERT INTO empleados (id, tenant_id, sucursal_id, nombre_completo, curp, salario_diario, puesto, estatus, user, password_hash, tipo_acceso, acceso_activo, plan, limite_empleados)
SELECT '45dbe8d8-8ecf-4119-912d-037911b96e8c', (SELECT id FROM empresas WHERE rfc = 'DEMO260103A03'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260103A03' AND su.nombre = 'Norte'), 'SUPERVISOR DEMO 2 LÓPEZ', 'DEMS000002HOCXXX02', 500, 'Supervisor', 1, 'demo.sup2', '$2b$10$cwYRCZweMkgyQE02jbvFC.EKDsmt3mM.RQGr8f/eLgMXFZLJX6J0e', 'SUPERVISOR', 1, NULL, NULL FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM empleados WHERE curp = 'DEMS000002HOCXXX02');
INSERT INTO supervisor_alcances (id, empleado_id, tenant_id, sucursal_id)
SELECT UUID(), (SELECT id FROM empleados WHERE curp = 'DEMS000002HOCXXX02'), (SELECT id FROM empresas WHERE rfc = 'DEMO260103A03'), NULL FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM supervisor_alcances WHERE inactivado_at IS NULL
  AND empleado_id = (SELECT id FROM empleados WHERE curp = 'DEMS000002HOCXXX02') AND tenant_id = (SELECT id FROM empresas WHERE rfc = 'DEMO260103A03')
  AND sucursal_id <=> NULL);
INSERT INTO supervisor_alcances (id, empleado_id, tenant_id, sucursal_id)
SELECT UUID(), (SELECT id FROM empleados WHERE curp = 'DEMS000002HOCXXX02'), (SELECT id FROM empresas WHERE rfc = 'DEMO260104A04'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260104A04' AND su.nombre = 'Centro') FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM supervisor_alcances WHERE inactivado_at IS NULL
  AND empleado_id = (SELECT id FROM empleados WHERE curp = 'DEMS000002HOCXXX02') AND tenant_id = (SELECT id FROM empresas WHERE rfc = 'DEMO260104A04')
  AND sucursal_id <=> (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260104A04' AND su.nombre = 'Centro'));

INSERT INTO empleados (id, tenant_id, sucursal_id, nombre_completo, curp, salario_diario, puesto, estatus, user, password_hash, tipo_acceso, acceso_activo, plan, limite_empleados)
SELECT 'bc63ab81-1f87-4721-822e-f8a38fa1f3cf', (SELECT id FROM empresas WHERE rfc = 'DEMO260105A05'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260105A05' AND su.nombre = 'Norte'), 'SUPERVISOR DEMO 3 MARTÍNEZ', 'DEMS000003HOCXXX03', 500, 'Supervisor', 1, 'demo.sup3', '$2b$10$d4kvrC5PvcbqTl4.kD5CJONw5H7W/Q6trSO6zPjcG93Njl7lquXr6', 'SUPERVISOR', 1, NULL, NULL FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM empleados WHERE curp = 'DEMS000003HOCXXX03');
INSERT INTO supervisor_alcances (id, empleado_id, tenant_id, sucursal_id)
SELECT UUID(), (SELECT id FROM empleados WHERE curp = 'DEMS000003HOCXXX03'), (SELECT id FROM empresas WHERE rfc = 'DEMO260105A05'), NULL FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM supervisor_alcances WHERE inactivado_at IS NULL
  AND empleado_id = (SELECT id FROM empleados WHERE curp = 'DEMS000003HOCXXX03') AND tenant_id = (SELECT id FROM empresas WHERE rfc = 'DEMO260105A05')
  AND sucursal_id <=> NULL);
INSERT INTO supervisor_alcances (id, empleado_id, tenant_id, sucursal_id)
SELECT UUID(), (SELECT id FROM empleados WHERE curp = 'DEMS000003HOCXXX03'), (SELECT id FROM empresas WHERE rfc = 'DEMO260106A06'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260106A06' AND su.nombre = 'Centro') FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM supervisor_alcances WHERE inactivado_at IS NULL
  AND empleado_id = (SELECT id FROM empleados WHERE curp = 'DEMS000003HOCXXX03') AND tenant_id = (SELECT id FROM empresas WHERE rfc = 'DEMO260106A06')
  AND sucursal_id <=> (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260106A06' AND su.nombre = 'Centro'));

INSERT INTO empleados (id, tenant_id, sucursal_id, nombre_completo, curp, salario_diario, puesto, estatus, user, password_hash, tipo_acceso, acceso_activo, plan, limite_empleados)
SELECT '9c098d44-af3f-47a9-accc-4b1ecb034f14', (SELECT id FROM empresas WHERE rfc = 'DEMO260107A07'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260107A07' AND su.nombre = 'Norte'), 'SUPERVISOR DEMO 4 HERNÁNDEZ', 'DEMS000004HOCXXX04', 500, 'Supervisor', 1, 'demo.sup4', '$2b$10$wlOfPEOCeQltDsw2hNtMtOGq2Qpdek/m3Paemu5lAkRP1EW26HSVK', 'SUPERVISOR', 1, NULL, NULL FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM empleados WHERE curp = 'DEMS000004HOCXXX04');
INSERT INTO supervisor_alcances (id, empleado_id, tenant_id, sucursal_id)
SELECT UUID(), (SELECT id FROM empleados WHERE curp = 'DEMS000004HOCXXX04'), (SELECT id FROM empresas WHERE rfc = 'DEMO260107A07'), NULL FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM supervisor_alcances WHERE inactivado_at IS NULL
  AND empleado_id = (SELECT id FROM empleados WHERE curp = 'DEMS000004HOCXXX04') AND tenant_id = (SELECT id FROM empresas WHERE rfc = 'DEMO260107A07')
  AND sucursal_id <=> NULL);
INSERT INTO supervisor_alcances (id, empleado_id, tenant_id, sucursal_id)
SELECT UUID(), (SELECT id FROM empleados WHERE curp = 'DEMS000004HOCXXX04'), (SELECT id FROM empresas WHERE rfc = 'DEMO260108A08'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260108A08' AND su.nombre = 'Centro') FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM supervisor_alcances WHERE inactivado_at IS NULL
  AND empleado_id = (SELECT id FROM empleados WHERE curp = 'DEMS000004HOCXXX04') AND tenant_id = (SELECT id FROM empresas WHERE rfc = 'DEMO260108A08')
  AND sucursal_id <=> (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260108A08' AND su.nombre = 'Centro'));

INSERT INTO empleados (id, tenant_id, sucursal_id, nombre_completo, curp, salario_diario, puesto, estatus, user, password_hash, tipo_acceso, acceso_activo, plan, limite_empleados)
SELECT 'f4bc597f-d690-474f-b7ef-9087b1328562', (SELECT id FROM empresas WHERE rfc = 'DEMO260109A09'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260109A09' AND su.nombre = 'Norte'), 'SUPERVISOR DEMO 5 PÉREZ', 'DEMS000005HOCXXX05', 500, 'Supervisor', 1, 'demo.sup5', '$2b$10$mBPoygOmq2fqVHONET78HOJOG2jSFKaoZzRagT4Wg0BT/VuUivJ2i', 'SUPERVISOR', 1, NULL, NULL FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM empleados WHERE curp = 'DEMS000005HOCXXX05');
INSERT INTO supervisor_alcances (id, empleado_id, tenant_id, sucursal_id)
SELECT UUID(), (SELECT id FROM empleados WHERE curp = 'DEMS000005HOCXXX05'), (SELECT id FROM empresas WHERE rfc = 'DEMO260109A09'), NULL FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM supervisor_alcances WHERE inactivado_at IS NULL
  AND empleado_id = (SELECT id FROM empleados WHERE curp = 'DEMS000005HOCXXX05') AND tenant_id = (SELECT id FROM empresas WHERE rfc = 'DEMO260109A09')
  AND sucursal_id <=> NULL);
INSERT INTO supervisor_alcances (id, empleado_id, tenant_id, sucursal_id)
SELECT UUID(), (SELECT id FROM empleados WHERE curp = 'DEMS000005HOCXXX05'), (SELECT id FROM empresas WHERE rfc = 'DEMO260110A10'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260110A10' AND su.nombre = 'Centro') FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM supervisor_alcances WHERE inactivado_at IS NULL
  AND empleado_id = (SELECT id FROM empleados WHERE curp = 'DEMS000005HOCXXX05') AND tenant_id = (SELECT id FROM empresas WHERE rfc = 'DEMO260110A10')
  AND sucursal_id <=> (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260110A10' AND su.nombre = 'Centro'));
INSERT INTO supervisor_jefes (id, supervisor_id, admin_id)
SELECT UUID(), (SELECT id FROM empleados WHERE curp = 'DEMS000001HOCXXX01'), (SELECT id FROM empleados WHERE curp = 'DEMA000001HOCXXX01') FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM supervisor_jefes WHERE inactivado_at IS NULL
  AND supervisor_id = (SELECT id FROM empleados WHERE curp = 'DEMS000001HOCXXX01') AND admin_id = (SELECT id FROM empleados WHERE curp = 'DEMA000001HOCXXX01'));
INSERT INTO supervisor_jefes (id, supervisor_id, admin_id)
SELECT UUID(), (SELECT id FROM empleados WHERE curp = 'DEMS000001HOCXXX01'), (SELECT id FROM empleados WHERE curp = 'DEMA000002HOCXXX02') FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM supervisor_jefes WHERE inactivado_at IS NULL
  AND supervisor_id = (SELECT id FROM empleados WHERE curp = 'DEMS000001HOCXXX01') AND admin_id = (SELECT id FROM empleados WHERE curp = 'DEMA000002HOCXXX02'));
INSERT INTO supervisor_jefes (id, supervisor_id, admin_id)
SELECT UUID(), (SELECT id FROM empleados WHERE curp = 'DEMS000002HOCXXX02'), (SELECT id FROM empleados WHERE curp = 'DEMA000002HOCXXX02') FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM supervisor_jefes WHERE inactivado_at IS NULL
  AND supervisor_id = (SELECT id FROM empleados WHERE curp = 'DEMS000002HOCXXX02') AND admin_id = (SELECT id FROM empleados WHERE curp = 'DEMA000002HOCXXX02'));
INSERT INTO supervisor_jefes (id, supervisor_id, admin_id)
SELECT UUID(), (SELECT id FROM empleados WHERE curp = 'DEMS000003HOCXXX03'), (SELECT id FROM empleados WHERE curp = 'DEMA000003HOCXXX03') FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM supervisor_jefes WHERE inactivado_at IS NULL
  AND supervisor_id = (SELECT id FROM empleados WHERE curp = 'DEMS000003HOCXXX03') AND admin_id = (SELECT id FROM empleados WHERE curp = 'DEMA000003HOCXXX03'));
INSERT INTO supervisor_jefes (id, supervisor_id, admin_id)
SELECT UUID(), (SELECT id FROM empleados WHERE curp = 'DEMS000004HOCXXX04'), (SELECT id FROM empleados WHERE curp = 'DEMA000004HOCXXX04') FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM supervisor_jefes WHERE inactivado_at IS NULL
  AND supervisor_id = (SELECT id FROM empleados WHERE curp = 'DEMS000004HOCXXX04') AND admin_id = (SELECT id FROM empleados WHERE curp = 'DEMA000004HOCXXX04'));
INSERT INTO supervisor_jefes (id, supervisor_id, admin_id)
SELECT UUID(), (SELECT id FROM empleados WHERE curp = 'DEMS000005HOCXXX05'), (SELECT id FROM empleados WHERE curp = 'DEMA000005HOCXXX05') FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM supervisor_jefes WHERE inactivado_at IS NULL
  AND supervisor_id = (SELECT id FROM empleados WHERE curp = 'DEMS000005HOCXXX05') AND admin_id = (SELECT id FROM empleados WHERE curp = 'DEMA000005HOCXXX05'));

-- demo.admin3 con Integración básica (para ver el plan básico)
UPDATE empleados SET plan = 'BASICO' WHERE curp = 'DEMA000003HOCXXX03';

SELECT
  (SELECT COUNT(*) FROM empresas WHERE rfc LIKE 'DEMO%') AS empresas,
  (SELECT COUNT(*) FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc LIKE 'DEMO%') AS sucursales,
  (SELECT COUNT(*) FROM empleados WHERE curp LIKE 'DEMB%') AS colaboradores,
  (SELECT COUNT(*) FROM empleados WHERE curp LIKE 'DEMA%') AS administradores,
  (SELECT COUNT(*) FROM empleados WHERE curp LIKE 'DEMS%') AS supervisores;
