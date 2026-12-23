import { describe, expect, it, vi } from 'vitest';
import { rateLimit } from './rate-limit.js';

describe('rateLimit', () => {
  it('answers 429 above the limit until the window ends', () => {
    let time = 1;
    const limiter = rateLimit(2, () => time);
    const json = vi.fn();
    const response = { status: vi.fn(() => ({ json })) };
    const next = vi.fn();
    const call = () => limiter({ ip: 'a' } as never, response as never, next);
    call();
    call();
    call();
    expect(next).toHaveBeenCalledTimes(2);
    expect(response.status).toHaveBeenCalledWith(429);
    time += 60_000;
    call();
    expect(next).toHaveBeenCalledTimes(3);
  });
});
