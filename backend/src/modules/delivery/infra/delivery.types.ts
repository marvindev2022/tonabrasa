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
}

@ObjectType('CourierRates')
export class CourierRatesType {
  @Field(() => Int)
  courierPercent!: number;

  @Field(() => Int)
  fuelPriceCents!: number;

  @Field(() => Int)
  kmPerLiter!: number;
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
