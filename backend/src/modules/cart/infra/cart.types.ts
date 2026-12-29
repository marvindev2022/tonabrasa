import { Field, ID, InputType, Int, ObjectType } from '@nestjs/graphql';

@ObjectType('CartItem')
export class CartItemType {
  @Field(() => ID)
  productId!: string;

  @Field()
  name!: string;

  @Field(() => Int)
  quantity!: number;

  @Field(() => [String])
  sides!: string[];

  @Field(() => String, { nullable: true })
  observation!: string | null;

  @Field(() => Int)
  unitPriceCents!: number;

  @Field(() => Int)
  totalCents!: number;

  @Field()
  available!: boolean;
}

@ObjectType('Cart')
export class CartType {
  @Field(() => ID)
  id!: string;

  @Field(() => [CartItemType])
  items!: CartItemType[];

  @Field(() => Int)
  totalCents!: number;
}

@InputType()
export class CartLineInput {
  @Field(() => ID)
  productId!: string;

  @Field(() => Int)
  quantity!: number;

  @Field(() => [String], { nullable: true })
  sides?: string[] | null;

  @Field(() => String, { nullable: true })
  observation?: string | null;
}

@InputType()
export class SetCartItemInput {
  @Field(() => ID, { nullable: true })
  cartId?: string | null;

  @Field(() => ID)
  productId!: string;

  @Field(() => Int)
  quantity!: number;

  @Field(() => [String], { nullable: true })
  sides?: string[] | null;

  @Field(() => String, { nullable: true })
  observation?: string | null;
}
