import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, Repository } from 'typeorm';
import { createHash, randomBytes, randomUUID } from 'crypto';
import { Kiosco } from './entities/kiosco.entity';
import { Sucursale } from '../sucursales/entities/sucursales.entity';

/** Alfabeto Crockford base32: sin I, L, O ni U para evitar confusiones al teclear. */
const ALFABETO = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
/** Solo se actualiza ultimo_uso si pasaron más de 5 min (evita escribir en cada petición). */
const INTERVALO_ULTIMO_USO_MS = 5 * 60 * 1000;

/** Normaliza lo que se teclea: mayúsculas, sin guiones ni espacios. */
function normalizarCodigo(codigo: string): string {
  return codigo.toUpperCase().replace(/[^0-9A-Z]/g, '');
}

function hashCodigo(codigo: string): string {
  return createHash('sha256').update(normalizarCodigo(codigo)).digest('hex');
}

/** Código de 20 caracteres (100 bits) en grupos de 4: XXXX-XXXX-XXXX-XXXX-XXXX. */
function generarCodigo(): string {
  const bytes = randomBytes(20);
  const chars = [...bytes].map((b) => ALFABETO[b % 32]).join('');
  return chars.match(/.{4}/g)!.join('-');
}

@Injectable()
export class KioscosService {
  constructor(
    @InjectRepository(Kiosco)
    private readonly kioscoRepository: Repository<Kiosco>,
    @InjectRepository(Sucursale)
    private readonly sucursalRepository: Repository<Sucursale>,
  ) {}

  listar(filtro: FindOptionsWhere<Kiosco>) {
    return this.kioscoRepository.find({
      where: filtro,
      relations: { sucursal: true, empresa: true },
      order: { created_at: 'DESC' },
    });
  }

  async obtener(id: string) {
    const kiosco = await this.kioscoRepository.findOneBy({ id });
    if (!kiosco) throw new NotFoundException('El kiosco no existe');
    return kiosco;
  }

  async obtenerSucursal(id: string) {
    const sucursal = await this.sucursalRepository.findOneBy({ id });
    if (!sucursal) throw new NotFoundException('La sucursal no existe');
    return sucursal;
  }

  /** Crea el kiosco y devuelve el código en claro UNA sola vez. */
  async crear(nombre: string, sucursal: Sucursale, creadoPor: string) {
    const codigo = generarCodigo();
    const kiosco = this.kioscoRepository.create({
      id: randomUUID(),
      tenant_id: sucursal.tenant_id,
      sucursal_id: sucursal.id,
      nombre: nombre.trim(),
      token_hash: hashCodigo(codigo),
      token_pista: normalizarCodigo(codigo).slice(-4),
      creado_por: creadoPor,
    });
    await this.kioscoRepository.save(kiosco);
    const { token_hash, ...publico } = kiosco;
    return { kiosco: publico, codigo };
  }

  /** Invalida el código anterior y genera uno nuevo. */
  async regenerar(kiosco: Kiosco) {
    const codigo = generarCodigo();
    await this.kioscoRepository.update(kiosco.id, {
      token_hash: hashCodigo(codigo),
      token_pista: normalizarCodigo(codigo).slice(-4),
      ultimo_uso: null,
    });
    return { kiosco_id: kiosco.id, codigo };
  }

  /** Activa o suspende el kiosco sin cambiar su código. */
  async cambiarEstado(kiosco: Kiosco, activo: boolean) {
    await this.kioscoRepository.update(kiosco.id, { activo });
    return { kiosco_id: kiosco.id, activo };
  }

  async eliminar(kiosco: Kiosco) {
    await this.kioscoRepository.delete(kiosco.id);
    return { eliminado: true };
  }

  /** Busca el kiosco que corresponde a un código; null si no existe. */
  async validarCodigo(codigo: string): Promise<Kiosco | null> {
    if (!codigo || normalizarCodigo(codigo).length !== 20) return null;
    const kiosco = await this.kioscoRepository.findOne({
      where: { token_hash: hashCodigo(codigo) },
      relations: { sucursal: true, empresa: true },
    });
    if (!kiosco || !kiosco.activo) return kiosco; // el guard distingue suspendido de inexistente

    const ahora = Date.now();
    if (!kiosco.ultimo_uso || ahora - new Date(kiosco.ultimo_uso).getTime() > INTERVALO_ULTIMO_USO_MS) {
      await this.kioscoRepository.update(kiosco.id, { ultimo_uso: new Date(ahora) });
    }
    return kiosco;
  }
}
