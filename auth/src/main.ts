import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';
import { StoreRepository } from './app/store.repository.js';
import { Env } from './config/env.js';

type OriginCallback = (error: Error | null, allowed?: boolean) => void;

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const config = app.get<ConfigService<Env, true>>(ConfigService);
  const stores = app.get(StoreRepository);

  const loginOrigin = new URL(config.get('LOGIN_URL', { infer: true })).origin;
  app.disable('x-powered-by');
  app.set('trust proxy', config.get('TRUST_PROXY_HOPS', { infer: true }));

  app.enableCors({
    maxAge: 86_400,
    credentials: true,
    origin: (origin: string | undefined, callback: OriginCallback) => {
      if (!origin) return callback(null, false);
      if (origin === loginOrigin) return callback(null, true);
      stores.allowsOrigin(origin).then(
        (allowed) => callback(null, allowed),
        (error: Error) => callback(error),
      );
    },
  });
  app.useBodyParser('json', { limit: '16kb', inflate: false });
  app.useBodyParser('urlencoded', { limit: '16kb', inflate: false, extended: false });
  app.getHttpServer().requestTimeout = 30_000;
  app.enableShutdownHooks();
  await app.listen(config.get('PORT', { infer: true }));
}

void bootstrap();
