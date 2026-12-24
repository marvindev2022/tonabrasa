import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { z } from 'zod';
import { PrismaService } from '../../../shared/database/prisma.service.js';
import { parse } from '../../../shared/validation/parse.js';
import { OrderService } from '../../order/app/order.service.js';
import { orderIdSchema } from '../../order/domain/order.js';
import { periodSchema } from '../../order/domain/report.js';
import { Point, RouteMap } from '../../order/infra/route-map.js';
import { StoreService } from '../../store/app/store.service.js';
import { feeShare, fuelCost } from '../domain/earnings.js';
import { referralProgress } from '../domain/referral.js';
import { HANDOVER_SECONDS, stopOrder } from '../domain/stop-order.js';

const MAX_STOPS = 8;
const OPEN = ['ready', 'out_for_delivery'];
const DAY_MS = 24 * 60 * 60 * 1000;
const referralSchema = z.object({ courierId: z.uuid(), referrerId: z.uuid(), friendName: z.string().trim().min(2).max(80) });
const issueSchema = z.string().trim().min(3).max(140);
const orderIdsSchema = z.array(z.uuid()).min(1).max(MAX_STOPS);

@Injectable()
export class DeliveryService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly orders: OrderService,
    private readonly store: StoreService,
    private readonly routes: RouteMap,
  ) {}

  waiting() {
    return this.unclaimed('ready');
  }

  cooking() {
    return this.unclaimed('preparing');
  }

  private async unclaimed(status: string) {
    const orders = await this.prisma.order.findMany({
      where: { status, fulfillment: 'delivery', runId: null },
      orderBy: { createdAt: 'asc' },
    });
    const settings = await this.store.settings();
    return orders.map((order) => ({
      ...order,
      customerName: '',
      customerPhone: '',
      address: order.address?.split(' · ')[1] ?? null,
      observation: null,
      latitude: null,
      longitude: null,
      pickupCode: null,
      earningCents: feeShare(settings, order.deliveryFeeCents),
      fuelCents: fuelCost(settings, (order.distanceMeters ?? 0) * 2),
    }));
  }

  async activeRun(courierId: string) {
    const run = await this.prisma.deliveryRun.findFirst({
      where: { courierId, finishedAt: null },
      include: { orders: { orderBy: { runPosition: 'asc' } } },
    });
    if (!run) return null;
    const settings = await this.store.settings();
    const earned = (statuses: string[]) =>
      run.orders
        .filter(({ status, deliveryIssue }) => statuses.includes(status) && (status === 'completed' || !deliveryIssue))
        .reduce((sum, order) => sum + feeShare(settings, order.deliveryFeeCents), 0);
    const fuelCents = fuelCost(settings, run.distanceMeters);
    if (!run.orders.some(({ status, deliveryIssue }) => OPEN.includes(status) && !deliveryIssue)) {
      await this.prisma.deliveryRun.update({
        where: { id: run.id },
        data: { finishedAt: new Date(), feeShareCents: earned(['completed']), fuelCents },
      });
      return null;
    }
    return {
      ...run,
      origin: settings.location,
      path: (run.path ?? []) as Point[],
      feeShareCents: earned(['completed', ...OPEN]),
      fuelCents,
      orders: run.orders.map((order) => ({
        ...order,
        earningCents: feeShare(settings, order.deliveryFeeCents),
        fuelCents: fuelCost(settings, (order.distanceMeters ?? 0) * 2),
      })),
    };
  }

  rates() {
    return this.store.settings();
  }

  async history(courierId: string | undefined, days: number) {
    const since = new Date(Date.now() - parse(periodSchema, days) * DAY_MS);
    const runs = await this.prisma.deliveryRun.findMany({
      where: { courierId, finishedAt: { gte: since } },
      include: {
        orders: {
          where: { status: 'completed' },
          include: { history: { where: { status: { in: ['out_for_delivery', 'completed'] } } } },
        },
      },
      orderBy: { finishedAt: 'desc' },
    });
    return runs.map(({ orders, startedAt, finishedAt, ...run }) => {
      const timesOf = (status: string) =>
        orders.flatMap(({ history }) => history.filter((entry) => entry.status === status).map((entry) => entry.changedAt.getTime()));
      const pickups = timesOf('out_for_delivery');
      const leftAt = pickups.length ? Math.min(...pickups) : startedAt.getTime();
      return {
        ...run,
        finishedAt: finishedAt!,
        minutes: Math.round((finishedAt!.getTime() - leftAt) / 60_000),
        orderNumbers: orders.map(({ number }) => number),
        estimatedMinutes:
          run.durationSeconds === null ? null : Math.round((run.durationSeconds + HANDOVER_SECONDS * orders.length) / 60),
        deliveries: orders.map(({ number, rating, createdAt, history }) => ({
          number,
          rating,
          minutes: Math.round(
            ((history.find(({ status }) => status === 'completed')?.changedAt ?? finishedAt!).getTime() - createdAt.getTime()) / 60_000,
          ),
        })),
      };
    });
  }

  async refer(input: unknown) {
    const referral = parse(referralSchema, input);
    if (referral.courierId === referral.referrerId) throw new ConflictException('Couriers cannot refer themselves');
    await this.prisma.courierReferral.create({ data: referral });
  }

  async referrals(referrerId: string | undefined) {
    const referrals = await this.prisma.courierReferral.findMany({ where: { referrerId }, orderBy: { createdAt: 'desc' } });
    return Promise.all(
      referrals.map(async ({ courierId, referrerId: owner, friendName }) => {
        const delivered = await this.prisma.order.findMany({
          where: { status: 'completed', run: { courierId, finishedAt: { not: null } } },
          select: { run: { select: { finishedAt: true } } },
        });
        return { referrerId: owner, friendName, ...referralProgress(delivered.map(({ run }) => run!.finishedAt!)) };
      }),
    );
  }

  async start(courierId: string, input: unknown) {
    const ids = [...new Set(parse(orderIdsSchema, input))];
    if (await this.activeRun(courierId)) throw new ConflictException('Finish the current run first');
    const chosen = await this.prisma.order.findMany({ where: { id: { in: ids } } });
    const inOrder = ids.map((id) => chosen.find((order) => order.id === id)!);
    const located = inOrder.filter((order) => order?.latitude != null && order.longitude != null);
    const { location, deliveryMinutes } = await this.store.settings();
    const secondsLeft = located.map((order) => deliveryMinutes * 60 - (Date.now() - order.createdAt.getTime()) / 1000);
    const trip =
      location && located.length
        ? await this.routes.trip(
            location,
            located.map((order) => [order.latitude!, order.longitude!]),
            (seconds) => stopOrder(seconds, secondsLeft),
          )
        : null;
    const sorted = trip
      ? [...trip.order.map((index) => located[index]), ...inOrder.filter((order) => !located.includes(order))]
      : inOrder;

    await this.prisma.$transaction(async (tx) => {
      const run = await tx.deliveryRun.create({
        data: {
          courierId,
          distanceMeters: trip?.distanceMeters,
          durationSeconds: trip?.durationSeconds,
          path: trip?.path,
        },
      });
      for (const [position, order] of sorted.entries()) {
        const { count } = await tx.order.updateMany({
          where: { id: order?.id ?? ids[position], status: 'ready', fulfillment: 'delivery', runId: null },
          data: { runId: run.id, runPosition: position },
        });
        if (count === 0) throw new ConflictException('Order already taken');
      }
    });
    return sorted.map((order) => order.id);
  }

  async reportIssue(courierId: string, orderId: string, reason: string) {
    const id = parse(orderIdSchema, orderId);
    const { count } = await this.prisma.order.updateMany({
      where: { id, status: 'out_for_delivery', run: { courierId, finishedAt: null } },
      data: { deliveryIssue: parse(issueSchema, reason) },
    });
    if (count === 0) throw new NotFoundException('Delivery not found');
    await this.activeRun(courierId);
  }

  async deliver(courierId: string, orderId: string, code: string, paymentMethod: string | null) {
    const id = parse(orderIdSchema, orderId);
    const mine = await this.prisma.order.findFirst({ where: { id, run: { courierId, finishedAt: null } } });
    if (!mine) throw new NotFoundException('Delivery not found');
    await this.orders.advance(id, 'completed', courierId, paymentMethod, { code, skip: false });
    await this.activeRun(courierId);
  }
}
