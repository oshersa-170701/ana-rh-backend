import {
  CanActivate,
  createParamDecorator,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { KioscosService } from './kioscos.service';
import { Kiosco } from './entities/kiosco.entity';

export const CABECERA_KIOSCO = 'x-kiosco-token';

/**
 * Exige un kiosco activado: la cabecera X-Kiosco-Token debe corresponder a
 * un kiosco registrado. Deja el kiosco en request.kiosco.
 * Se usa junto con @Public() (el kiosco no tiene sesión de usuario).
 */
@Injectable()
export class KioscoGuard implements CanActivate {
  constructor(private readonly kioscosService: KioscosService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const codigo = request.headers[CABECERA_KIOSCO];
    const kiosco = await this.kioscosService.validarCodigo(
      typeof codigo === 'string' ? codigo : '',
    );
    if (!kiosco) {
      throw new UnauthorizedException('Kiosco no autorizado: actívalo con un código válido');
    }
    // 403 (no 401): el código sigue siendo válido, la tableta debe conservarlo
    // para funcionar en cuanto el superadmin reactive el kiosco.
    if (!kiosco.activo) {
      throw new ForbiddenException({
        statusCode: 403,
        error: 'Forbidden',
        codigo: 'KIOSCO_SUSPENDIDO',
        message: 'Este kiosco está suspendido. Contacta al administrador del sistema.',
      });
    }
    request.kiosco = kiosco;
    return true;
  }
}

/** Inyecta el kiosco autenticado por KioscoGuard. */
export const KioscoActual = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): Kiosco => ctx.switchToHttp().getRequest().kiosco,
);
