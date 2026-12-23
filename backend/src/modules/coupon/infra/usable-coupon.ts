import { ConflictException } from '@nestjs/common';
import { Prisma } from '../../../generated/prisma/client.js';
import { parse } from '../../../shared/validation/parse.js';
import { couponCodeSchema } from '../domain/coupon.js';

export const findUsableCoupon = async (database: Prisma.TransactionClient, code: string, userId: string) => {
  const coupon = await database.coupon.findFirst({
    where: { code: parse(couponCodeSchema, code), active: true, expiresAt: { gt: new Date() } },
  });
  if (!coupon) throw new ConflictException('Invalid coupon');
  const uses = await database.order.count({
    where: { userId, couponCode: coupon.code, status: { not: 'cancelled' } },
  });
  if (uses) throw new ConflictException('Coupon already used');
  return coupon;
};
