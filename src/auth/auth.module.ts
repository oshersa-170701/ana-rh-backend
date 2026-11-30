import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AuthGuard } from './auth.guard';
import { AlcanceService } from './alcance.service';
import { PlanesService } from './planes.service';
import { PlanesController } from './planes.controller';

@Global()
@Module({
  imports: [
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const secret = config.get<string>('JWT_SECRET');
        if (!secret || secret.length < 32) {
          throw new Error(
            'JWT_SECRET no está definido en .env o es demasiado corto (mínimo 32 caracteres)',
          );
        }
        return {
          secret,
          signOptions: {
            expiresIn: (config.get<string>('JWT_EXPIRES_IN') ?? '8h') as any,
          },
        };
      },
    }),
    // Límite general por IP; los logins y el kiosco tienen límites propios (@Throttle)
    ThrottlerModule.forRoot([{ name: 'default', ttl: 60_000, limit: 300 }]),
  ],
  controllers: [PlanesController],
  providers: [
    // El orden importa: primero el límite de peticiones, luego la autenticación
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: AuthGuard },
    AlcanceService,
    PlanesService,
  ],
  exports: [JwtModule, AlcanceService, PlanesService],
})
export class AuthModule {}
