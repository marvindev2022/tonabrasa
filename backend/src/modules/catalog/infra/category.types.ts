import { Field, ID, InputType, Int, ObjectType } from '@nestjs/graphql';

@ObjectType('Category')
export class CategoryType {
  @Field(() => ID)
  id!: string;

  @Field()
  name!: string;

  @Field(() => Int)
  position!: number;

  @Field()
  active!: boolean;

  @Field()
  isSides!: boolean;

  @Field()
  isByWeight!: boolean;
}

@InputType()
export class CreateCategoryInput {
  @Field()
  name!: string;
}

@InputType()
export class UpdateCategoryInput {
  @Field({ nullable: true })
  name?: string;

  @Field({ nullable: true })
  active?: boolean;

  @Field({ nullable: true })
  isSides?: boolean;

  @Field({ nullable: true })
  isByWeight?: boolean;
}
