import { Module } from '@nestjs/common';
import { StoreService } from './app/store.service.js';
import { StoreResolver } from './infra/store.resolver.js';

@Module({
  providers: [StoreResolver, StoreService],
  exports: [StoreService],
})
export class StoreModule {}
