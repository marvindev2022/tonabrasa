import { UseGuards } from '@nestjs/common';
import { Args, ID, Int, Mutation, Parent, Query, ResolveField, Resolver } from '@nestjs/graphql';
import { OrderNotifications } from '../../notification/infra/order-notifications.js';
import { ViewerGuard, ViewerId } from '../../../shared/auth/viewer.guard.js';
import { StoreService } from '../../store/app/store.service.js';
import { CardPaymentService } from '../app/card-payment.service.js';
import { OrderService } from '../app/order.service.js';
import { DeliveryQuoteType, DeliveryZoneType, LoyaltyType, OrderType, PlaceOrderInput } from './order.types.js';

@UseGuards(ViewerGuard)
@Resolver(() => OrderType)
export class OrderResolver {
  constructor(
    private readonly service: OrderService,
    private readonly store: StoreService,
    private readonly cards: CardPaymentService,
    private readonly notifications: OrderNotifications,
  ) {}

  @ResolveField(() => String, { nullable: true })
  pixCode(@Parent() order: OrderType) {
    return this.store.pixFor(order);
  }

  @ResolveField(() => Boolean)
  cardAvailable(@Parent() order: OrderType) {
    return this.cards.available(order);
  }

  @Mutation(() => String)
  payWithCard(@Args('id', { type: () => ID }) id: string, @ViewerId() viewerId: string | null) {
    return this.cards.checkout(id, viewerId);
  }

  @Query(() => [DeliveryZoneType])
  deliveryZones() {
    return this.service.deliveryZones();
  }

  @Query(() => DeliveryQuoteType)
  deliveryQuote(@Args('addressId', { type: () => ID }) addressId: string, @ViewerId() viewerId: string | null) {
    return this.service.deliveryQuote(addressId, viewerId);
  }

  @Query(() => LoyaltyType)
  loyalty(@ViewerId() viewerId: string | null) {
    return this.service.loyalty(viewerId);
  }

  @Query(() => [OrderType])
  myOrders(@ViewerId() viewerId: string | null) {
    return this.service.list(viewerId);
  }

  @Mutation(() => OrderType)
  async placeOrder(@Args('input') input: PlaceOrderInput, @ViewerId() viewerId: string | null) {
    const order = await this.service.place(input, viewerId);
    this.notifications.statusChanged({ orderId: order.id, status: 'new', by: 'customer' });
    return order;
  }

  @Mutation(() => [OrderType])
  rateOrder(
    @Args('id', { type: () => ID }) id: string,
    @Args('stars', { type: () => Int }) stars: number,
    @ViewerId() viewerId: string | null,
  ) {
    return this.service.rate(id, stars, viewerId);
  }

  @Mutation(() => [OrderType])
  async cancelOrder(@Args('id', { type: () => ID }) id: string, @ViewerId() viewerId: string | null) {
    const orders = await this.service.cancel(id, viewerId);
    this.notifications.statusChanged({ orderId: id, status: 'cancelled', by: 'customer' });
    return orders;
  }
}
