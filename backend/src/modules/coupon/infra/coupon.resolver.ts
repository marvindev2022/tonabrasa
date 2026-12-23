import { UseGuards } from '@nestjs/common';
import { Args, Field, InputType, Int, Mutation, ObjectType, Query, Resolver } from '@nestjs/graphql';
import { StoreAdminGuard } from '../../../shared/auth/store-admin.guard.js';
import { ViewerGuard, ViewerId } from '../../../shared/auth/viewer.guard.js';
import { CouponService } from '../app/coupon.service.js';

@ObjectType('Coupon')
export class CouponType {
  @Field()
  code!: string;

  @Field()
  title!: string;

  @Field(() => Int)
  percent!: number;

  @Field()
  expiresAt!: Date;

  @Field()
  active!: boolean;

  @Field()
  featured!: boolean;
}

@ObjectType('CouponUsage')
export class CouponUsageType extends CouponType {
  @Field(() => Int)
  uses!: number;
}

@InputType()
export class CouponInput {
  @Field()
  code!: string;

  @Field()
  title!: string;

  @Field(() => Int)
  percent!: number;

  @Field()
  validUntil!: string;

  @Field()
  active!: boolean;

  @Field()
  featured!: boolean;
}

@Resolver()
export class CouponResolver {
  constructor(private readonly service: CouponService) {}

  @Query(() => [CouponType])
  featuredCoupons() {
    return this.service.featured();
  }

  @UseGuards(ViewerGuard)
  @Query(() => CouponType)
  couponPreview(@Args('code') code: string, @ViewerId() viewerId: string | null) {
    return this.service.preview(code, viewerId);
  }

  @UseGuards(StoreAdminGuard)
  @Query(() => [CouponUsageType])
  coupons() {
    return this.service.all();
  }

  @UseGuards(StoreAdminGuard)
  @Mutation(() => Boolean)
  saveCoupon(@Args('input') input: CouponInput) {
    return this.service.save(input);
  }
}
