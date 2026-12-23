import { describe, expect, it } from 'vitest';
import { totalsOf } from '../src/features/earnings';

const run = { id: 'a', finishedAt: '2026-12-23T12:00:00Z', minutes: 20, distanceMeters: 5000, feeShareCents: 600, fuelCents: 80, orderNumbers: [1, 2] };

describe('totalsOf', () => {
  it('adds fee share and fuel across runs', () => {
    expect(totalsOf([run, run])).toMatchObject({ earnedCents: 1360, deliveries: 4, meters: 10_000, minutes: 40 });
  });
});
