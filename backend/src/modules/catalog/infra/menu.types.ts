import { Field, ID, Int, ObjectType } from '@nestjs/graphql';

@ObjectType('MenuProduct')
export class MenuProductType {
  @Field(() => ID)
  id!: string;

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
  featured!: boolean;

  @Field(() => Int)
  sidesIncluded!: number;

  @Field()
  contents!: string;

  @Field(() => Int, { nullable: true })
  originalPriceCents!: number | null;

  @Field()
  soldOut!: boolean;

  @Field(() => Int, { nullable: true })
  lowStock!: number | null;
}

@ObjectType('MenuCategory')
export class MenuCategoryType {
  @Field(() => ID)
  id!: string;

  @Field()
  name!: string;

  @Field()
  isSides!: boolean;

  @Field()
  isByWeight!: boolean;

  @Field(() => [MenuProductType])
  products!: MenuProductType[];
}
