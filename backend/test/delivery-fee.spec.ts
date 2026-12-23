import { describe, expect, it } from 'vitest';
import { deliveryFee } from '../src/modules/store/domain/delivery-fee.js';

const pricing = { deliveryBaseCents: 300, deliveryPerKmCents: 150 };

describe('deliveryFee', () => {
  it('adds the price per km to the minimum', () => {
    expect(deliveryFee(pricing, 800, 3200)).toBe(780);
  });

  it('falls back to the neighborhood fee without a distance or a price per km', () => {
    expect(deliveryFee(pricing, 800, null)).toBe(800);
    expect(deliveryFee({ ...pricing, deliveryPerKmCents: 0 }, 800, 3200)).toBe(800);
  });

  it('is free under 500 m from the store', () => {
    expect(deliveryFee(pricing, 800, 499)).toBe(0);
    expect(deliveryFee(pricing, 800, 500)).toBe(375);
  });
});
