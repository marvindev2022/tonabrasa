import { Field, Float, ID, Int, ObjectType } from '@nestjs/graphql';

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
}

@ObjectType('DeliveryRun')
export class DeliveryRunType {
  @Field(() => ID)
  id!: string;

  @Field(() => Int, { nullable: true })
  distanceMeters!: number | null;

  @Field()
  origin!: string;

  @Field(() => [[Float]])
  path!: number[][];

  @Field(() => [StopType])
  orders!: StopType[];
}
