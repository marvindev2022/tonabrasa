import { HttpException, HttpStatus } from '@nestjs/common';

export const MAX_PER_ADDRESS = 10;
export const MAX_PER_ACCOUNT = 100;
const WINDOW_MS = 15 * 60 * 1000;
const SWEEP_SIZE = 10_000;

export class LoginAttempts {
  private readonly attempts = new Map<string, { count: number; until: number }>();

  hit(key: string, limit: number, now = Date.now()): void {
    const entry = this.attempts.get(key);
    if (entry && entry.until > now) {
      if (entry.count >= limit) throw new HttpException('Too many attempts', HttpStatus.TOO_MANY_REQUESTS);
      entry.count += 1;
      return;
    }
    if (this.attempts.size >= SWEEP_SIZE) this.sweep(now);
    this.attempts.set(key, { count: 1, until: now + WINDOW_MS });
  }

  clear(key: string): void {
    this.attempts.delete(key);
  }

  private sweep(now: number): void {
    for (const [key, { until }] of this.attempts) if (until <= now) this.attempts.delete(key);
  }
}
