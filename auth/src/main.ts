import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { AppModule } from './app.module.js';
import { StoreRepository } from './app/store.repository.js';
import { Env } from './config/env.js';

type OriginCallback = (error: Error | null, allowed?: boolean) => void;

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const config = app.get<ConfigService<Env, true>>(ConfigService);
  const stores = app.get(StoreRepository);

  app.enableCors({
    origin: (origin: string | undefined, callback: OriginCallback) => {
      if (!origin) return callback(null, false);
      stores.allowsOrigin(origin).then(
        (allowed) => callback(null, allowed),
        (error: Error) => callback(error),
      );
    },
  });
  app.enableShutdownHooks();
  await app.listen(config.get('PORT', { infer: true }));
}

void bootstrap();
