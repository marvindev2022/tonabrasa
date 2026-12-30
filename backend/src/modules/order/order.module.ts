import { NotificationModule } from '../notification/notification.module.js';
import { StoreModule } from '../store/store.module.js';
import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Stripe from 'stripe';
import { Env } from '../../config/env.js';
import { CardPaymentService, STRIPE } from './app/card-payment.service.js';
import { StripeController } from './infra/stripe.controller.js';
import { OrderRepository } from './app/order.repository.js';
import { OrderService } from './app/order.service.js';
import { OrderAdminResolver } from './infra/order-admin.resolver.js';
import { OrderExpiryQueue } from './infra/order-expiry.queue.js';
import { OrderResolver } from './infra/order.resolver.js';
import { RouteMap } from './infra/route-map.js';
import { PrismaOrderRepository } from './infra/prisma-order.repository.js';

@Module({
  imports: [StoreModule, NotificationModule],
  exports: [OrderService, CardPaymentService, RouteMap],
  controllers: [StripeController],
  providers: [
    CardPaymentService,
    {
      provide: STRIPE,
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => {
        const key = config.get('STRIPE_SECRET_KEY', { infer: true });
        return key ? new Stripe(key) : null;
      },
    },
    OrderResolver,
    OrderAdminResolver,
    OrderService,
    OrderExpiryQueue,
    RouteMap,
    { provide: OrderRepository, useClass: PrismaOrderRepository },
  ],
})
export class OrderModule {}
