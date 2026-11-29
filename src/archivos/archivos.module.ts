import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ArchivosController } from './archivos.controller';
import { Empleado } from '../empleados/entities/empleado.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Empleado])],
  controllers: [ArchivosController],
})
export class ArchivosModule {}
