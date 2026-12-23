import { UseGuards } from '@nestjs/common';
import { Args, Field, ID, Int, Mutation, ObjectType, Query, Resolver } from '@nestjs/graphql';
import { StoreStaffGuard } from '../../../shared/auth/store-staff.guard.js';
import { ViewerId } from '../../../shared/auth/viewer.guard.js';
import { CashService } from '../app/cash.service.js';

@ObjectType('CashSession')
export class CashSessionType {
  @Field(() => ID)
  id!: string;

  @Field()
  openedAt!: Date;

  @Field(() => Int)
  openingCents!: number;

  @Field(() => Date, { nullable: true })
  closedAt!: Date | null;

  @Field(() => Int)
  expectedCents!: number;

  @Field(() => Int, { nullable: true })
  countedCents!: number | null;

  @Field(() => Int, { nullable: true })
  cashSalesCents?: number;
}

@ObjectType('CashTotal')
export class CashTotalType {
  @Field()
  key!: string;

  @Field(() => Int)
  quantity!: number;

  @Field(() => Int)
  revenueCents!: number;
}

@ObjectType('Cash')
export class CashType {
  @Field(() => [CashTotalType])
  counter!: CashTotalType[];

  @Field(() => [CashTotalType])
  online!: CashTotalType[];

  @Field(() => CashSessionType, { nullable: true })
  current!: CashSessionType | null;

  @Field(() => [CashSessionType])
  history!: CashSessionType[];
}

@UseGuards(StoreStaffGuard)
@Resolver()
export class CashResolver {
  constructor(private readonly service: CashService) {}

  @Query(() => CashType)
  cash() {
    return this.service.overview();
  }

  @Mutation(() => Boolean)
  openCash(
    @Args('openingCents', { type: () => Int }) openingCents: number,
    @ViewerId() adminId: string | null,
  ) {
    return this.service.open(openingCents, adminId);
  }

  @Mutation(() => Boolean)
  closeCash(
    @Args('countedCents', { type: () => Int }) countedCents: number,
    @ViewerId() adminId: string | null,
  ) {
    return this.service.close(countedCents, adminId);
  }
}
