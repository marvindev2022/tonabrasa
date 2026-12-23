import { describe, expect, it } from 'vitest';
import { feeShare, fuelCost } from '../src/modules/delivery/domain/earnings.js';

const rates = { courierPercent: 60, fuelPriceCents: 600, kmPerLiter: 40 };

describe('courier earnings', () => {
  it('gives the courier a share of the fee plus the fuel of the route', () => {
    expect(feeShare(rates, 1000)).toBe(600);
    expect(fuelCost(rates, 10_000)).toBe(150);
    expect(fuelCost(rates, null)).toBe(0);
  });
});
