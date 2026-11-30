-- Datos de ejemplo: 10 empresas, 20 sucursales, 30 colaboradores, 5 administradores y 5 supervisores.
-- SOLO ENTORNO LOCAL. Generado; se puede volver a correr (no duplica: revisa RFC/CURP).
--   docker exec -i ana_db_container sh -c 'mysql -uroot -p"$MYSQL_ROOT_PASSWORD" --default-character-set=utf8mb4 ana_rh_db' < database/seeds/demo_roles.sql
--
-- Cuentas de prueba (contraseña de todas: DemoAnaRh2026):
--   demo.admin1  ADMINISTRADOR  2 empresas completas
--   demo.admin2  ADMINISTRADOR  2 empresas completas
--   demo.admin3  ADMINISTRADOR  2 empresas completas
--   demo.admin4  ADMINISTRADOR  2 empresas completas
--   demo.admin5  ADMINISTRADOR  2 empresas completas
--   demo.sup1    SUPERVISOR     3 alcances (empresa completa + sucursal)
--   demo.sup2    SUPERVISOR     2 alcances (empresa completa + sucursal)
--   demo.sup3    SUPERVISOR     2 alcances (empresa completa + sucursal)
--   demo.sup4    SUPERVISOR     2 alcances (empresa completa + sucursal)
--   demo.sup5    SUPERVISOR     2 alcances (empresa completa + sucursal)
-- Las empresas tienen RFC que empieza con DEMO; los empleados, CURP que empieza con DEM.

SET NAMES utf8mb4;

INSERT INTO empresas (id, nombre, rfc, estatus)
SELECT '2c5c1ffe-e8b7-414f-88dd-b58d1f744bc0', 'Abarrotes La Esperanza', 'DEMO260101A01', 1 FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM empresas WHERE rfc = 'DEMO260101A01');
INSERT INTO sucursales (id, tenant_id, nombre, direccion, activo)
SELECT '5f78745f-71c4-42de-b841-05ad1b1211bb', (SELECT id FROM empresas WHERE rfc = 'DEMO260101A01'), 'Centro', 'Av. Centro #100', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260101A01' AND su.nombre = 'Centro');
INSERT INTO sucursales (id, tenant_id, nombre, direccion, activo)
SELECT '85c6de21-de39-4fbb-ad41-5c83729763ce', (SELECT id FROM empresas WHERE rfc = 'DEMO260101A01'), 'Norte', 'Av. Norte #100', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260101A01' AND su.nombre = 'Norte');

INSERT INTO empresas (id, nombre, rfc, estatus)
SELECT '27e63752-2bd1-4ba2-883f-ee32e4d03702', 'Ferretería El Tornillo', 'DEMO260102A02', 1 FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM empresas WHERE rfc = 'DEMO260102A02');
INSERT INTO sucursales (id, tenant_id, nombre, direccion, activo)
SELECT 'fefbbaed-c39f-4f64-9855-bc3c6b96523a', (SELECT id FROM empresas WHERE rfc = 'DEMO260102A02'), 'Centro', 'Av. Centro #101', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260102A02' AND su.nombre = 'Centro');
INSERT INTO sucursales (id, tenant_id, nombre, direccion, activo)
SELECT 'd962da16-355a-4d51-94bd-827d4ff3a619', (SELECT id FROM empresas WHERE rfc = 'DEMO260102A02'), 'Norte', 'Av. Norte #101', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260102A02' AND su.nombre = 'Norte');

INSERT INTO empresas (id, nombre, rfc, estatus)
SELECT '02d9a179-3578-4146-8757-d08278fe6c2a', 'Farmacias Salud Total', 'DEMO260103A03', 1 FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM empresas WHERE rfc = 'DEMO260103A03');
INSERT INTO sucursales (id, tenant_id, nombre, direccion, activo)
SELECT 'b8fa0026-ea32-494a-8d61-b4c38598de1f', (SELECT id FROM empresas WHERE rfc = 'DEMO260103A03'), 'Centro', 'Av. Centro #102', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260103A03' AND su.nombre = 'Centro');
INSERT INTO sucursales (id, tenant_id, nombre, direccion, activo)
SELECT '2e48b557-1fbb-4139-a3fb-9b546daa5786', (SELECT id FROM empresas WHERE rfc = 'DEMO260103A03'), 'Norte', 'Av. Norte #102', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260103A03' AND su.nombre = 'Norte');

INSERT INTO empresas (id, nombre, rfc, estatus)
SELECT '3abfa848-4e5c-4f1e-a86f-db98a522d30a', 'Panadería San Ángel', 'DEMO260104A04', 1 FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM empresas WHERE rfc = 'DEMO260104A04');
INSERT INTO sucursales (id, tenant_id, nombre, direccion, activo)
SELECT '9f0fd641-e1ca-4f4f-b7db-8556a52dd445', (SELECT id FROM empresas WHERE rfc = 'DEMO260104A04'), 'Centro', 'Av. Centro #103', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260104A04' AND su.nombre = 'Centro');
INSERT INTO sucursales (id, tenant_id, nombre, direccion, activo)
SELECT '9bfb1e70-159d-4285-840a-05cf04c98b50', (SELECT id FROM empresas WHERE rfc = 'DEMO260104A04'), 'Norte', 'Av. Norte #103', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260104A04' AND su.nombre = 'Norte');

INSERT INTO empresas (id, nombre, rfc, estatus)
SELECT '488d627e-77dc-4306-a3b6-9c1576ceae31', 'Transportes del Sureste', 'DEMO260105A05', 1 FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM empresas WHERE rfc = 'DEMO260105A05');
INSERT INTO sucursales (id, tenant_id, nombre, direccion, activo)
SELECT '56afad78-02e3-4e33-824f-9fcff17fc0dd', (SELECT id FROM empresas WHERE rfc = 'DEMO260105A05'), 'Centro', 'Av. Centro #104', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260105A05' AND su.nombre = 'Centro');
INSERT INTO sucursales (id, tenant_id, nombre, direccion, activo)
SELECT '5c785093-176f-4d6e-9002-9dc92b019634', (SELECT id FROM empresas WHERE rfc = 'DEMO260105A05'), 'Norte', 'Av. Norte #104', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260105A05' AND su.nombre = 'Norte');

INSERT INTO empresas (id, nombre, rfc, estatus)
SELECT '1150ec62-92cc-44d6-8b92-9d7f2407ec76', 'Papelería Escolar Plus', 'DEMO260106A06', 1 FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM empresas WHERE rfc = 'DEMO260106A06');
INSERT INTO sucursales (id, tenant_id, nombre, direccion, activo)
SELECT '45647b8b-7dbf-4f3b-9aed-f28d5263d739', (SELECT id FROM empresas WHERE rfc = 'DEMO260106A06'), 'Centro', 'Av. Centro #105', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260106A06' AND su.nombre = 'Centro');
INSERT INTO sucursales (id, tenant_id, nombre, direccion, activo)
SELECT 'e601e889-5a55-471f-bd3c-ce74f4fa1d30', (SELECT id FROM empresas WHERE rfc = 'DEMO260106A06'), 'Norte', 'Av. Norte #105', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260106A06' AND su.nombre = 'Norte');

INSERT INTO empresas (id, nombre, rfc, estatus)
SELECT '1be314d9-65ed-4d87-87da-9c83e49590e3', 'Restaurante El Fogón', 'DEMO260107A07', 1 FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM empresas WHERE rfc = 'DEMO260107A07');
INSERT INTO sucursales (id, tenant_id, nombre, direccion, activo)
SELECT 'f5dee40c-95a9-497d-9095-6da2afe200e3', (SELECT id FROM empresas WHERE rfc = 'DEMO260107A07'), 'Centro', 'Av. Centro #106', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260107A07' AND su.nombre = 'Centro');
INSERT INTO sucursales (id, tenant_id, nombre, direccion, activo)
SELECT 'fc7cdca4-8391-48c1-a444-919dbaee0140', (SELECT id FROM empresas WHERE rfc = 'DEMO260107A07'), 'Norte', 'Av. Norte #106', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260107A07' AND su.nombre = 'Norte');

INSERT INTO empresas (id, nombre, rfc, estatus)
SELECT '628dd61a-2068-4652-a288-63bed72a6fad', 'Moda Viva Boutique', 'DEMO260108A08', 1 FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM empresas WHERE rfc = 'DEMO260108A08');
INSERT INTO sucursales (id, tenant_id, nombre, direccion, activo)
SELECT 'ba1ec17d-77a8-4a69-ba8f-50082ebb771e', (SELECT id FROM empresas WHERE rfc = 'DEMO260108A08'), 'Centro', 'Av. Centro #107', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260108A08' AND su.nombre = 'Centro');
INSERT INTO sucursales (id, tenant_id, nombre, direccion, activo)
SELECT '67fe00c3-636f-44d9-836f-fe61d5fe5ef4', (SELECT id FROM empresas WHERE rfc = 'DEMO260108A08'), 'Norte', 'Av. Norte #107', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260108A08' AND su.nombre = 'Norte');

INSERT INTO empresas (id, nombre, rfc, estatus)
SELECT '6ca7ba6d-a43f-4c29-84e6-048727dca439', 'Taller Mecánico Rápido', 'DEMO260109A09', 1 FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM empresas WHERE rfc = 'DEMO260109A09');
INSERT INTO sucursales (id, tenant_id, nombre, direccion, activo)
SELECT '4d862773-a04c-4aa4-984f-3535f419cbc5', (SELECT id FROM empresas WHERE rfc = 'DEMO260109A09'), 'Centro', 'Av. Centro #108', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260109A09' AND su.nombre = 'Centro');
INSERT INTO sucursales (id, tenant_id, nombre, direccion, activo)
SELECT '4c72b2f9-0361-4ec4-93b5-c08a1ac06bcb', (SELECT id FROM empresas WHERE rfc = 'DEMO260109A09'), 'Norte', 'Av. Norte #108', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260109A09' AND su.nombre = 'Norte');

INSERT INTO empresas (id, nombre, rfc, estatus)
SELECT '8df218d6-b82d-48c7-a148-702b2364f0a7', 'Lavandería Burbujas', 'DEMO260110A10', 1 FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM empresas WHERE rfc = 'DEMO260110A10');
INSERT INTO sucursales (id, tenant_id, nombre, direccion, activo)
SELECT '8d5aee54-ac99-41ed-8a1a-5e246d9dae7c', (SELECT id FROM empresas WHERE rfc = 'DEMO260110A10'), 'Centro', 'Av. Centro #109', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260110A10' AND su.nombre = 'Centro');
INSERT INTO sucursales (id, tenant_id, nombre, direccion, activo)
SELECT '6cb6a434-c211-455c-b211-968ce5068dcf', (SELECT id FROM empresas WHERE rfc = 'DEMO260110A10'), 'Norte', 'Av. Norte #109', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260110A10' AND su.nombre = 'Norte');

INSERT INTO empleados (id, tenant_id, sucursal_id, nombre_completo, curp, salario_diario, puesto, estatus)
SELECT 'd4656be1-fe84-49de-8002-bbc23ced795e', (SELECT id FROM empresas WHERE rfc = 'DEMO260101A01'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260101A01' AND su.nombre = 'Centro'), 'CARLOS MÉNDEZ RUIZ', 'DEMB000001HOCXXX01', 350, 'Cajero', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM empleados WHERE curp = 'DEMB000001HOCXXX01');

INSERT INTO empleados (id, tenant_id, sucursal_id, nombre_completo, curp, salario_diario, puesto, estatus)
SELECT '4c512f9f-17bb-4a85-80a5-6c25cbc74cf0', (SELECT id FROM empresas WHERE rfc = 'DEMO260101A01'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260101A01' AND su.nombre = 'Norte'), 'PATRICIA OCHOA LEÓN', 'DEMB000002HOCXXX02', 390, 'Vendedor', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM empleados WHERE curp = 'DEMB000002HOCXXX02');

INSERT INTO empleados (id, tenant_id, sucursal_id, nombre_completo, curp, salario_diario, puesto, estatus)
SELECT 'bafe991f-aca2-4ccb-a1cf-0f467774cafc', (SELECT id FROM empresas WHERE rfc = 'DEMO260101A01'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260101A01' AND su.nombre = 'Centro'), 'RICARDO VÁZQUEZ MORA', 'DEMB000003HOCXXX03', 430, 'Almacén', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM empleados WHERE curp = 'DEMB000003HOCXXX03');

INSERT INTO empleados (id, tenant_id, sucursal_id, nombre_completo, curp, salario_diario, puesto, estatus)
SELECT '458da72d-db3e-4e0a-a7ff-2feebf963a81', (SELECT id FROM empresas WHERE rfc = 'DEMO260102A02'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260102A02' AND su.nombre = 'Centro'), 'ELENA GUZMÁN RÍOS', 'DEMB000004HOCXXX04', 470, 'Vendedor', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM empleados WHERE curp = 'DEMB000004HOCXXX04');

INSERT INTO empleados (id, tenant_id, sucursal_id, nombre_completo, curp, salario_diario, puesto, estatus)
SELECT '1fd8a374-b67e-4e08-9df0-ac7dab528827', (SELECT id FROM empresas WHERE rfc = 'DEMO260102A02'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260102A02' AND su.nombre = 'Norte'), 'FERNANDO ORTIZ LARA', 'DEMB000005HOCXXX05', 510, 'Almacén', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM empleados WHERE curp = 'DEMB000005HOCXXX05');

INSERT INTO empleados (id, tenant_id, sucursal_id, nombre_completo, curp, salario_diario, puesto, estatus)
SELECT 'fa91fefe-ce26-42ca-a2ed-e87daea6a8ff', (SELECT id FROM empresas WHERE rfc = 'DEMO260102A02'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260102A02' AND su.nombre = 'Centro'), 'GABRIELA PINEDA CRUZ', 'DEMB000006HOCXXX06', 550, 'Encargado', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM empleados WHERE curp = 'DEMB000006HOCXXX06');

INSERT INTO empleados (id, tenant_id, sucursal_id, nombre_completo, curp, salario_diario, puesto, estatus)
SELECT '4e3d803e-8e34-4e79-b270-b45f2b629847', (SELECT id FROM empresas WHERE rfc = 'DEMO260103A03'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260103A03' AND su.nombre = 'Centro'), 'RAÚL DOMÍNGUEZ PAZ', 'DEMB000007HOCXXX07', 350, 'Almacén', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM empleados WHERE curp = 'DEMB000007HOCXXX07');

INSERT INTO empleados (id, tenant_id, sucursal_id, nombre_completo, curp, salario_diario, puesto, estatus)
SELECT '7d960604-a523-4ad5-b0e6-7570e0227d13', (SELECT id FROM empresas WHERE rfc = 'DEMO260103A03'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260103A03' AND su.nombre = 'Norte'), 'DANIELA IBARRA SOTO', 'DEMB000008HOCXXX08', 390, 'Encargado', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM empleados WHERE curp = 'DEMB000008HOCXXX08');

INSERT INTO empleados (id, tenant_id, sucursal_id, nombre_completo, curp, salario_diario, puesto, estatus)
SELECT 'b4e05baa-3010-4490-b6b7-31d6d722b39d', (SELECT id FROM empresas WHERE rfc = 'DEMO260103A03'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260103A03' AND su.nombre = 'Centro'), 'ÓSCAR MEDINA LUNA', 'DEMB000009HOCXXX09', 430, 'Auxiliar', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM empleados WHERE curp = 'DEMB000009HOCXXX09');

INSERT INTO empleados (id, tenant_id, sucursal_id, nombre_completo, curp, salario_diario, puesto, estatus)
SELECT '8e35dc40-d25f-4609-a0ab-1a0d178c1ee6', (SELECT id FROM empresas WHERE rfc = 'DEMO260104A04'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260104A04' AND su.nombre = 'Centro'), 'KARLA NAVARRO GIL', 'DEMB000010HOCXXX10', 470, 'Encargado', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM empleados WHERE curp = 'DEMB000010HOCXXX10');

INSERT INTO empleados (id, tenant_id, sucursal_id, nombre_completo, curp, salario_diario, puesto, estatus)
SELECT '1c6952f3-7979-45bd-8a46-7eb4c0d22744', (SELECT id FROM empresas WHERE rfc = 'DEMO260104A04'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260104A04' AND su.nombre = 'Norte'), 'LUIS ÁNGEL ROJAS', 'DEMB000011HOCXXX11', 510, 'Auxiliar', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM empleados WHERE curp = 'DEMB000011HOCXXX11');

INSERT INTO empleados (id, tenant_id, sucursal_id, nombre_completo, curp, salario_diario, puesto, estatus)
SELECT '632e35ae-acf0-41e6-8ce6-ae4abbfd12eb', (SELECT id FROM empresas WHERE rfc = 'DEMO260104A04'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260104A04' AND su.nombre = 'Centro'), 'MARIANA CORTÉS VEGA', 'DEMB000012HOCXXX12', 550, 'Chofer', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM empleados WHERE curp = 'DEMB000012HOCXXX12');

INSERT INTO empleados (id, tenant_id, sucursal_id, nombre_completo, curp, salario_diario, puesto, estatus)
SELECT '270c956c-dfe0-468a-acc1-228f1f1d0889', (SELECT id FROM empresas WHERE rfc = 'DEMO260105A05'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260105A05' AND su.nombre = 'Centro'), 'IVÁN HERRERA SOLÍS', 'DEMB000013HOCXXX13', 350, 'Auxiliar', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM empleados WHERE curp = 'DEMB000013HOCXXX13');

INSERT INTO empleados (id, tenant_id, sucursal_id, nombre_completo, curp, salario_diario, puesto, estatus)
SELECT '73a6e3ea-74f7-4f30-97c3-60d90454c064', (SELECT id FROM empresas WHERE rfc = 'DEMO260105A05'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260105A05' AND su.nombre = 'Norte'), 'PAOLA JIMÉNEZ ARIAS', 'DEMB000014HOCXXX14', 390, 'Chofer', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM empleados WHERE curp = 'DEMB000014HOCXXX14');

INSERT INTO empleados (id, tenant_id, sucursal_id, nombre_completo, curp, salario_diario, puesto, estatus)
SELECT 'd5a791d5-c12a-4178-a41b-3fc296fb8099', (SELECT id FROM empresas WHERE rfc = 'DEMO260105A05'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260105A05' AND su.nombre = 'Centro'), 'TOMÁS FUENTES REY', 'DEMB000015HOCXXX15', 430, 'Cajero', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM empleados WHERE curp = 'DEMB000015HOCXXX15');

INSERT INTO empleados (id, tenant_id, sucursal_id, nombre_completo, curp, salario_diario, puesto, estatus)
SELECT '33b3c3c3-1fcc-40a2-9542-aaa5c9e0aa54', (SELECT id FROM empresas WHERE rfc = 'DEMO260106A06'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260106A06' AND su.nombre = 'Centro'), 'ROCÍO SALAZAR MENA', 'DEMB000016HOCXXX16', 470, 'Chofer', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM empleados WHERE curp = 'DEMB000016HOCXXX16');

INSERT INTO empleados (id, tenant_id, sucursal_id, nombre_completo, curp, salario_diario, puesto, estatus)
SELECT '1914d8bc-c04c-4a51-86b5-081cea4fa657', (SELECT id FROM empresas WHERE rfc = 'DEMO260106A06'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260106A06' AND su.nombre = 'Norte'), 'EMILIO CASTRO NAVA', 'DEMB000017HOCXXX17', 510, 'Cajero', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM empleados WHERE curp = 'DEMB000017HOCXXX17');

INSERT INTO empleados (id, tenant_id, sucursal_id, nombre_completo, curp, salario_diario, puesto, estatus)
SELECT 'cda48869-48bd-4184-b8c4-949f49eb32d8', (SELECT id FROM empresas WHERE rfc = 'DEMO260106A06'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260106A06' AND su.nombre = 'Centro'), 'BRENDA LOZANO RUIZ', 'DEMB000018HOCXXX18', 550, 'Vendedor', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM empleados WHERE curp = 'DEMB000018HOCXXX18');

INSERT INTO empleados (id, tenant_id, sucursal_id, nombre_completo, curp, salario_diario, puesto, estatus)
SELECT '8ebfeaa0-5eb5-4117-800e-eb2262380eea', (SELECT id FROM empresas WHERE rfc = 'DEMO260107A07'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260107A07' AND su.nombre = 'Centro'), 'ADRIÁN PEÑA OCHOA', 'DEMB000019HOCXXX19', 350, 'Cajero', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM empleados WHERE curp = 'DEMB000019HOCXXX19');

INSERT INTO empleados (id, tenant_id, sucursal_id, nombre_completo, curp, salario_diario, puesto, estatus)
SELECT '1711f9d2-3033-49e6-aaac-86c379faa4ff', (SELECT id FROM empresas WHERE rfc = 'DEMO260107A07'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260107A07' AND su.nombre = 'Norte'), 'NATALIA RÍOS BRAVO', 'DEMB000020HOCXXX20', 390, 'Vendedor', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM empleados WHERE curp = 'DEMB000020HOCXXX20');

INSERT INTO empleados (id, tenant_id, sucursal_id, nombre_completo, curp, salario_diario, puesto, estatus)
SELECT 'e8d31481-8968-478a-b041-92e425cd9fa4', (SELECT id FROM empresas WHERE rfc = 'DEMO260107A07'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260107A07' AND su.nombre = 'Centro'), 'SERGIO CAMPOS LIRA', 'DEMB000021HOCXXX21', 430, 'Almacén', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM empleados WHERE curp = 'DEMB000021HOCXXX21');

INSERT INTO empleados (id, tenant_id, sucursal_id, nombre_completo, curp, salario_diario, puesto, estatus)
SELECT '1c3fc335-3551-410b-9ca9-950e2933d4d4', (SELECT id FROM empresas WHERE rfc = 'DEMO260108A08'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260108A08' AND su.nombre = 'Centro'), 'ITZEL ROMERO VELA', 'DEMB000022HOCXXX22', 470, 'Vendedor', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM empleados WHERE curp = 'DEMB000022HOCXXX22');

INSERT INTO empleados (id, tenant_id, sucursal_id, nombre_completo, curp, salario_diario, puesto, estatus)
SELECT '60fb78d3-9990-4bad-9b33-34c1873e12a9', (SELECT id FROM empresas WHERE rfc = 'DEMO260108A08'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260108A08' AND su.nombre = 'Norte'), 'JULIO CÉSAR MORA', 'DEMB000023HOCXXX23', 510, 'Almacén', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM empleados WHERE curp = 'DEMB000023HOCXXX23');

INSERT INTO empleados (id, tenant_id, sucursal_id, nombre_completo, curp, salario_diario, puesto, estatus)
SELECT '63dc588c-3814-46fe-80ef-cf27c62bafaf', (SELECT id FROM empresas WHERE rfc = 'DEMO260108A08'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260108A08' AND su.nombre = 'Centro'), 'ANDREA MOLINA PAZ', 'DEMB000024HOCXXX24', 550, 'Encargado', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM empleados WHERE curp = 'DEMB000024HOCXXX24');

INSERT INTO empleados (id, tenant_id, sucursal_id, nombre_completo, curp, salario_diario, puesto, estatus)
SELECT '6b8f1722-b04c-4c3f-b7ed-c784efb71373', (SELECT id FROM empresas WHERE rfc = 'DEMO260109A09'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260109A09' AND su.nombre = 'Centro'), 'GERARDO SILVA TAPIA', 'DEMB000025HOCXXX25', 350, 'Almacén', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM empleados WHERE curp = 'DEMB000025HOCXXX25');

INSERT INTO empleados (id, tenant_id, sucursal_id, nombre_completo, curp, salario_diario, puesto, estatus)
SELECT '742162bb-4f06-442e-817a-4c7bcac4d7eb', (SELECT id FROM empresas WHERE rfc = 'DEMO260109A09'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260109A09' AND su.nombre = 'Norte'), 'LILIANA ACOSTA REY', 'DEMB000026HOCXXX26', 390, 'Encargado', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM empleados WHERE curp = 'DEMB000026HOCXXX26');

INSERT INTO empleados (id, tenant_id, sucursal_id, nombre_completo, curp, salario_diario, puesto, estatus)
SELECT 'fe37a858-2d1f-4ecc-b299-f0263f864f63', (SELECT id FROM empresas WHERE rfc = 'DEMO260109A09'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260109A09' AND su.nombre = 'Centro'), 'MAURICIO VARGAS GIL', 'DEMB000027HOCXXX27', 430, 'Auxiliar', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM empleados WHERE curp = 'DEMB000027HOCXXX27');

INSERT INTO empleados (id, tenant_id, sucursal_id, nombre_completo, curp, salario_diario, puesto, estatus)
SELECT 'd3cf09cf-8f1e-4330-b94c-dbe871e852c0', (SELECT id FROM empresas WHERE rfc = 'DEMO260110A10'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260110A10' AND su.nombre = 'Centro'), 'FERNANDA LUNA CANO', 'DEMB000028HOCXXX28', 470, 'Encargado', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM empleados WHERE curp = 'DEMB000028HOCXXX28');

INSERT INTO empleados (id, tenant_id, sucursal_id, nombre_completo, curp, salario_diario, puesto, estatus)
SELECT '9ae850df-4323-41bc-80d9-c8e6cb4dd635', (SELECT id FROM empresas WHERE rfc = 'DEMO260110A10'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260110A10' AND su.nombre = 'Norte'), 'ALBERTO REYES SOSA', 'DEMB000029HOCXXX29', 510, 'Auxiliar', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM empleados WHERE curp = 'DEMB000029HOCXXX29');

INSERT INTO empleados (id, tenant_id, sucursal_id, nombre_completo, curp, salario_diario, puesto, estatus)
SELECT 'e0e4c222-9f2e-41cb-8470-b4db6c44e268', (SELECT id FROM empresas WHERE rfc = 'DEMO260110A10'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260110A10' AND su.nombre = 'Centro'), 'XIMENA DUARTE LEAL', 'DEMB000030HOCXXX30', 550, 'Chofer', 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM empleados WHERE curp = 'DEMB000030HOCXXX30');

INSERT INTO empleados (id, tenant_id, sucursal_id, nombre_completo, curp, salario_diario, puesto, estatus, user, password_hash, tipo_acceso, acceso_activo)
SELECT '24281873-98ec-479e-b24c-bce233f88a7d', (SELECT id FROM empresas WHERE rfc = 'DEMO260101A01'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260101A01' AND su.nombre = 'Centro'), 'ADMIN DEMO 1 RAMÍREZ', 'DEMA000001HOCXXX01', 500, 'Administrador', 1, 'demo.admin1', '$2b$10$0/kSNvol7yeyFxn.MsVy5OcIuU5gVsSqU/5TibyisHuh3/ll4nF32', 'ADMINISTRADOR', 1 FROM DUAL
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

INSERT INTO empleados (id, tenant_id, sucursal_id, nombre_completo, curp, salario_diario, puesto, estatus, user, password_hash, tipo_acceso, acceso_activo)
SELECT '0a92b09d-646c-453f-a502-dfa003d47946', (SELECT id FROM empresas WHERE rfc = 'DEMO260103A03'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260103A03' AND su.nombre = 'Centro'), 'ADMIN DEMO 2 TORRES', 'DEMA000002HOCXXX02', 500, 'Administrador', 1, 'demo.admin2', '$2b$10$1KNeHhC9uup.DcSaTOVVheTKkkSuklWmduZRYAtgSHq00dPzjgjMK', 'ADMINISTRADOR', 1 FROM DUAL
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

INSERT INTO empleados (id, tenant_id, sucursal_id, nombre_completo, curp, salario_diario, puesto, estatus, user, password_hash, tipo_acceso, acceso_activo)
SELECT '529adbc2-22bd-4361-8e12-0d9299a4bbfd', (SELECT id FROM empresas WHERE rfc = 'DEMO260105A05'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260105A05' AND su.nombre = 'Centro'), 'ADMIN DEMO 3 SÁNCHEZ', 'DEMA000003HOCXXX03', 500, 'Administrador', 1, 'demo.admin3', '$2b$10$5aaef8keQvLMKHJkR8JD/u/JpmXj8RUoOQkqs.bwCr7H4zE.ei5DO', 'ADMINISTRADOR', 1 FROM DUAL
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

INSERT INTO empleados (id, tenant_id, sucursal_id, nombre_completo, curp, salario_diario, puesto, estatus, user, password_hash, tipo_acceso, acceso_activo)
SELECT '5b819181-669e-4d9b-9387-d205ef5ea461', (SELECT id FROM empresas WHERE rfc = 'DEMO260107A07'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260107A07' AND su.nombre = 'Centro'), 'ADMIN DEMO 4 FLORES', 'DEMA000004HOCXXX04', 500, 'Administrador', 1, 'demo.admin4', '$2b$10$voiLDmJGB4.WzgCLh2uXKOmvhx6WIGZutsDL2180W5tV/LonzDs3i', 'ADMINISTRADOR', 1 FROM DUAL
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

INSERT INTO empleados (id, tenant_id, sucursal_id, nombre_completo, curp, salario_diario, puesto, estatus, user, password_hash, tipo_acceso, acceso_activo)
SELECT '776fc7a3-8c52-4cd0-b0e8-8cf0102ab018', (SELECT id FROM empresas WHERE rfc = 'DEMO260109A09'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260109A09' AND su.nombre = 'Centro'), 'ADMIN DEMO 5 MORALES', 'DEMA000005HOCXXX05', 500, 'Administrador', 1, 'demo.admin5', '$2b$10$Jusf/6JvAdOvU64iECTM5u.fkrKOd87WnL/UKs7/vtyoZaL.u78W2', 'ADMINISTRADOR', 1 FROM DUAL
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

INSERT INTO empleados (id, tenant_id, sucursal_id, nombre_completo, curp, salario_diario, puesto, estatus, user, password_hash, tipo_acceso, acceso_activo)
SELECT 'faf69a90-8942-45bc-97b7-c3e94b83d917', (SELECT id FROM empresas WHERE rfc = 'DEMO260101A01'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260101A01' AND su.nombre = 'Norte'), 'SUPERVISOR DEMO 1 GARCÍA', 'DEMS000001HOCXXX01', 500, 'Supervisor', 1, 'demo.sup1', '$2b$10$yFghIirIoBImOlfuoMz.6.Xn.UJ1h4OI7mW5aFrlpIaQvFP5zUUTi', 'SUPERVISOR', 1 FROM DUAL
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

INSERT INTO empleados (id, tenant_id, sucursal_id, nombre_completo, curp, salario_diario, puesto, estatus, user, password_hash, tipo_acceso, acceso_activo)
SELECT 'e304e9d4-cf58-4476-8eb9-149fc37631a3', (SELECT id FROM empresas WHERE rfc = 'DEMO260103A03'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260103A03' AND su.nombre = 'Norte'), 'SUPERVISOR DEMO 2 LÓPEZ', 'DEMS000002HOCXXX02', 500, 'Supervisor', 1, 'demo.sup2', '$2b$10$Vlvq8XLMBGZN5OSNtmc19.KUwM5uHcUHbr8w9RN2uv3.6FE4t1g3i', 'SUPERVISOR', 1 FROM DUAL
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

INSERT INTO empleados (id, tenant_id, sucursal_id, nombre_completo, curp, salario_diario, puesto, estatus, user, password_hash, tipo_acceso, acceso_activo)
SELECT 'ad18e276-8e02-4217-bcee-924530cd9b0a', (SELECT id FROM empresas WHERE rfc = 'DEMO260105A05'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260105A05' AND su.nombre = 'Norte'), 'SUPERVISOR DEMO 3 MARTÍNEZ', 'DEMS000003HOCXXX03', 500, 'Supervisor', 1, 'demo.sup3', '$2b$10$8SmwfxgAqBuLxkBEnDNPDeflt93wk6dX5pYuY3UI3aSgBBT6POf9i', 'SUPERVISOR', 1 FROM DUAL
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

INSERT INTO empleados (id, tenant_id, sucursal_id, nombre_completo, curp, salario_diario, puesto, estatus, user, password_hash, tipo_acceso, acceso_activo)
SELECT '0c669b36-f415-4612-bf55-f85f11e739ce', (SELECT id FROM empresas WHERE rfc = 'DEMO260107A07'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260107A07' AND su.nombre = 'Norte'), 'SUPERVISOR DEMO 4 HERNÁNDEZ', 'DEMS000004HOCXXX04', 500, 'Supervisor', 1, 'demo.sup4', '$2b$10$b2gv3mOUGinIgfoZ74Q1NOMw.TT2sNnCm9BOWkPN.xoV7lWn.QwS.', 'SUPERVISOR', 1 FROM DUAL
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

INSERT INTO empleados (id, tenant_id, sucursal_id, nombre_completo, curp, salario_diario, puesto, estatus, user, password_hash, tipo_acceso, acceso_activo)
SELECT '586bb225-b972-412f-8049-1c8375cf19d8', (SELECT id FROM empresas WHERE rfc = 'DEMO260109A09'), (SELECT su.id FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc = 'DEMO260109A09' AND su.nombre = 'Norte'), 'SUPERVISOR DEMO 5 PÉREZ', 'DEMS000005HOCXXX05', 500, 'Supervisor', 1, 'demo.sup5', '$2b$10$lVM.nAPcYGxQ1HYG2edhbuxSfBTVSNYxtGAj7i5odxxMdswp1SCwe', 'SUPERVISOR', 1 FROM DUAL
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

SELECT
  (SELECT COUNT(*) FROM empresas WHERE rfc LIKE 'DEMO%') AS empresas,
  (SELECT COUNT(*) FROM sucursales su JOIN empresas em ON em.id = su.tenant_id WHERE em.rfc LIKE 'DEMO%') AS sucursales,
  (SELECT COUNT(*) FROM empleados WHERE curp LIKE 'DEMB%') AS colaboradores,
  (SELECT COUNT(*) FROM empleados WHERE curp LIKE 'DEMA%') AS administradores,
  (SELECT COUNT(*) FROM empleados WHERE curp LIKE 'DEMS%') AS supervisores;
