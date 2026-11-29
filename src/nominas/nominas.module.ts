import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { NominasService } from './nominas.service';
import { NominasController } from './nominas.controller';
import { Nomina } from './entities/nomina.entity';
import { NominaDetalle } from 'src/nomina-detalle/entities/nomina-detalle.entity';
import { AsistenciasModule } from '../asistencias/asistencias.module';

@Module({
  // AsistenciasModule aporta el resumen diario del que se calcula la nómina
  imports: [TypeOrmModule.forFeature([Nomina, NominaDetalle]), AsistenciasModule],
  controllers: [NominasController],
  providers: [NominasService],
})
export class NominasModule {}
