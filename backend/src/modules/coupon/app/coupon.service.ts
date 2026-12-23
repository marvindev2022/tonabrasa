import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '../../../shared/database/prisma.service.js';
import { parse } from '../../../shared/validation/parse.js';
import { couponSchema, endOfStoreDay } from '../domain/coupon.js';
import { findUsableCoupon } from '../infra/usable-coupon.js';

@Injectable()
export class CouponService {
  constructor(private readonly prisma: PrismaService) {}

  featured() {
    return this.prisma.coupon.findMany({
      where: { active: true, featured: true, expiresAt: { gt: new Date() } },
      orderBy: { expiresAt: 'asc' },
    });
  }

  preview(code: string, viewerId: string | null) {
    if (!viewerId) throw new UnauthorizedException('Login required');
    return findUsableCoupon(this.prisma, code, viewerId);
  }

  async all() {
    const [coupons, uses] = await Promise.all([
      this.prisma.coupon.findMany({ orderBy: { expiresAt: 'desc' } }),
      this.prisma.order.groupBy({
        by: ['couponCode'],
        where: { couponCode: { not: null }, status: { not: 'cancelled' } },
        _count: true,
      }),
    ]);
    return coupons.map((coupon) => ({
      ...coupon,
      uses: uses.find((use) => use.couponCode === coupon.code)?._count ?? 0,
    }));
  }

  async save(input: unknown): Promise<boolean> {
    const { validUntil, ...coupon } = parse(couponSchema, input);
    const data = { ...coupon, expiresAt: endOfStoreDay(validUntil) };
    await this.prisma.coupon.upsert({ where: { code: data.code }, create: data, update: data });
    return true;
  }
}
