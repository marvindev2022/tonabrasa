import { describe, expect, it } from 'vitest';
import { LoginAttempts } from '../src/app/login-attempts.js';

describe('LoginAttempts', () => {
  it('blocks past the limit and releases later', () => {
    const attempts = new LoginAttempts();
    attempts.hit('a', 2, 0);
    attempts.hit('a', 2, 0);
    expect(() => attempts.hit('a', 2, 1)).toThrow();
    expect(() => attempts.hit('b', 2, 1)).not.toThrow();
    expect(() => attempts.hit('a', 2, 60 * 60 * 1000)).not.toThrow();
  });
});
