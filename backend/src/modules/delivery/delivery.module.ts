import { Module } from '@nestjs/common';
import { NotificationModule } from '../notification/notification.module.js';
import { OrderModule } from '../order/order.module.js';
import { StoreModule } from '../store/store.module.js';
import { DeliveryService } from './app/delivery.service.js';
import { DeliveryResolver } from './infra/delivery.resolver.js';

@Module({
  imports: [OrderModule, StoreModule, NotificationModule],
  providers: [DeliveryResolver, DeliveryService],
})
export class DeliveryModule {}
