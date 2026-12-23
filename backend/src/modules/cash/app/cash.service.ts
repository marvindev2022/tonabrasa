import { BadRequestException, ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { z } from 'zod';
import { Prisma } from '../../../generated/prisma/client.js';
import { businessDay } from '../../../shared/database/daily-stock.js';
import { PrismaService } from '../../../shared/database/prisma.service.js';
import { parse } from '../../../shared/validation/parse.js';

const amount = z.number().int().min(0).max(100_000_000);

@Injectable()
export class CashService {
  constructor(private readonly prisma: PrismaService) {}

  async overview() {
    const current = await this.prisma.cashSession.findFirst({ where: { closedAt: null } });
    const history = await this.prisma.cashSession.findMany({
      where: { closedAt: { not: null } },
      orderBy: { openedAt: 'desc' },
      take: 30,
    });
    const counter = current ? await this.receivedSince('counter', current.openedAt) : [];
    const online = await this.receivedSince('online', new Date(`${businessDay(new Date())}T00:00:00-03:00`));
    const cashSalesCents = current ? await this.drawerCash(current.openedAt) : 0;
    return {
      counter,
      online,
      current: current && {
        ...current,
        cashSalesCents,
        expectedCents: current.openingCents + cashSalesCents,
      },
      history,
    };
  }

  async open(openingCents: number, adminId: string | null): Promise<boolean> {
    const openedBy = required(adminId);
    const value = parse(amount, openingCents);
    await this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('cash'))`;
      if (await tx.cashSession.findFirst({ where: { closedAt: null } })) {
        throw new ConflictException('Cash already open');
      }
      await tx.cashSession.create({ data: { openingCents: value, openedBy } });
    });
    return true;
  }

  async close(countedCents: number, adminId: string | null): Promise<boolean> {
    const closedBy = required(adminId);
    const value = parse(amount, countedCents);
    await this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('cash'))`;
      const current = await tx.cashSession.findFirst({ where: { closedAt: null } });
      if (!current) throw new BadRequestException('Cash is not open');
      const expectedCents = current.openingCents + (await this.drawerCash(current.openedAt, tx));
      await tx.cashSession.update({
        where: { id: current.id },
        data: { closedAt: new Date(), closedBy, countedCents: value, expectedCents },
      });
    });
    return true;
  }

  private async drawerCash(since: Date, db: Prisma.TransactionClient = this.prisma): Promise<number> {
    const counter = await this.receivedSince('counter', since, undefined, db);
    const pickup = await this.receivedSince('online', since, 'pickup', db);
    return cashOf(counter) + cashOf(pickup);
  }

  private async receivedSince(
    channel: 'counter' | 'online',
    since: Date,
    fulfillment?: 'pickup',
    db: Prisma.TransactionClient = this.prisma,
  ) {
    const totals = await db.order.groupBy({
      by: ['paymentMethod'],
      _sum: { totalCents: true },
      _count: true,
      where: {
        channel,
        fulfillment,
        paymentMethod: { not: null },
        status: { notIn: ['pending_payment', 'received', 'cancelled'] },
        history: { some: { status: { in: ['paid', 'completed'] }, changedAt: { gte: since } } },
        NOT: { history: { some: { status: 'paid', changedAt: { lt: since } } } },
      },
    });
    return totals.map((total) => ({
      key: total.paymentMethod!,
      quantity: total._count,
      revenueCents: total._sum.totalCents ?? 0,
    }));
  }
}

const cashOf = (totals: { key: string; revenueCents: number }[]): number =>
  totals.find((total) => total.key === 'cash')?.revenueCents ?? 0;

const required = (adminId: string | null): string => {
  if (!adminId) throw new UnauthorizedException('Login required');
  return adminId;
};
