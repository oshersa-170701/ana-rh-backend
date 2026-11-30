import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { JwtPayload } from './auth.types';
import {
  assertSucursal,
  assertTenant,
  empresaDelPedido,
  filtroAlcance,
  sucursalesPermitidas,
  veTodaLaEmpresa,
} from './tenant';

const A = '11111111-1111-4111-8111-111111111111';
const B = '22222222-2222-4222-8222-222222222222';
const C = '33333333-3333-4333-8333-333333333333';
const SUC_A1 = 'a1a1a1a1-0000-4000-8000-000000000001';
const SUC_A2 = 'a2a2a2a2-0000-4000-8000-000000000002';
const SUC_A3 = 'a3a3a3a3-0000-4000-8000-000000000003';
const SUC_B1 = 'b1b1b1b1-0000-4000-8000-000000000001';

const superadmin: JwtPayload = { sub: 's', rol: 'superadmin' };
const admin: JwtPayload = { sub: 'u', rol: 'admin_empresa', tenants: [A, B] };
const adminUnaEmpresa: JwtPayload = { sub: 'u1', rol: 'admin_empresa', tenants: [A] };
const sup = (alcances: JwtPayload['alcances']): JwtPayload => ({ sub: 'e', rol: 'admin_sucursal', alcances });
const supSucursal = sup([{ tenant_id: A, sucursal_id: SUC_A1 }]);
const supEmpresa = sup([{ tenant_id: A, sucursal_id: null }]);
// Dos sucursales de A y toda la empresa B
const supMixto = sup([
  { tenant_id: A, sucursal_id: SUC_A1 },
  { tenant_id: A, sucursal_id: SUC_A2 },
  { tenant_id: B, sucursal_id: null },
]);

describe('alcance por rol', () => {
  describe('assertTenant', () => {
    it('el superadmin entra a cualquier empresa', () => {
      expect(() => assertTenant(superadmin, C)).not.toThrow();
    });
    it('el administrador solo a las suyas', () => {
      expect(() => assertTenant(admin, A)).not.toThrow();
      expect(() => assertTenant(admin, B)).not.toThrow();
      expect(() => assertTenant(admin, C)).toThrow(ForbiddenException);
    });
    it('un administrador sin empresas no entra a ninguna', () => {
      expect(() => assertTenant({ sub: 'x', rol: 'admin_empresa', tenants: [] }, A)).toThrow(ForbiddenException);
    });
    it('el supervisor solo a las empresas que supervisa', () => {
      expect(() => assertTenant(supMixto, A)).not.toThrow();
      expect(() => assertTenant(supMixto, B)).not.toThrow();
      expect(() => assertTenant(supMixto, C)).toThrow(ForbiddenException);
    });
    it('un supervisor sin alcances no ve nada', () => {
      expect(() => assertTenant(sup([]), A)).toThrow(ForbiddenException);
    });
    it('un recurso sin empresa no es de nadie (salvo superadmin)', () => {
      expect(() => assertTenant(admin, null)).toThrow(ForbiddenException);
    });
  });

  describe('assertSucursal', () => {
    it('el supervisor de sucursal no ve otra sucursal de su empresa', () => {
      expect(() => assertSucursal(supSucursal, A, SUC_A1)).not.toThrow();
      expect(() => assertSucursal(supSucursal, A, SUC_A2)).toThrow(ForbiddenException);
    });
    it('el supervisor de empresa ve todas las sucursales de su empresa, no otra empresa', () => {
      expect(() => assertSucursal(supEmpresa, A, SUC_A2)).not.toThrow();
      expect(() => assertSucursal(supEmpresa, B, SUC_B1)).toThrow(ForbiddenException);
    });
    it('supervisor con varias sucursales y otra empresa completa', () => {
      expect(() => assertSucursal(supMixto, A, SUC_A1)).not.toThrow();
      expect(() => assertSucursal(supMixto, A, SUC_A2)).not.toThrow();
      expect(() => assertSucursal(supMixto, A, SUC_A3)).toThrow(ForbiddenException);
      expect(() => assertSucursal(supMixto, B, SUC_B1)).not.toThrow();
    });
    it('el administrador ve cualquier sucursal de sus empresas', () => {
      expect(() => assertSucursal(admin, B, SUC_A2)).not.toThrow();
    });
  });

  describe('filtroAlcance', () => {
    it('superadmin: lo que pida, vacío = todo', () => {
      expect(filtroAlcance(superadmin, {})).toEqual({});
      expect(filtroAlcance(superadmin, { tenant_id: C })).toEqual({ tenant_id: C });
    });
    it('con varias empresas debe elegir una', () => {
      expect(() => filtroAlcance(admin, {})).toThrow(BadRequestException);
      expect(() => filtroAlcance(supMixto, {})).toThrow(BadRequestException);
      expect(filtroAlcance(admin, { tenant_id: B })).toEqual({ tenant_id: B });
    });
    it('con una empresa la usa por defecto', () => {
      expect(filtroAlcance(adminUnaEmpresa, {})).toEqual({ tenant_id: A });
    });
    it('no puede pedir una empresa ajena', () => {
      expect(() => filtroAlcance(admin, { tenant_id: C })).toThrow(ForbiddenException);
    });
    it('supervisor de una sucursal: siempre esa', () => {
      expect(filtroAlcance(supSucursal, {})).toEqual({ tenant_id: A, sucursal_id: SUC_A1 });
      expect(() => filtroAlcance(supSucursal, { sucursal_id: SUC_A2 })).toThrow(ForbiddenException);
      expect(() => filtroAlcance(supSucursal, { tenant_id: B })).toThrow(ForbiddenException);
    });
    it('supervisor de empresa: toda su empresa o la sucursal que pida', () => {
      expect(filtroAlcance(supEmpresa, {})).toEqual({ tenant_id: A });
      expect(filtroAlcance(supEmpresa, { sucursal_id: SUC_A2 })).toEqual({ tenant_id: A, sucursal_id: SUC_A2 });
    });
    it('supervisor con varias sucursales elige una de las suyas', () => {
      expect(() => filtroAlcance(supMixto, { tenant_id: A })).toThrow(BadRequestException);
      expect(filtroAlcance(supMixto, { tenant_id: A, sucursal_id: SUC_A2 })).toEqual({ tenant_id: A, sucursal_id: SUC_A2 });
      expect(() => filtroAlcance(supMixto, { tenant_id: A, sucursal_id: SUC_A3 })).toThrow(ForbiddenException);
      expect(filtroAlcance(supMixto, { tenant_id: B })).toEqual({ tenant_id: B });
    });
  });

  it('sucursalesPermitidas y empresaDelPedido', () => {
    expect(sucursalesPermitidas(supMixto, A)).toEqual([SUC_A1, SUC_A2]);
    expect(sucursalesPermitidas(supMixto, B)).toBeNull();
    expect(sucursalesPermitidas(supMixto, C)).toEqual([]);
    expect(empresaDelPedido(supSucursal, {})).toBe(A);
  });

  it('veTodaLaEmpresa por empresa', () => {
    expect(veTodaLaEmpresa(superadmin, C)).toBe(true);
    expect(veTodaLaEmpresa(admin, A)).toBe(true);
    expect(veTodaLaEmpresa(supEmpresa, A)).toBe(true);
    expect(veTodaLaEmpresa(supSucursal, A)).toBe(false);
    expect(veTodaLaEmpresa(supMixto, A)).toBe(false);
    expect(veTodaLaEmpresa(supMixto, B)).toBe(true);
    expect(veTodaLaEmpresa(supMixto, C)).toBe(false);
  });
});
