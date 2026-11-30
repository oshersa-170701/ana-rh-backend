import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

export type CodigoPlan = 'BASICO' | 'INTEGRAL';
export type Funcion = 'incidencias' | 'horasExtra' | 'nomina';

/** Catálogo de la cotización (Escenarios 2 y 3). Precios de referencia. */
export const PLANES: Record<CodigoPlan, { nombre: string; precio_mensual: number; funciones: Record<Funcion, boolean> }> = {
  BASICO: {
    nombre: 'Integración básica',
    precio_mensual: 199,
    funciones: { incidencias: false, horasExtra: false, nomina: false },
  },
  INTEGRAL: {
    nombre: 'Solución integral',
    precio_mensual: 367,
    funciones: { incidencias: true, horasExtra: true, nomina: true },
  },
};

export const LIMITE_EMPLEADOS_DEFECTO = 25;

const NOMBRE_FUNCION: Record<Funcion, string> = {
  incidencias: 'el registro de incidencias',
  horasExtra: 'la aprobación de horas extra',
  nomina: 'la prenómina',
};

/** Plan vigente de una empresa (derivado de sus administradores). null = sin administrador. */
export interface PlanEmpresa {
  plan: CodigoPlan;
  nombre: string;
  limite_empleados: number;
  funciones: Record<Funcion, boolean>;
}

/**
 * El superadmin asigna el plan a cada administrador y todo se deriva de ahí:
 * una empresa toma el mejor plan entre sus administradores activos (y el
 * mayor tope de empleados por sucursal). Una empresa sin administrador la
 * opera directamente el superadmin y no tiene restricciones de plan.
 */
@Injectable()
export class PlanesService {
  constructor(private readonly dataSource: DataSource) {}

  async planDeEmpresa(tenantId: string | null | undefined): Promise<PlanEmpresa | null> {
    if (!tenantId) return null;
    const filas: { plan: string | null; limite_empleados: number | null }[] = await this.dataSource.query(
      `SELECT DISTINCT e.id, e.plan, e.limite_empleados
         FROM empleados e
         JOIN supervisor_alcances a ON a.empleado_id = e.id AND a.inactivado_at IS NULL
        WHERE e.tipo_acceso = 'ADMINISTRADOR' AND e.estatus = 1 AND e.acceso_activo = 1 AND a.tenant_id = ?`,
      [tenantId],
    );
    if (!filas.length) return null;
    const plan: CodigoPlan = filas.some((f) => f.plan === 'INTEGRAL') ? 'INTEGRAL' : 'BASICO';
    const limite = Math.max(...filas.map((f) => Number(f.limite_empleados) || LIMITE_EMPLEADOS_DEFECTO));
    return { plan, nombre: PLANES[plan].nombre, limite_empleados: limite, funciones: PLANES[plan].funciones };
  }

  /** 403 si el plan de la empresa no incluye la función. */
  async exigirFuncion(tenantId: string | null | undefined, funcion: Funcion): Promise<void> {
    const plan = await this.planDeEmpresa(tenantId);
    if (plan && !plan.funciones[funcion]) {
      throw new ForbiddenException({
        statusCode: 403,
        codigo: 'PLAN_NO_INCLUYE',
        message: `El plan ${plan.nombre} no incluye ${NOMBRE_FUNCION[funcion]}. Pide al administrador del sistema cambiar a Solución integral.`,
      });
    }
  }

  /** 400 si la sucursal ya tiene el tope de colaboradores activos de su plan. */
  async validarCupo(tenantId: string | null | undefined, sucursalId: string | null | undefined, excluirEmpleadoId?: string) {
    if (!sucursalId) return;
    const plan = await this.planDeEmpresa(tenantId);
    if (!plan) return;
    const [{ total }] = await this.dataSource.query(
      'SELECT COUNT(*) AS total FROM empleados WHERE sucursal_id = ? AND estatus = 1 AND id <> ?',
      [sucursalId, excluirEmpleadoId ?? ''],
    );
    if (Number(total) >= plan.limite_empleados) {
      throw new BadRequestException(
        `La sucursal ya tiene ${total} colaboradores activos, el tope de su plan (${plan.limite_empleados}). Inactiva a alguien o pide al administrador del sistema ampliar el tope.`,
      );
    }
  }
}
