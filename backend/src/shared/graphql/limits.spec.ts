import { describe, expect, it } from 'vitest';
import { subscriptionsOnly } from './limits.js';

const check = (query: string, subscriptions = {}) => subscriptionsOnly({ subscriptions }, '1', { query });

describe('subscriptionsOnly', () => {
  it('accepts only the store subscription', () => {
    expect(check('subscription { storeChanged }')).toBeUndefined();
    expect(check('{ menu { id } }')).toHaveLength(1);
    expect(check('subscription { storeChanged storeChanged }')).toHaveLength(1);
  });

  it('limits subscriptions per connection', () => {
    expect(check('subscription { storeChanged }', { a: 1, b: 2, c: 3, d: 4 })).toHaveLength(1);
  });
});
