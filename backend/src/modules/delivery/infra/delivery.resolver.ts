import { UseGuards } from '@nestjs/common';
import { Args, ID, Int, Mutation, Query, Resolver } from '@nestjs/graphql';
import { CourierGuard } from '../../../shared/auth/courier.guard.js';
import { StoreAdminGuard } from '../../../shared/auth/store-admin.guard.js';
import { ViewerId } from '../../../shared/auth/viewer.guard.js';
import { OrderNotifications } from '../../notification/infra/order-notifications.js';
import { DeliveryService } from '../app/delivery.service.js';
import { CourierRatesType, CourierReferralType, DeliveryRunType, FinishedRunType, StopType } from './delivery.types.js';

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

  @Query(() => [StopType])
  cookingDeliveries() {
    return this.service.cooking();
  }

  @Query(() => CourierRatesType)
  courierRates() {
    return this.service.rates();
  }

  @Query(() => [FinishedRunType])
  myRuns(@Args('days', { type: () => Int }) days: number, @ViewerId() courierId: string) {
    return this.service.history(courierId, days);
  }

  @UseGuards(StoreAdminGuard)
  @Query(() => [FinishedRunType])
  courierRuns(@Args('days', { type: () => Int }) days: number) {
    return this.service.history(undefined, days);
  }

  @Query(() => [CourierReferralType])
  myReferrals(@ViewerId() courierId: string) {
    return this.service.referrals(courierId);
  }

  @UseGuards(StoreAdminGuard)
  @Query(() => [CourierReferralType])
  courierReferrals() {
    return this.service.referrals(undefined);
  }

  @UseGuards(StoreAdminGuard)
  @Mutation(() => Boolean)
  async referCourier(
    @Args('courierId', { type: () => ID }) courierId: string,
    @Args('referrerId', { type: () => ID }) referrerId: string,
    @Args('friendName') friendName: string,
  ) {
    await this.service.refer({ courierId, referrerId, friendName });
    return true;
  }

  @Mutation(() => Boolean)
  async startRun(@Args('orderIds', { type: () => [ID] }) orderIds: string[], @ViewerId() courierId: string) {
    for (const orderId of await this.service.start(courierId, orderIds)) {
      this.notifications.statusChanged({ orderId, status: 'out_for_delivery' });
    }
    return true;
  }

  @Mutation(() => Boolean)
  async reportDeliveryIssue(
    @Args('id', { type: () => ID }) id: string,
    @Args('reason') reason: string,
    @ViewerId() courierId: string,
  ) {
    await this.service.reportIssue(courierId, id, reason);
    this.notifications.statusChanged({ orderId: id, status: 'issue', by: 'courier' });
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
    this.notifications.statusChanged({ orderId: id, status: 'completed', by: 'courier' });
    return true;
  }
}
