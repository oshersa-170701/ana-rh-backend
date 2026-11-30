import { Module } from '@nestjs/common';
import { AsistenciasService } from './asistencias.service';
import { AsistenciasController } from './asistencias.controller';
import { CorreccionesService } from './correcciones.service';
import { ExportacionesService } from './exportaciones.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Asistencia } from './entities/asistencia.entity';
import { CorreccionAsistencia } from './entities/correccion-asistencia.entity';
import { Empleado } from 'src/empleados/entities/empleado.entity';
import { Incidencia } from 'src/incidencias/entities/incidencia.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Asistencia, CorreccionAsistencia, Empleado, Incidencia])],
  controllers: [AsistenciasController],
  providers: [AsistenciasService, CorreccionesService, ExportacionesService],
  exports: [AsistenciasService],
})
export class AsistenciasModule {}
