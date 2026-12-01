import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Plan, SucursalPlan } from './planes.entities';
import { PlanesController } from './planes.controller';
import { PlanesService } from './planes.service';

/** Planes por sucursal: global para que cualquier módulo exija sus permisos. */
@Global()
@Module({
  imports: [TypeOrmModule.forFeature([Plan, SucursalPlan])],
  controllers: [PlanesController],
  providers: [PlanesService],
  exports: [PlanesService],
})
export class PlanesModule {}
