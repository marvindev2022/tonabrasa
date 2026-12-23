import { StoreStaffGuard } from '../../../shared/auth/store-staff.guard.js';
import { UseGuards } from '@nestjs/common';
import { Args, ID, Mutation, Query, Resolver } from '@nestjs/graphql';
import { StoreAdminGuard } from '../../../shared/auth/store-admin.guard.js';
import { CategoryService } from '../app/category.service.js';
import { CategoryType, CreateCategoryInput, UpdateCategoryInput } from './category.types.js';

@Resolver(() => CategoryType)
export class CategoryResolver {
  constructor(private readonly service: CategoryService) {}

  @UseGuards(StoreStaffGuard)
  @Query(() => [CategoryType])
  categories() {
    return this.service.findAll();
  }

  @UseGuards(StoreAdminGuard)
  @Mutation(() => CategoryType)
  createCategory(@Args('input') input: CreateCategoryInput) {
    return this.service.create(input);
  }

  @UseGuards(StoreAdminGuard)
  @Mutation(() => CategoryType)
  updateCategory(
    @Args('id', { type: () => ID }) id: string,
    @Args('input') input: UpdateCategoryInput,
  ) {
    return this.service.update(id, input);
  }

  @UseGuards(StoreAdminGuard)
  @Mutation(() => [CategoryType])
  reorderCategories(@Args('ids', { type: () => [ID] }) ids: string[]) {
    return this.service.reorder(ids);
  }
}
