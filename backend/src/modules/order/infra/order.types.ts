import { Field, ID, InputType, Int, ObjectType } from '@nestjs/graphql';

@ObjectType('DeliveryQuote')
export class DeliveryQuoteType {
  @Field(() => Int, { nullable: true })
  feeCents!: number | null;

  @Field(() => Int, { nullable: true })
  distanceMeters!: number | null;
}

@ObjectType('DeliveryZone')
export class DeliveryZoneType {
  @Field()
  neighborhood!: string;

  @Field(() => Int)
  feeCents!: number;
}

@ObjectType('Loyalty')
export class LoyaltyType {
  @Field(() => Int)
  progress!: number;

  @Field(() => Int)
  goal!: number;

  @Field(() => Int)
  rewardCents!: number;
}

@ObjectType('OrderItem')
export class OrderItemType {
  @Field(() => String, { nullable: true })
  notes!: string | null;

  @Field(() => String, { nullable: true })
  observation!: string | null;

  @Field(() => ID)
  productId!: string;

  @Field()
  productName!: string;

  @Field(() => Int)
  quantity!: number;

  @Field(() => Int)
  unitPriceCents!: number;
}

@ObjectType('Order')
export class OrderType {
  @Field(() => String, { nullable: true })
  cancelReason?: string | null;

  @Field(() => ID)
  id!: string;

  @Field(() => Int)
  number!: number;

  @Field()
  fulfillment!: string;

  @Field(() => String, { nullable: true })
  address!: string | null;

  @Field()
  status!: string;

  @Field(() => Int)
  subtotalCents!: number;

  @Field(() => Int)
  deliveryFeeCents!: number;

  @Field(() => Int)
  discountCents!: number;

  @Field(() => String, { nullable: true })
  couponCode!: string | null;

  @Field()
  payOnReceipt!: boolean;

  @Field(() => Int, { nullable: true })
  rating!: number | null;

  @Field(() => String, { nullable: true })
  deliveryCode!: string | null;

  @Field(() => Int)
  totalCents!: number;

  @Field(() => String, { nullable: true })
  observation!: string | null;

  @Field()
  expiresAt!: Date;

  @Field()
  createdAt!: Date;

  @Field(() => [OrderItemType])
  items!: OrderItemType[];
}

@ObjectType('StoreOrder')
export class StoreOrderType extends OrderType {
  @Field()
  needsPickupCode!: boolean;

  @Field(() => String, { nullable: true })
  deliveryIssue?: string | null;

  @Field()
  hasCourier!: boolean;

  @Field()
  needsCode!: boolean;

  @Field()
  codeConfirmed!: boolean;

  @Field()
  channel!: string;

  @Field(() => String, { nullable: true })
  paymentMethod!: string | null;

  @Field()
  customerName!: string;

  @Field()
  customerPhone!: string;

  @Field(() => [String])
  nextStatuses!: string[];
}

@InputType()
export class SaleItemInput {
  @Field(() => ID)
  productId!: string;

  @Field(() => Int)
  quantity!: number;
}

@InputType()
export class SaleInput {
  @Field(() => ID)
  idempotencyKey!: string;

  @Field()
  paymentMethod!: string;

  @Field({ nullable: true })
  customerName?: string;

  @Field(() => String, { nullable: true })
  customerPhone?: string | null;

  @Field(() => Int)
  expectedTotalCents!: number;

  @Field(() => [SaleItemInput])
  items!: SaleItemInput[];
}

@ObjectType('ReportTotal')
export class ReportTotalType {
  @Field()
  key!: string;

  @Field(() => Int)
  quantity!: number;

  @Field(() => Int)
  revenueCents!: number;
}

@ObjectType('Report')
export class ReportType {
  @Field(() => Int)
  costedCents!: number;

  @Field(() => Int)
  costCents!: number;

  @Field(() => Int)
  discountCents!: number;

  @Field(() => Int)
  profitCents!: number;

  @Field(() => Int)
  uncostedCents!: number;

  @Field(() => Int)
  revenueCents!: number;

  @Field(() => Int)
  orders!: number;

  @Field(() => Int)
  averageCents!: number;

  @Field(() => Int)
  cancelled!: number;

  @Field(() => [ReportTotalType])
  byDay!: ReportTotalType[];

  @Field(() => [ReportTotalType])
  byHour!: ReportTotalType[];

  @Field(() => [ReportTotalType])
  fulfillments!: ReportTotalType[];

  @Field(() => [ReportTotalType])
  neighborhoods!: ReportTotalType[];

  @Field(() => Int)
  customers!: number;

  @Field(() => Int)
  returningCustomers!: number;

  @Field(() => Int)
  deliveryFeeCents!: number;

  @Field(() => [ReportTotalType])
  products!: ReportTotalType[];

  @Field(() => [ReportTotalType])
  payments!: ReportTotalType[];

  @Field(() => [ReportTotalType])
  channels!: ReportTotalType[];
}

@InputType()
export class PlaceOrderInput {
  @Field(() => String, { nullable: true })
  couponCode?: string | null;

  @Field(() => String, { nullable: true })
  observation?: string | null;

  @Field({ nullable: true })
  payOnReceipt?: boolean;

  @Field(() => ID)
  idempotencyKey!: string;

  @Field()
  fulfillment!: string;

  @Field(() => ID, { nullable: true })
  addressId?: string | null;

  @Field()
  customerName!: string;

  @Field()
  customerPhone!: string;

  @Field(() => Int)
  expectedTotalCents!: number;
}

@ObjectType('OrderSlot')
export class OrderSlotType {
  @Field(() => Int)
  weekday!: number;

  @Field(() => Int)
  hour!: number;

  @Field(() => Int)
  orders!: number;
}

@ObjectType('FavoriteProduct')
export class FavoriteProductType {
  @Field()
  name!: string;

  @Field(() => Int)
  quantity!: number;
}

@ObjectType('CustomerProfile')
export class CustomerProfileType {
  @Field(() => ID)
  userId!: string;

  @Field()
  name!: string;

  @Field()
  phone!: string;

  @Field(() => Int)
  orders!: number;

  @Field(() => Int)
  totalCents!: number;

  @Field(() => Int)
  averageCents!: number;

  @Field()
  lastOrderAt!: Date;

  @Field(() => Int)
  favoriteWeekday!: number;

  @Field(() => Int)
  favoriteHour!: number;

  @Field(() => String, { nullable: true })
  neighborhood!: string | null;

  @Field(() => [FavoriteProductType])
  favoriteProducts!: FavoriteProductType[];
}

@ObjectType('CustomerInsights')
export class CustomerInsightsType {
  @Field(() => [OrderSlotType])
  slots!: OrderSlotType[];

  @Field(() => [CustomerProfileType])
  customers!: CustomerProfileType[];
}
