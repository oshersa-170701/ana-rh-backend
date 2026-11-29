import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { JwtPayload } from './auth.types';
import { assertSucursal, assertTenant, filtroAlcance, veTodaLaEmpresa } from './tenant';

const A = '11111111-1111-4111-8111-111111111111';
const B = '22222222-2222-4222-8222-222222222222';
const C = '33333333-3333-4333-8333-333333333333';
const SUC_A1 = 'a1a1a1a1-0000-4000-8000-000000000001';
const SUC_A2 = 'a2a2a2a2-0000-4000-8000-000000000002';

const superadmin: JwtPayload = { sub: 's', rol: 'superadmin' };
const admin: JwtPayload = { sub: 'u', rol: 'admin_empresa', tenants: [A, B] };
const adminUnaEmpresa: JwtPayload = { sub: 'u1', rol: 'admin_empresa', tenants: [A] };
const supSucursal: JwtPayload = { sub: 'e', rol: 'admin_sucursal', tenant_id: A, sucursal_id: SUC_A1, alcance: 'SUCURSAL' };
const supEmpresa: JwtPayload = { sub: 'e2', rol: 'admin_sucursal', tenant_id: A, sucursal_id: SUC_A1, alcance: 'EMPRESA' };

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
    it('el supervisor solo a su empresa', () => {
      expect(() => assertTenant(supSucursal, A)).not.toThrow();
      expect(() => assertTenant(supSucursal, B)).toThrow(ForbiddenException);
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
      expect(() => assertSucursal(supEmpresa, B, SUC_A2)).toThrow(ForbiddenException);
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
    it('administrador con varias empresas debe elegir una', () => {
      expect(() => filtroAlcance(admin, {})).toThrow(BadRequestException);
      expect(filtroAlcance(admin, { tenant_id: B })).toEqual({ tenant_id: B });
    });
    it('administrador con una empresa la usa por defecto', () => {
      expect(filtroAlcance(adminUnaEmpresa, {})).toEqual({ tenant_id: A });
    });
    it('administrador no puede pedir una empresa ajena', () => {
      expect(() => filtroAlcance(admin, { tenant_id: C })).toThrow(ForbiddenException);
    });
    it('supervisor de sucursal: siempre su empresa y sucursal', () => {
      expect(filtroAlcance(supSucursal, {})).toEqual({ tenant_id: A, sucursal_id: SUC_A1 });
      expect(() => filtroAlcance(supSucursal, { sucursal_id: SUC_A2 })).toThrow(ForbiddenException);
      expect(() => filtroAlcance(supSucursal, { tenant_id: B })).toThrow(ForbiddenException);
    });
    it('supervisor de empresa: toda su empresa o la sucursal que pida', () => {
      expect(filtroAlcance(supEmpresa, {})).toEqual({ tenant_id: A });
      expect(filtroAlcance(supEmpresa, { sucursal_id: SUC_A2 })).toEqual({ tenant_id: A, sucursal_id: SUC_A2 });
    });
  });

  it('veTodaLaEmpresa', () => {
    expect(veTodaLaEmpresa(superadmin)).toBe(true);
    expect(veTodaLaEmpresa(admin)).toBe(true);
    expect(veTodaLaEmpresa(supEmpresa)).toBe(true);
    expect(veTodaLaEmpresa(supSucursal)).toBe(false);
  });
});
