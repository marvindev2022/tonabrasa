import { describe, expect, it } from 'vitest';
import { DeliveryService } from '../src/modules/delivery/app/delivery.service.js';
import { PrismaService } from '../src/shared/database/prisma.service.js';

const at = (minute: number) => new Date(Date.UTC(2026, 0, 1, 12, minute));

const run = {
  id: 'run',
  durationSeconds: 600,
  startedAt: at(0),
  finishedAt: at(40),
  orders: [
    {
      number: 1,
      rating: null,
      createdAt: at(0),
      history: [
        { status: 'out_for_delivery', changedAt: at(20) },
        { status: 'completed', changedAt: at(32) },
      ],
    },
  ],
};

describe('run history', () => {
  it('compares estimate and real time from the pickup, with the handover included', async () => {
    const prisma = { deliveryRun: { findMany: async () => [run] } } as unknown as PrismaService;
    const service = new DeliveryService(...([prisma] as unknown as ConstructorParameters<typeof DeliveryService>));
    await expect(service.history('courier', 7)).resolves.toMatchObject([
      { minutes: 20, estimatedMinutes: 14, deliveries: [{ minutes: 32 }] },
    ]);
  });
});
