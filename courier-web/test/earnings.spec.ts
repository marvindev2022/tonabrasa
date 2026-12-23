import { describe, expect, it } from 'vitest';
import { change, splitPeriods, totalsOf } from '../src/features/earnings';

const run = { id: 'a', finishedAt: '2026-12-23T12:00:00Z', minutes: 20, distanceMeters: 5000, feeShareCents: 600, fuelCents: 80, orderNumbers: [1, 2], estimatedMinutes: null, deliveries: [] };
const old = { ...run, id: 'b', finishedAt: '2026-12-10T12:00:00Z' };

describe('earnings', () => {
  it('adds fee share and fuel across runs', () => {
    expect(totalsOf([run, run])).toMatchObject({ earnedCents: 1360, deliveries: 4, meters: 10_000, minutes: 40 });
  });

  it('compares a period with the one before it', () => {
    const { current, previous } = splitPeriods([run, old], 7, Date.parse('2026-12-24T00:00:00Z'));
    expect([current, previous]).toEqual([[run], [old]]);
    expect(change(150, 100)).toBe(50);
    expect(change(150, 0)).toBeNull();
  });
});
