import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateSucursaleDto } from './dto/create-sucursale.dto';
import { UpdateSucursaleDto } from './dto/update-sucursale.dto';
import { randomUUID } from 'crypto';
import { Sucursale } from './entities/sucursales.entity';

@Injectable()
export class SucursalesService {
  constructor(
    @InjectRepository(Sucursale)
    private readonly sucursalRepository: Repository<Sucursale>,
  ) {}

  async create(createSucursaleDto: CreateSucursaleDto) {
    const nuevaSucursal = this.sucursalRepository.create({
      id: randomUUID(),
      ...createSucursaleDto,
    });
    return await this.sucursalRepository.save(nuevaSucursal);
  }
async findAll() {
    // Ordenadas por empresa y nombre (hay muchas "Centro"/"Norte")
    return await this.sucursalRepository.find({
      relations: { empresa: true },
      order: { empresa: { nombre: 'ASC' }, nombre: 'ASC' },
    });
  }

  async findOne(id: string) {
    // ✨ Cambiado también aquí para cumplir con el tipado estricto
    const sucursal = await this.sucursalRepository.findOne({
      where: { id },
      relations: {
        empresa: true
      }
    });
    
    if (!sucursal) {
      throw new NotFoundException(`La sucursal con ID ${id} no fue encontrada`);
    }
    return sucursal;
  }

  async update(id: string, updateSucursaleDto: UpdateSucursaleDto) {
    const sucursal = await this.findOne(id);
    Object.assign(sucursal, updateSucursaleDto);
    return await this.sucursalRepository.save(sucursal);
  }

  /** Nunca se borra: la sucursal queda inactiva (no se ofrece en selectores). */
  async cambiarEstado(id: string, activo: boolean) {
    const sucursal = await this.findOne(id);
    if (!activo) {
      const [{ total }] = await this.sucursalRepository.manager.query(
        'SELECT COUNT(*) AS total FROM empleados WHERE sucursal_id = ? AND estatus = 1',
        [id],
      );
      if (Number(total) > 0) {
        throw new BadRequestException(
          `La sucursal tiene ${total} colaborador(es) activo(s). Muévelos o inactívalos antes.`,
        );
      }
    }
    sucursal.activo = activo;
    return await this.sucursalRepository.save(sucursal);
  }

  // ✨ NUEVO MÉTODO: Query directa a MySQL filtrando por la empresa activa
  async findByTenant(tenantId: string) {
    return await this.sucursalRepository.find({
      where: {
        activo: true,
        // Ajusta 'tenant_id' si en tu entidad se llama de otra forma (ej. tenant: { id: tenantId })
        tenant_id: tenantId 
      },
      relations: {
        empresa: true
      },
      order: { nombre: 'ASC' },
    });
  }
}