import { StoreStaffGuard, ViewerRole } from '../../../shared/auth/store-staff.guard.js';
import { UseGuards } from '@nestjs/common';
import { Args, ID, Int, Mutation, Parent, Query, ResolveField, Resolver } from '@nestjs/graphql';
import { StoreAdminGuard } from '../../../shared/auth/store-admin.guard.js';
import { ProductService } from '../app/product.service.js';
import { CreateProductInput, ProductType, UpdateProductInput } from './product.types.js';

@Resolver(() => ProductType)
export class ProductResolver {
  constructor(private readonly service: ProductService) {}

  @ResolveField(() => Int, { nullable: true })
  costCents(@Parent() product: ProductType, @ViewerRole() role: unknown) {
    return role === 'store_admin' ? product.costCents : null;
  }

  @ResolveField(() => Int, { nullable: true })
  purchaseCents(@Parent() product: ProductType, @ViewerRole() role: unknown) {
    return role === 'store_admin' ? product.purchaseCents : null;
  }

  @UseGuards(StoreStaffGuard)
  @Query(() => [ProductType])
  products() {
    return this.service.findAll();
  }

  @UseGuards(StoreAdminGuard)
  @Mutation(() => ProductType)
  createProduct(@Args('input') input: CreateProductInput) {
    return this.service.create(input);
  }

  @UseGuards(StoreAdminGuard)
  @Mutation(() => Boolean)
  deleteProduct(@Args('id', { type: () => ID }) id: string) {
    return this.service.remove(id);
  }

  @UseGuards(StoreAdminGuard)
  @Mutation(() => ProductType)
  updateProduct(
    @Args('id', { type: () => ID }) id: string,
    @Args('input') input: UpdateProductInput,
  ) {
    return this.service.update(id, input);
  }
}
