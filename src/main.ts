import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
// ✨ IMPORTACIÓN NECESARIA PARA EL TIPO EXPRESS
import { NestExpressApplication } from '@nestjs/platform-express';
import * as express from 'express'; // 👈 1. Importamos express si no lo tenías
async function bootstrap() {
  // ✨ INICIALIZACIÓN ÚNICA: Usamos el tipo correcto desde el principio
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  // Límite de payload: suficiente para logos en base64 (las fotos van por multipart, 5 MB)
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ limit: '10mb', extended: true }));
  // Las fotos de /uploads ya NO se sirven públicamente: se piden con sesión
  // en GET /archivos/perfiles/:nombre (ver ArchivosController).

  // ¡Activamos el escudo de validaciones global!
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      }
    }),
  );

  // CORS solo para los orígenes de la app. Se configuran con CORS_ORIGINS
  // (separados por coma); por defecto, los del entorno local y Capacitor.
  const origenes = (
    process.env.CORS_ORIGINS ??
    'http://localhost:4200,http://localhost:8100,http://localhost,https://localhost,capacitor://localhost'
  )
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  app.enableCors({
    origin: origenes,
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
    // El front lee el nombre del archivo en las exportaciones CSV
    exposedHeaders: ['Content-Disposition'],
    preflightContinue: false,
    optionsSuccessStatus: 204,
  });

  await app.listen(3000);
  console.log('Servidor corriendo en http://localhost:3000 🚀');
}
bootstrap();