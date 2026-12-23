import { Module } from '@nestjs/common';
import { OrderNotifications } from './infra/order-notifications.js';
import { PushResolver } from './infra/push.resolver.js';

@Module({
  providers: [OrderNotifications, PushResolver],
  exports: [OrderNotifications],
})
export class NotificationModule {}
