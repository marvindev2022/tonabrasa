import { UnauthorizedException, UseGuards } from '@nestjs/common';
import { Args, Field, ID, InputType, Mutation, ObjectType, Query, Resolver } from '@nestjs/graphql';
import { ViewerGuard, ViewerId, ViewerRole } from '../../../shared/auth/viewer.guard.js';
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

@ObjectType('Notification')
export class NotificationType {
  @Field(() => ID)
  id!: string;

  @Field()
  title!: string;

  @Field()
  body!: string;

  @Field()
  createdAt!: Date;
}

@UseGuards(ViewerGuard)
@Resolver()
export class PushResolver {
  constructor(private readonly notifications: OrderNotifications) {}

  @Query(() => String, { nullable: true })
  pushPublicKey() {
    return this.notifications.publicKey;
  }

  @Query(() => [NotificationType], { name: 'notifications' })
  inbox(@Args('channel') channel: string, @ViewerId() viewerId: string | null, @ViewerRole() role: unknown) {
    if (!viewerId) throw new UnauthorizedException('Login required');
    return this.notifications.list(channel, role, viewerId);
  }

  @Mutation(() => Boolean)
  savePushSubscription(
    @Args('input') input: PushSubscriptionInput,
    @Args('channel', { type: () => String, defaultValue: 'customer' }) channel: string,
    @ViewerId() viewerId: string | null,
    @ViewerRole() role: unknown,
  ) {
    if (!viewerId) throw new UnauthorizedException('Login required');
    return this.notifications.subscribe(viewerId, input, channel, role);
  }
}
