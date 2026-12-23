import { UseGuards } from '@nestjs/common';
import { Args, Field, InputType, Int, Mutation, ObjectType, Query, Resolver, Subscription } from '@nestjs/graphql';
import { StoreAdminGuard } from '../../../shared/auth/store-admin.guard.js';
import { StoreService } from '../app/store.service.js';

@ObjectType('DayHours')
@InputType('DayHoursInput')
export class DayHoursType {
  @Field()
  open!: string;

  @Field()
  close!: string;
}

@ObjectType('StoreInfo')
export class StoreInfoType {
  @Field()
  open!: boolean;

  @Field()
  pixEnabled!: boolean;

  @Field()
  cardEnabled!: boolean;

  @Field()
  paused!: boolean;

  @Field(() => [DayHoursType], { nullable: 'itemsAndList' })
  hours!: (DayHoursType | null)[] | null;

  @Field()
  phone!: string;

  @Field()
  address!: string;

  @Field()
  legalName!: string;

  @Field()
  document!: string;

  @Field(() => Int)
  deliveryBaseCents!: number;

  @Field(() => Int)
  deliveryPerKmCents!: number;
}

@ObjectType('StoreSettings')
export class StoreSettingsType {
  @Field()
  paused!: boolean;

  @Field(() => [DayHoursType], { nullable: 'itemsAndList' })
  hours!: (DayHoursType | null)[] | null;

  @Field()
  phone!: string;

  @Field()
  address!: string;

  @Field()
  legalName!: string;

  @Field()
  document!: string;

  @Field()
  pixKey!: string;

  @Field()
  pixName!: string;

  @Field()
  pixCity!: string;

  @Field()
  location!: string;

  @Field(() => Int)
  deliveryBaseCents!: number;

  @Field(() => Int)
  deliveryPerKmCents!: number;

  @Field(() => Int)
  courierPercent!: number;

  @Field(() => Int)
  fuelPriceCents!: number;

  @Field(() => Int)
  kmPerLiter!: number;

  @Field(() => Int)
  deliveryMinutes!: number;
}

@InputType()
export class StoreSettingsInput {
  @Field()
  paused!: boolean;

  @Field(() => [DayHoursType], { nullable: 'itemsAndList' })
  hours?: (DayHoursType | null)[] | null;

  @Field()
  phone!: string;

  @Field()
  address!: string;

  @Field()
  legalName!: string;

  @Field()
  document!: string;

  @Field()
  pixKey!: string;

  @Field()
  pixName!: string;

  @Field()
  pixCity!: string;

  @Field({ nullable: true })
  location?: string;

  @Field(() => Int, { nullable: true })
  deliveryBaseCents?: number;

  @Field(() => Int, { nullable: true })
  deliveryPerKmCents?: number;

  @Field(() => Int, { nullable: true })
  courierPercent?: number;

  @Field(() => Int, { nullable: true })
  fuelPriceCents?: number;

  @Field(() => Int, { nullable: true })
  kmPerLiter?: number;

  @Field(() => Int, { nullable: true })
  deliveryMinutes?: number;
}

@ObjectType('Expense')
export class ExpenseType {
  @Field()
  id!: string;

  @Field()
  name!: string;

  @Field()
  kind!: string;

  @Field(() => Int)
  value!: number;
}

@Resolver()
export class StoreResolver {
  constructor(private readonly service: StoreService) {}

  @Query(() => StoreInfoType)
  storeInfo() {
    return this.service.info();
  }

  @UseGuards(StoreAdminGuard)
  @Query(() => StoreSettingsType)
  storeSettings() {
    return this.service.settings();
  }

  @Subscription(() => Boolean, { resolve: () => true })
  storeChanged() {
    return this.service.changes();
  }

  @UseGuards(StoreAdminGuard)
  @Mutation(() => StoreSettingsType)
  saveStoreSettings(@Args('input') input: StoreSettingsInput) {
    return this.service.save(input);
  }

  @UseGuards(StoreAdminGuard)
  @Mutation(() => Boolean)
  saveZone(
    @Args('neighborhood') neighborhood: string,
    @Args('feeCents', { type: () => Int }) feeCents: number,
  ) {
    return this.service.saveZone({ neighborhood, feeCents });
  }

  @UseGuards(StoreAdminGuard)
  @Mutation(() => Boolean)
  deleteZone(@Args('neighborhood') neighborhood: string) {
    return this.service.deleteZone(neighborhood);
  }

  @UseGuards(StoreAdminGuard)
  @Query(() => [ExpenseType])
  expenses() {
    return this.service.expenses();
  }

  @UseGuards(StoreAdminGuard)
  @Mutation(() => Boolean)
  addExpense(
    @Args('name') name: string,
    @Args('kind') kind: string,
    @Args('value', { type: () => Int }) value: number,
  ) {
    return this.service.addExpense({ name, kind, value });
  }

  @UseGuards(StoreAdminGuard)
  @Mutation(() => Boolean)
  deleteExpense(@Args('id') id: string) {
    return this.service.deleteExpense(id);
  }
}
