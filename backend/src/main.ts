import { mkdirSync } from 'node:fs';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { ConfigService } from '@nestjs/config';
import { AppModule } from './app.module.js';
import { Env } from './config/env.js';
import { UPLOADS_DIR } from './modules/catalog/infra/upload.controller.js';
import { rateLimit } from './shared/http/rate-limit.js';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { rawBody: true });
  const config = app.get<ConfigService<Env, true>>(ConfigService);

  app.disable('x-powered-by');
  app.set('trust proxy', config.get('TRUST_PROXY_HOPS', { infer: true }));
  app.enableCors({ origin: config.get('CORS_ORIGINS', { infer: true }), maxAge: 86_400 });
  mkdirSync(UPLOADS_DIR, { recursive: true });
  app.useStaticAssets(UPLOADS_DIR, { prefix: '/uploads/' });
  app.use(rateLimit(config.get('RATE_LIMIT_PER_MINUTE', { infer: true })));
  app.useBodyParser('json', { limit: '16kb', inflate: false });
  app.useBodyParser('urlencoded', { limit: '16kb', inflate: false, extended: false });
  app.getHttpServer().requestTimeout = 30_000;
  app.enableShutdownHooks();
  await app.listen(config.get('PORT', { infer: true }));
}

void bootstrap();
