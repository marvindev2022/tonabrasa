import { UseGuards } from '@nestjs/common';
import {
  Args,
  Field,
  ID,
  InputType,
  Int,
  Mutation,
  ObjectType,
  Query,
  Resolver,
} from '@nestjs/graphql';
import { StoreAdminGuard } from '../../../shared/auth/store-admin.guard.js';
import { ViewerId } from '../../../shared/auth/viewer.guard.js';
import { StockService } from '../app/stock.service.js';

@ObjectType('StockMovement')
export class StockMovementType {
  @Field(() => ID)
  id!: string;

  @Field()
  productName!: string;

  @Field()
  type!: string;

  @Field(() => Int)
  quantity!: number;

  @Field()
  note!: string;

  @Field()
  createdAt!: Date;
}

@InputType()
export class MovementInput {
  @Field(() => ID)
  productId!: string;

  @Field()
  type!: string;

  @Field(() => Int)
  quantity!: number;

  @Field({ nullable: true })
  note?: string;
}

@UseGuards(StoreAdminGuard)
@Resolver()
export class StockResolver {
  constructor(private readonly service: StockService) {}

  @Query(() => [StockMovementType])
  stockMovements() {
    return this.service.movements();
  }

  @Mutation(() => Boolean)
  moveStock(@Args('input') input: MovementInput, @ViewerId() adminId: string | null) {
    return this.service.move(input, adminId);
  }
}
