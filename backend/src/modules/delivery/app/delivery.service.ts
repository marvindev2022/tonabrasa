import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { z } from 'zod';
import { PrismaService } from '../../../shared/database/prisma.service.js';
import { parse } from '../../../shared/validation/parse.js';
import { OrderService } from '../../order/app/order.service.js';
import { orderIdSchema } from '../../order/domain/order.js';
import { Point, RouteMap } from '../../order/infra/route-map.js';
import { StoreService } from '../../store/app/store.service.js';

const MAX_STOPS = 8;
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
    return this.prisma.order.findMany({
      where: { status: 'ready', fulfillment: 'delivery', runId: null },
      orderBy: { createdAt: 'asc' },
    });
  }

  async activeRun(courierId: string) {
    const run = await this.prisma.deliveryRun.findFirst({
      where: { courierId, finishedAt: null },
      include: { orders: { orderBy: { runPosition: 'asc' } } },
    });
    if (!run) return null;
    if (!run.orders.some(({ status }) => status === 'out_for_delivery')) {
      await this.prisma.deliveryRun.update({ where: { id: run.id }, data: { finishedAt: new Date() } });
      return null;
    }
    const { location } = await this.store.settings();
    return { ...run, origin: location, path: (run.path ?? []) as Point[] };
  }

  async start(courierId: string, input: unknown) {
    const ids = [...new Set(parse(orderIdsSchema, input))];
    if (await this.activeRun(courierId)) throw new ConflictException('Finish the current run first');
    const chosen = await this.prisma.order.findMany({ where: { id: { in: ids } } });
    const inOrder = ids.map((id) => chosen.find((order) => order.id === id)!);
    const located = inOrder.filter((order) => order?.latitude != null && order.longitude != null);
    const { location } = await this.store.settings();
    const trip =
      location && located.length
        ? await this.routes.trip(location, located.map((order) => [order.latitude!, order.longitude!]))
        : null;
    const sorted = trip
      ? [...trip.order.map((index) => located[index]), ...inOrder.filter((order) => !located.includes(order))]
      : inOrder;

    await this.prisma.$transaction(async (tx) => {
      const run = await tx.deliveryRun.create({
        data: { courierId, distanceMeters: trip?.distanceMeters, path: trip?.path },
      });
      for (const [position, order] of sorted.entries()) {
        const { count } = await tx.order.updateMany({
          where: { id: order?.id ?? ids[position], status: 'ready', fulfillment: 'delivery', runId: null },
          data: { status: 'out_for_delivery', runId: run.id, runPosition: position },
        });
        if (count === 0) throw new ConflictException('Order already taken');
        await tx.orderStatusHistory.create({
          data: { orderId: order.id, status: 'out_for_delivery', changedBy: courierId },
        });
      }
    });
    return sorted.map((order) => order.id);
  }

  async deliver(courierId: string, orderId: string, code: string, paymentMethod: string | null) {
    const id = parse(orderIdSchema, orderId);
    const mine = await this.prisma.order.findFirst({ where: { id, run: { courierId, finishedAt: null } } });
    if (!mine) throw new NotFoundException('Delivery not found');
    await this.orders.advance(id, 'completed', courierId, paymentMethod, { code, skip: false });
    await this.activeRun(courierId);
  }
}
