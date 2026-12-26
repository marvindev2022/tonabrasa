import { describe, expect, it } from 'vitest';
import {
  discountOf,
  loyaltyDiscountOf,
  subtotalOf,
  totalOf,
} from '../src/modules/order/domain/pricing.js';

describe('pricing', () => {
  it('sums unit price times quantity', () => {
    expect(
      subtotalOf([
        { unitPriceCents: 1500, quantity: 2 },
        { unitPriceCents: 900, quantity: 1 },
      ]),
    ).toBe(3900);
    expect(subtotalOf([])).toBe(0);
  });

  it('adds the delivery fee and subtracts the discount', () => {
    expect(totalOf(3900, 500, 390)).toBe(4010);
    expect(totalOf(3900, 0, 3900)).toBe(0);
  });

  it('caps the loyalty reward at the subtotal', () => {
    expect(loyaltyDiscountOf(3000, 2000)).toBe(2000);
    expect(loyaltyDiscountOf(3000, 4000)).toBe(3000);
  });

  it('applies the loyalty reward when there is no coupon', () => {
    expect(discountOf(4000, 3000, null)).toEqual({ discountCents: 3000, couponCode: null });
  });

  it('prefers the coupon only when it beats the loyalty reward', () => {
    const coupon = { code: 'BRASA10', percent: 10 };
    expect(discountOf(4000, 300, coupon)).toEqual({ discountCents: 400, couponCode: 'BRASA10' });
    expect(discountOf(4000, 500, coupon)).toEqual({ discountCents: 500, couponCode: null });
  });
});
