import { NestFactory } from '@nestjs/core';
import { Logger, ValidationPipe } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { apiReference } from '@scalar/nestjs-api-reference';
import { AppModule } from './app.module.js';
import { construirOpcionesCors, construirOrigenesPermitidos } from './config/cors.js';
import { parseTrustProxy } from './config/proxy.js';
import { securityHeaders } from './common/security/security-headers.js';
import { docsBasicAuth } from './common/security/docs-auth.js';

async function bootstrap() {
  const logger = new Logger('Bootstrap');
  const env = process.env as Record<string, string | undefined>;
  const production = env.NODE_ENV === 'production';

  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  const trustProxy = parseTrustProxy(env.TRUST_PROXY, production);
  app.set('trust proxy', trustProxy);
  app.disable('x-powered-by');

  app.use(securityHeaders({ production }));
  const origenes = construirOrigenesPermitidos(env, production);
  app.enableCors(construirOpcionesCors(origenes));

  app.setGlobalPrefix('api');
  app.enableShutdownHooks();

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  const docsActivas = (env.ENABLE_API_DOCS ?? (production ? 'false' : 'true')).trim().toLowerCase() === 'true';
  if (docsActivas) {
    if (production) {
      app.use(docsBasicAuth(env.DOCS_USER?.trim() || 'docs', env.DOCS_PASSWORD!));
    }
    const config = new DocumentBuilder()
      .setTitle('Sistema de Test Fisicos - API')
      .setDescription('API backend para gestion de cursos, estudiantes, tomas de pruebas fisicas (Rockport, Cooper) y cálculos de VO2 Máx')
      .setVersion('1.0')
      .addBearerAuth()
      .build();
    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('docs', app, document);
    app.use('/reference', apiReference({ title: 'Test Físicos - Referencia API', content: document, theme: 'purple' }));
  }

  const port = Number(env.PORT) || 3000;
  await app.listen(port, '0.0.0.0');

  logger.log(`Servidor escuchando en 0.0.0.0:${port} (prefijo /api, entorno ${production ? 'producción' : 'desarrollo'})`);
  logger.log(`CORS: ${origenes.length} origen(es) autorizado(s). trust proxy = ${String(trustProxy)}`);
  logger.log(docsActivas ? 'Documentación API habilitada en /docs y /reference' : 'Documentación API deshabilitada');
}

bootstrap().catch((e: unknown) => {
  new Logger('Bootstrap').error(`El servidor no pudo arrancar: ${e instanceof Error ? e.message : 'error desconocido'}`);
  process.exit(1);
});
