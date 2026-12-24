import { Field, Float, GraphQLISODateTime, ID, Int, ObjectType } from '@nestjs/graphql';

@ObjectType('Stop')
export class StopType {
  @Field(() => ID)
  id!: string;

  @Field(() => Int)
  number!: number;

  @Field()
  status!: string;

  @Field()
  customerName!: string;

  @Field()
  customerPhone!: string;

  @Field(() => String, { nullable: true })
  address!: string | null;

  @Field(() => String, { nullable: true })
  observation!: string | null;

  @Field(() => Float, { nullable: true })
  latitude!: number | null;

  @Field(() => Float, { nullable: true })
  longitude!: number | null;

  @Field(() => Int)
  totalCents!: number;

  @Field()
  payOnReceipt!: boolean;

  @Field(() => String, { nullable: true })
  pickupCode!: string | null;

  @Field(() => String, { nullable: true })
  deliveryIssue!: string | null;

  @Field(() => Int, { nullable: true })
  distanceMeters!: number | null;

  @Field(() => Int, { nullable: true })
  durationSeconds!: number | null;

  @Field(() => Int)
  earningCents!: number;

  @Field(() => Int)
  fuelCents!: number;
}

@ObjectType('DeliveryRun')
export class DeliveryRunType {
  @Field(() => ID)
  id!: string;

  @Field(() => Int, { nullable: true })
  distanceMeters!: number | null;

  @Field(() => Int, { nullable: true })
  durationSeconds!: number | null;

  @Field(() => Int)
  feeShareCents!: number;

  @Field(() => Int)
  fuelCents!: number;

  @Field()
  origin!: string;

  @Field(() => [[Float]])
  path!: number[][];

  @Field(() => [StopType])
  orders!: StopType[];
}

@ObjectType('DoneDelivery')
export class DoneDeliveryType {
  @Field(() => Int)
  number!: number;

  @Field(() => Int, { nullable: true })
  rating!: number | null;

  @Field(() => Int)
  minutes!: number;
}

@ObjectType('FinishedRun')
export class FinishedRunType {
  @Field(() => ID)
  id!: string;

  @Field(() => ID)
  courierId!: string;

  @Field(() => GraphQLISODateTime)
  finishedAt!: Date;

  @Field(() => Int)
  minutes!: number;

  @Field(() => Int, { nullable: true })
  distanceMeters!: number | null;

  @Field(() => Int)
  feeShareCents!: number;

  @Field(() => Int)
  fuelCents!: number;

  @Field(() => [Int])
  orderNumbers!: number[];

  @Field(() => Int, { nullable: true })
  estimatedMinutes!: number | null;

  @Field(() => [DoneDeliveryType])
  deliveries!: DoneDeliveryType[];
}

@ObjectType('CourierRates')
export class CourierRatesType {
  @Field(() => Int)
  courierPercent!: number;

  @Field(() => Int)
  fuelPriceCents!: number;

  @Field(() => Int)
  kmPerLiter!: number;

  @Field(() => Int)
  deliveryMinutes!: number;

  @Field()
  location!: string;
}

@ObjectType('CourierReferral')
export class CourierReferralType {
  @Field(() => ID)
  referrerId!: string;

  @Field()
  friendName!: string;

  @Field(() => Int)
  deliveries!: number;

  @Field(() => Int)
  goal!: number;

  @Field(() => Int)
  bonusCents!: number;

  @Field(() => GraphQLISODateTime, { nullable: true })
  earnedAt!: Date | null;
}
