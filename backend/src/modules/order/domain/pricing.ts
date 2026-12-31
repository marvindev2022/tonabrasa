import { couponDiscount } from '../../coupon/domain/coupon.js';

export const subtotalOf = (items: { unitPriceCents: number; quantity: number }[]): number =>
  items.reduce((sum, item) => sum + item.unitPriceCents * item.quantity, 0);

export const discountOf = (
  subtotalCents: number,
  rewardCents: number,
  coupon: { code: string; percent: number } | null = null,
): { discountCents: number; couponCode: string | null } => {
  const loyaltyCents = Math.min(rewardCents, subtotalCents);
  const couponCents = coupon ? couponDiscount(subtotalCents, coupon.percent) : 0;
  return coupon && couponCents > loyaltyCents
    ? { discountCents: couponCents, couponCode: coupon.code }
    : { discountCents: loyaltyCents, couponCode: null };
};

export const totalOf = (
  subtotalCents: number,
  deliveryFeeCents: number,
  discountCents: number,
): number => subtotalCents + deliveryFeeCents - discountCents;
