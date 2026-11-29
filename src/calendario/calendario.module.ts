import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DiaInhabil, EmpleadoHorario, ExcepcionCalendario } from './entities/calendario.entities';
import { CalendarioService } from './calendario.service';
import { CalendarioController } from './calendario.controller';
import { Empleado } from '../empleados/entities/empleado.entity';
import { Horario } from '../horarios/entities/horario.entity';

/** Global: asistencias, horarios y nómina resuelven el día laboral con CalendarioService. */
@Global()
@Module({
  imports: [TypeOrmModule.forFeature([EmpleadoHorario, DiaInhabil, ExcepcionCalendario, Empleado, Horario])],
  controllers: [CalendarioController],
  providers: [CalendarioService],
  exports: [CalendarioService],
})
export class CalendarioModule {}
