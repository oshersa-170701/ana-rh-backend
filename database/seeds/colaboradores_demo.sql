-- Colaboradores de ejemplo para probar buscadores y filtros (solo entorno local).
--   docker exec -i ana_db_container sh -c 'mysql -uroot -p"$MYSQL_ROOT_PASSWORD" ana_rh_db' < database/seeds/colaboradores_demo.sql
-- Idempotente (no duplica por CURP). Se identifican porque su CURP empieza con DEMO.
-- Van en la empresa "PRUEBA 1" y su sucursal; dos quedan inactivos.

SET @tenant := '6ba713da-816f-4329-bb34-8c51db2ae729';
SET @sucursal := '6bfb8b79-498c-443e-8cd3-689888b46522';

INSERT INTO empleados (id, tenant_id, sucursal_id, nombre_completo, curp, nss, salario_diario, puesto, estatus)
SELECT UUID(), @tenant, @sucursal, d.nombre, d.curp, d.nss, d.salario, d.puesto, d.estatus
FROM (
  SELECT 'JOSÉ MARTÍNEZ LÓPEZ'       AS nombre, 'DEMO000001HOCXXX01' AS curp, '12345678901' AS nss, 380.00 AS salario, 'Cajero'        AS puesto, 1 AS estatus UNION ALL
  SELECT 'MARÍA FERNANDA RUIZ PÉREZ',          'DEMO000002MOCXXX02', '12345678902', 420.00, 'Vendedora',       1 UNION ALL
  SELECT 'ÁNGEL GÓMEZ PÉREZ',                  'DEMO000003HOCXXX03', '12345678903', 350.00, 'Almacén',         1 UNION ALL
  SELECT 'LUCÍA HERNÁNDEZ DÍAZ',               'DEMO000004MOCXXX04', '12345678904', 380.00, 'Cajera',          1 UNION ALL
  SELECT 'ANDRÉS NÚÑEZ ORTEGA',                'DEMO000005HOCXXX05', '12345678905', 330.00, 'Seguridad',       0 UNION ALL
  SELECT 'SOFÍA RAMÍREZ CRUZ',                 'DEMO000006MOCXXX06', '12345678906', 650.00, 'Gerente',         1 UNION ALL
  SELECT 'JESÚS TORRES VEGA',                  'DEMO000007HOCXXX07', '12345678907', 350.00, 'Almacén',         1 UNION ALL
  SELECT 'ANA PATRICIA MORALES SÁNCHEZ',       'DEMO000008MOCXXX08', '12345678908', 360.00, 'Recepción',       0 UNION ALL
  SELECT 'HÉCTOR SALINAS IBARRA',              'DEMO000009HOCXXX09', '12345678909', 420.00, 'Vendedor',        1 UNION ALL
  SELECT 'VALERIA CASTILLO RÍOS',              'DEMO000010MOCXXX10', '12345678910', 560.00, 'Contadora',       1 UNION ALL
  SELECT 'DIEGO FERNÁNDEZ SOTO',               'DEMO000011HOCXXX11', '12345678911', 400.00, 'Chofer',          1 UNION ALL
  SELECT 'MÓNICA AGUILAR REYES',               'DEMO000012MOCXXX12', '12345678912', 420.00, 'Vendedora',       1
) d
WHERE NOT EXISTS (SELECT 1 FROM empleados e WHERE e.curp = d.curp);

SELECT COUNT(*) AS colaboradores_demo, SUM(estatus = 0) AS inactivos FROM empleados WHERE curp LIKE 'DEMO%';
