import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EmpleadosService } from './empleados.service';
import { EmpleadosController } from './empleados.controller';
import { Empleado } from './entities/empleado.entity';
import { SupervisorAlcance } from './entities/supervisor-alcance.entity';
import { SupervisorJefe } from './entities/supervisor-jefe.entity';
import { HttpModule } from '@nestjs/axios';
import { AsistenciasModule } from '../asistencias/asistencias.module';

@Module({
  // AsistenciasModule aporta el estado del día que el kiosco recibe al reconocer un rostro
  imports: [HttpModule, TypeOrmModule.forFeature([Empleado, SupervisorAlcance, SupervisorJefe]), AsistenciasModule],
  controllers: [EmpleadosController],
  providers: [EmpleadosService],
})
export class EmpleadosModule {}
