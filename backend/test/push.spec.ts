import { describe, expect, it } from 'vitest';
import { subscriptionSchema } from '../src/modules/notification/domain/push.js';

const subscription = (endpoint: string) => ({ endpoint, p256dh: 'key', auth: 'secret' });

describe('subscriptionSchema', () => {
  it('only accepts addresses of known push services', () => {
    expect(subscriptionSchema.safeParse(subscription('https://fcm.googleapis.com/fcm/send/abc')).success).toBe(true);
    expect(subscriptionSchema.safeParse(subscription('http://localhost:3001/staff')).success).toBe(false);
    expect(subscriptionSchema.safeParse(subscription('https://evil.com/fcm.googleapis.com')).success).toBe(false);
  });
});
