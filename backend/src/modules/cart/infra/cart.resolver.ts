import { UseGuards } from '@nestjs/common';
import { Args, ID, Mutation, Query, Resolver } from '@nestjs/graphql';
import { ViewerGuard, ViewerId } from '../../../shared/auth/viewer.guard.js';
import { CartService } from '../app/cart.service.js';
import { CartType, SetCartItemInput } from './cart.types.js';

@UseGuards(ViewerGuard)
@Resolver(() => CartType)
export class CartResolver {
  constructor(private readonly service: CartService) {}

  @Query(() => CartType, { nullable: true })
  cart(@Args('id', { type: () => ID }) id: string, @ViewerId() viewerId: string | null) {
    return this.service.find(id, viewerId);
  }

  @Mutation(() => CartType)
  setCartItem(@Args('input') input: SetCartItemInput, @ViewerId() viewerId: string | null) {
    return this.service.setItem(input, viewerId);
  }

  @Mutation(() => CartType, { nullable: true })
  claimCart(
    @Args('cartId', { type: () => ID, nullable: true }) cartId: string | null,
    @ViewerId() viewerId: string | null,
  ) {
    return this.service.claim(cartId, viewerId);
  }
}
