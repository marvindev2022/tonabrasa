import { couponDiscount } from '../../coupon/domain/coupon.js';

export const subtotalOf = (items: { unitPriceCents: number; quantity: number }[]): number =>
  items.reduce((sum, item) => sum + item.unitPriceCents * item.quantity, 0);

export const loyaltyDiscountOf = (rewardCents: number, subtotalCents: number): number =>
  Math.min(rewardCents, subtotalCents);

export const discountOf = (
  subtotalCents: number,
  rewardCents: number,
  coupon: { code: string; percent: number } | null,
): { discountCents: number; couponCode: string | null } => {
  const loyaltyCents = loyaltyDiscountOf(rewardCents, subtotalCents);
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
