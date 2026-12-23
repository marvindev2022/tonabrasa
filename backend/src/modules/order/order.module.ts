import { NotificationModule } from '../notification/notification.module.js';
import { StoreModule } from '../store/store.module.js';
import { Module } from '@nestjs/common';
import { OrderRepository } from './app/order.repository.js';
import { OrderService } from './app/order.service.js';
import { OrderAdminResolver } from './infra/order-admin.resolver.js';
import { OrderExpiryQueue } from './infra/order-expiry.queue.js';
import { OrderResolver } from './infra/order.resolver.js';
import { RouteMap } from './infra/route-map.js';
import { PrismaOrderRepository } from './infra/prisma-order.repository.js';

@Module({
  imports: [StoreModule, NotificationModule],
  exports: [OrderService, RouteMap],
  providers: [
    OrderResolver,
    OrderAdminResolver,
    OrderService,
    OrderExpiryQueue,
    RouteMap,
    { provide: OrderRepository, useClass: PrismaOrderRepository },
  ],
})
export class OrderModule {}
