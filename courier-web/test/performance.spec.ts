import { describe, expect, it } from 'vitest';
import { performanceOf } from '../src/features/performance';

const run = {
  id: 'a',
  finishedAt: '2026-12-23T12:00:00Z',
  minutes: 20,
  estimatedMinutes: 15,
  distanceMeters: 5000,
  feeShareCents: 600,
  fuelCents: 80,
  orderNumbers: [1, 2],
  deliveries: [
    { number: 1, rating: 5, minutes: 40 },
    { number: 2, rating: null, minutes: 55 },
  ],
};

describe('performanceOf', () => {
  it('averages the ratings and counts deliveries over the promised time', () => {
    expect(performanceOf([run], 45)).toMatchObject({ rating: 5, ratings: 1, onTimePercent: 50, late: 1, delayMinutes: 10 });
  });
});
