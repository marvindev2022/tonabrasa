import { OrderNotifications } from '../../notification/infra/order-notifications.js';
import { StoreStaffGuard, ViewerRole } from '../../../shared/auth/store-staff.guard.js';
import { ForbiddenException, UseGuards } from '@nestjs/common';
import { Args, ID, Int, Mutation, Query, Resolver } from '@nestjs/graphql';
import { StoreAdminGuard } from '../../../shared/auth/store-admin.guard.js';
import { ViewerId } from '../../../shared/auth/viewer.guard.js';
import { CardPaymentService } from '../app/card-payment.service.js';
import { OrderService } from '../app/order.service.js';
import { CustomerInsightsType, LoyaltyType, ReportType, SaleInput, StoreOrderType } from './order.types.js';

@UseGuards(StoreStaffGuard)
@Resolver(() => StoreOrderType)
export class OrderAdminResolver {
  constructor(private readonly service: OrderService, private readonly notifications: OrderNotifications, private readonly cards: CardPaymentService) {}

  @Query(() => [StoreOrderType])
  storeOrders() {
    return this.service.storeOrders();
  }

  @Mutation(() => [StoreOrderType])
  async advanceOrder(
    @Args('id', { type: () => ID }) id: string,
    @Args('status') status: string,
    @ViewerId() adminId: string | null,
    @Args('paymentMethod', { type: () => String, nullable: true }) paymentMethod: string | null,
    @Args('code', { type: () => String, nullable: true }) code: string | null,
    @Args('withoutCode', { type: () => Boolean, nullable: true }) withoutCode: boolean | null,
    @Args('byStore', { type: () => Boolean, nullable: true }) byStore: boolean | null,
    @Args('reason', { type: () => String, nullable: true }) reason: string | null,
    @ViewerRole() role: string,
  ) {
    if (withoutCode && role !== 'store_admin') throw new ForbiddenException('Admin only');
    const proof = { code, skip: Boolean(withoutCode), byStore: Boolean(byStore), reason };
    await this.cards.refundCancelled(id, status);
    const orders = await this.service.advance(id, status, adminId, paymentMethod, proof);
    this.notifications.statusChanged({ orderId: id, status });
    return orders;
  }

  @Mutation(() => StoreOrderType)
  sell(@Args('input') input: SaleInput, @ViewerId() adminId: string | null) {
    return this.service.sell(input, adminId);
  }

  @Query(() => LoyaltyType)
  counterLoyalty(@Args('phone') phone: string) {
    return this.service.counterLoyalty(phone);
  }

  @UseGuards(StoreAdminGuard)
  @Query(() => [StoreOrderType])
  sales(@Args('days', { type: () => Int }) days: number) {
    return this.service.sales(days);
  }

  @UseGuards(StoreAdminGuard)
  @Query(() => ReportType)
  report(@Args('days', { type: () => Int }) days: number) {
    return this.service.report(days);
  }

  @UseGuards(StoreAdminGuard)
  @Query(() => CustomerInsightsType)
  customerInsights(@Args('days', { type: () => Int }) days: number) {
    return this.service.customerInsights(days);
  }
}
