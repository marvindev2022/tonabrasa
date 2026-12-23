import { Field, ID, InputType, Int, ObjectType } from '@nestjs/graphql';

@ObjectType('ComboItem')
export class ComboItemType {
  @Field(() => ID)
  productId!: string;

  @Field(() => Int)
  quantity!: number;
}

@InputType()
export class ComboItemInput {
  @Field(() => ID)
  productId!: string;

  @Field(() => Int)
  quantity!: number;
}

@ObjectType('Product')
export class ProductType {
  @Field(() => ID)
  id!: string;

  @Field(() => ID)
  categoryId!: string;

  @Field()
  name!: string;

  @Field()
  description!: string;

  @Field()
  highlight!: string;

  @Field(() => String, { nullable: true })
  photoUrl!: string | null;

  @Field(() => Int)
  priceCents!: number;

  @Field()
  active!: boolean;

  @Field()
  paused!: boolean;

  @Field(() => Int, { nullable: true })
  stockQty!: number | null;

  @Field(() => Int, { nullable: true })
  dailyLimit!: number | null;

  @Field(() => Int, { nullable: true })
  promoPriceCents!: number | null;

  @Field()
  featured!: boolean;

  @Field(() => Int, { nullable: true })
  minStock!: number | null;

  @Field(() => Int, { nullable: true })
  costCents!: number | null;

  @Field(() => Int)
  sidesIncluded!: number;

  @Field()
  purchaseUnit!: string;

  @Field(() => Int, { nullable: true })
  purchaseCents!: number | null;

  @Field(() => Int)
  portionSize!: number;

  @Field(() => Int)
  packSize!: number;

  @Field(() => [ComboItemType])
  comboItems!: ComboItemType[];
}

@InputType()
export class CreateProductInput {
  @Field(() => ID)
  categoryId!: string;

  @Field()
  name!: string;

  @Field({ nullable: true })
  description?: string;

  @Field({ nullable: true })
  highlight?: string;

  @Field(() => String, { nullable: true })
  photoUrl?: string | null;

  @Field(() => Int)
  priceCents!: number;

  @Field(() => Int, { nullable: true })
  stockQty?: number | null;

  @Field(() => Int, { nullable: true })
  dailyLimit?: number | null;

  @Field(() => Int, { nullable: true })
  promoPriceCents?: number | null;

  @Field({ nullable: true })
  featured?: boolean;

  @Field(() => Int, { nullable: true })
  minStock?: number | null;

  @Field(() => Int, { nullable: true })
  costCents?: number | null;

  @Field(() => Int, { nullable: true })
  sidesIncluded?: number;

  @Field({ nullable: true })
  purchaseUnit?: string;

  @Field(() => Int, { nullable: true })
  purchaseCents?: number | null;

  @Field(() => Int, { nullable: true })
  portionSize?: number;

  @Field(() => Int, { nullable: true })
  packSize?: number;

  @Field(() => [ComboItemInput], { nullable: true })
  comboItems?: ComboItemInput[];
}

@InputType()
export class UpdateProductInput {
  @Field(() => ID, { nullable: true })
  categoryId?: string;

  @Field({ nullable: true })
  name?: string;

  @Field({ nullable: true })
  description?: string;

  @Field({ nullable: true })
  highlight?: string;

  @Field(() => String, { nullable: true })
  photoUrl?: string | null;

  @Field(() => Int, { nullable: true })
  priceCents?: number;

  @Field({ nullable: true })
  active?: boolean;

  @Field({ nullable: true })
  paused?: boolean;

  @Field(() => Int, { nullable: true })
  stockQty?: number | null;

  @Field(() => Int, { nullable: true })
  dailyLimit?: number | null;

  @Field(() => Int, { nullable: true })
  promoPriceCents?: number | null;

  @Field({ nullable: true })
  featured?: boolean;

  @Field(() => Int, { nullable: true })
  minStock?: number | null;

  @Field(() => Int, { nullable: true })
  costCents?: number | null;

  @Field(() => Int, { nullable: true })
  sidesIncluded?: number;

  @Field({ nullable: true })
  purchaseUnit?: string;

  @Field(() => Int, { nullable: true })
  purchaseCents?: number | null;

  @Field(() => Int, { nullable: true })
  portionSize?: number;

  @Field(() => Int, { nullable: true })
  packSize?: number;

  @Field(() => [ComboItemInput], { nullable: true })
  comboItems?: ComboItemInput[];
}
