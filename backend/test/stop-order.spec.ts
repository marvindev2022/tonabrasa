import { describe, expect, it } from 'vitest';
import { stopOrder } from '../src/modules/delivery/domain/stop-order.js';

const seconds = [
  [0, 300, 900],
  [300, 0, 600],
  [900, 600, 0],
];

describe('stopOrder', () => {
  it('takes the shortest trip when nobody is going to be late', () => {
    expect(stopOrder(seconds, [3600, 3600])).toEqual([0, 1]);
  });

  it('serves the stop about to be late first, even on a longer trip', () => {
    expect(stopOrder(seconds, [3600, 900])).toEqual([1, 0]);
  });
});
