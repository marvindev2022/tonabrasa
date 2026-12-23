import { UnauthorizedException, UseGuards } from '@nestjs/common';
import { Args, Field, InputType, Mutation, Query, Resolver } from '@nestjs/graphql';
import { ViewerGuard, ViewerId } from '../../../shared/auth/viewer.guard.js';
import { OrderNotifications } from './order-notifications.js';

@InputType()
export class PushSubscriptionInput {
  @Field()
  endpoint!: string;

  @Field()
  p256dh!: string;

  @Field()
  auth!: string;
}

@UseGuards(ViewerGuard)
@Resolver()
export class PushResolver {
  constructor(private readonly notifications: OrderNotifications) {}

  @Query(() => String, { nullable: true })
  pushPublicKey() {
    return this.notifications.publicKey;
  }

  @Mutation(() => Boolean)
  savePushSubscription(
    @Args('input') input: PushSubscriptionInput,
    @ViewerId() viewerId: string | null,
  ) {
    if (!viewerId) throw new UnauthorizedException('Login required');
    return this.notifications.subscribe(viewerId, input);
  }
}
