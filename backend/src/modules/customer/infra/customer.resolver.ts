import { UseGuards } from '@nestjs/common';
import { Args, ID, Mutation, Query, Resolver } from '@nestjs/graphql';
import { ViewerGuard, ViewerId } from '../../../shared/auth/viewer.guard.js';
import { CustomerService } from '../app/customer.service.js';
import { AddressInput, AddressType } from './address.types.js';

@UseGuards(ViewerGuard)
@Resolver(() => AddressType)
export class CustomerResolver {
  constructor(private readonly service: CustomerService) {}

  @Query(() => [AddressType])
  myAddresses(@ViewerId() viewerId: string | null) {
    return this.service.addresses(viewerId);
  }

  @Mutation(() => [AddressType])
  saveAddress(@Args('input') input: AddressInput, @ViewerId() viewerId: string | null) {
    return this.service.saveAddress(input, viewerId);
  }

  @Mutation(() => [AddressType])
  deleteAddress(
    @Args('id', { type: () => ID }) id: string,
    @ViewerId() viewerId: string | null,
  ) {
    return this.service.deleteAddress(id, viewerId);
  }

  @Mutation(() => Boolean)
  deleteMyData(@ViewerId() viewerId: string | null) {
    return this.service.deleteData(viewerId);
  }
}
