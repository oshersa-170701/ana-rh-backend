import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Horario } from './entities/horario.entity';
import { HorariosService } from './horarios.service';
import { HorariosController } from './horarios.controller';
import { Empleado } from '../empleados/entities/empleado.entity';
import { Sucursale } from '../sucursales/entities/sucursales.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Horario, Empleado, Sucursale])],
  controllers: [HorariosController],
  providers: [HorariosService],
})
export class HorariosModule {}
