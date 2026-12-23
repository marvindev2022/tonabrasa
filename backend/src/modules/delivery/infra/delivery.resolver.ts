import { UseGuards } from '@nestjs/common';
import { Args, ID, Mutation, Query, Resolver } from '@nestjs/graphql';
import { CourierGuard } from '../../../shared/auth/courier.guard.js';
import { ViewerId } from '../../../shared/auth/viewer.guard.js';
import { OrderNotifications } from '../../notification/infra/order-notifications.js';
import { DeliveryService } from '../app/delivery.service.js';
import { DeliveryRunType, StopType } from './delivery.types.js';

@UseGuards(CourierGuard)
@Resolver()
export class DeliveryResolver {
  constructor(
    private readonly service: DeliveryService,
    private readonly notifications: OrderNotifications,
  ) {}

  @Query(() => [StopType])
  waitingDeliveries() {
    return this.service.waiting();
  }

  @Query(() => DeliveryRunType, { nullable: true })
  deliveryRun(@ViewerId() courierId: string) {
    return this.service.activeRun(courierId);
  }

  @Mutation(() => Boolean)
  async startRun(@Args('orderIds', { type: () => [ID] }) orderIds: string[], @ViewerId() courierId: string) {
    for (const orderId of await this.service.start(courierId, orderIds)) {
      this.notifications.statusChanged({ orderId, status: 'out_for_delivery' });
    }
    return true;
  }

  @Mutation(() => Boolean)
  async deliverOrder(
    @Args('id', { type: () => ID }) id: string,
    @Args('code') code: string,
    @Args('paymentMethod', { type: () => String, nullable: true }) paymentMethod: string | null,
    @ViewerId() courierId: string,
  ) {
    await this.service.deliver(courierId, id, code, paymentMethod);
    this.notifications.statusChanged({ orderId: id, status: 'completed' });
    return true;
  }
}
