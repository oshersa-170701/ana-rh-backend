-- Corrige checadas guardadas con la fecha UTC en lugar de la local (ANA RH)
--
-- Antes del 2026-11-29 el kiosco calculaba la fecha con toISOString() (UTC):
-- una checada hecha en la noche en México quedaba con la fecha del día siguiente.
-- Se detectan porque la hora local guardada coincide con created_at (UTC) − 6 h,
-- pero la fecha quedó en el día UTC. México centro no tiene horario de verano
-- desde 2022, así que el desfase es siempre de 6 horas.
--
-- Cada corrección queda en asistencias_correcciones (realizado_por = 'sistema').
-- Es idempotente: una segunda ejecución ya no encuentra registros.
--   docker exec -i ana_db_container sh -c 'mysql -uroot -p"$MYSQL_ROOT_PASSWORD" ana_rh_db' < database/migrations/2026-11-29_corregir_fechas_utc.sql

START TRANSACTION;

DROP TEMPORARY TABLE IF EXISTS fechas_utc;
CREATE TEMPORARY TABLE fechas_utc AS
SELECT a.id, a.tenant_id, a.empleado_id, a.tipo_evento, a.hora,
       a.fecha AS fecha_anterior,
       DATE(a.created_at - INTERVAL 6 HOUR) AS fecha_nueva
FROM asistencias a
WHERE a.created_at IS NOT NULL
  AND a.fecha = DATE(a.created_at)
  AND a.fecha <> DATE(a.created_at - INTERVAL 6 HOUR)
  AND ABS(TIME_TO_SEC(TIMEDIFF(TIME(a.created_at - INTERVAL 6 HOUR), a.hora))) <= 120;

SELECT fecha_anterior, fecha_nueva, tipo_evento, hora FROM fechas_utc ORDER BY fecha_anterior, hora;

INSERT INTO asistencias_correcciones
  (id, tenant_id, empleado_id, asistencia_id, fecha, tipo_evento, accion,
   hora_anterior, hora_nueva, motivo, realizado_por, realizado_por_rol, realizado_por_nombre)
SELECT UUID(), f.tenant_id, f.empleado_id, f.id, f.fecha_nueva, f.tipo_evento, 'EDITAR',
       f.hora, f.hora,
       CONCAT('Ajuste automático: la fecha se guardó en UTC (', f.fecha_anterior,
              ') y se corrigió a la fecha local (', f.fecha_nueva, ').'),
       'sistema', 'sistema', 'Sistema'
FROM fechas_utc f;

UPDATE asistencias a
JOIN fechas_utc f ON f.id = a.id
SET a.fecha = f.fecha_nueva,
    a.motivo_correccion = CONCAT('Fecha corregida por desfase UTC (antes ', f.fecha_anterior, ')');

DROP TEMPORARY TABLE fechas_utc;

COMMIT;
