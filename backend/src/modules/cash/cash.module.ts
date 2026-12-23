import { Module } from '@nestjs/common';
import { CashService } from './app/cash.service.js';
import { CashResolver } from './infra/cash.resolver.js';

@Module({
  providers: [CashResolver, CashService],
})
export class CashModule {}
