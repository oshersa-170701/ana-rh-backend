import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Kiosco } from './entities/kiosco.entity';
import { KioscosService } from './kioscos.service';
import { KioscosController } from './kioscos.controller';
import { KioscoGuard } from './kiosco.guard';
import { Sucursale } from '../sucursales/entities/sucursales.entity';

/** Global para que asistencias y empleados puedan usar KioscoGuard. */
@Global()
@Module({
  imports: [TypeOrmModule.forFeature([Kiosco, Sucursale])],
  controllers: [KioscosController],
  providers: [KioscosService, KioscoGuard],
  exports: [KioscosService, KioscoGuard],
})
export class KioscosModule {}
