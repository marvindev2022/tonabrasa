import { Module } from '@nestjs/common';
import { CartRepository } from './app/cart.repository.js';
import { CartService } from './app/cart.service.js';
import { CartResolver } from './infra/cart.resolver.js';
import { PrismaCartRepository } from './infra/prisma-cart.repository.js';

@Module({
  exports: [CartService],
  providers: [CartResolver, CartService, { provide: CartRepository, useClass: PrismaCartRepository }],
})
export class CartModule {}
