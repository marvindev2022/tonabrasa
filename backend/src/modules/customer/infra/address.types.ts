import { Field, ID, InputType, ObjectType } from '@nestjs/graphql';

@ObjectType('Address')
export class AddressType {
  @Field(() => ID)
  id!: string;

  @Field()
  label!: string;

  @Field()
  zipCode!: string;

  @Field()
  street!: string;

  @Field()
  number!: string;

  @Field()
  complement!: string;

  @Field()
  district!: string;

  @Field()
  city!: string;

  @Field()
  state!: string;

  @Field()
  isDefault!: boolean;
}

@InputType()
export class AddressInput {
  @Field(() => ID, { nullable: true })
  id?: string | null;

  @Field()
  label!: string;

  @Field()
  zipCode!: string;

  @Field()
  street!: string;

  @Field()
  number!: string;

  @Field()
  complement!: string;

  @Field()
  district!: string;

  @Field()
  city!: string;

  @Field()
  state!: string;

  @Field()
  isDefault!: boolean;
}
