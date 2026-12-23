import { Module } from '@nestjs/common';
import { CouponService } from './app/coupon.service.js';
import { CouponResolver } from './infra/coupon.resolver.js';

@Module({
  providers: [CouponResolver, CouponService],
})
export class CouponModule {}
