import { Module } from '@nestjs/common';
import { StockService } from './app/stock.service.js';
import { StockResolver } from './infra/stock.resolver.js';

@Module({
  providers: [StockResolver, StockService],
})
export class StockModule {}
