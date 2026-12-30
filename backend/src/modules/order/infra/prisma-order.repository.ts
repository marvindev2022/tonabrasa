import { deliveryFee } from '../../store/domain/delivery-fee.js';
import { settingsSchema } from '../../store/domain/settings.js';
import { Route } from './route-map.js';
import { randomInt } from 'node:crypto';
import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { Prisma } from '../../../generated/prisma/client.js';
import { businessDay, restockDaily } from '../../../shared/database/daily-stock.js';
import { logStock } from '../../../shared/database/stock-log.js';
import { couponDiscount } from '../../coupon/domain/coupon.js';
import { findUsableCoupon } from '../../coupon/infra/usable-coupon.js';
import { loyaltyOf } from '../domain/loyalty.js';
import { PrismaService } from '../../../shared/database/prisma.service.js';
import { contentsOf, costOf, effectivePrice } from '../../catalog/domain/product.js';
import { OrderRepository } from '../app/order.repository.js';
import {
  findZone,
  GUEST_CART_MS,
  MAX_UNPAID_UNITS,
  RESTOCKED_ON_CANCEL,
  MAX_ORDERS_PER_HOUR,
  MAX_PENDING_ORDERS,
  NextStatus,
  Order,
  PAYMENT_WINDOW_MS,
  PlaceOrder,
  Sale,
  StoreOrder,
  FINISHED_STATUSES,
  UNPAID_STATUSES,
} from '../domain/order.js';

const toOrderItem = ({
  productId,
  quantity,
  notes,
  observation,
  product,
}: {
  productId: string;
  quantity: number;
  notes: string | null;
  observation: string | null;
  product: {
    name: string;
    priceCents: number;
    promoPriceCents: number | null;
    costCents: number | null;
    comboItems: Parameters<typeof contentsOf>[0] & Parameters<typeof costOf>[0]['comboItems'];
  };
}) => ({
  productId,
  quantity,
  notes,
  observation,
  productName: product.comboItems.length
    ? `${product.name} (${contentsOf(product.comboItems)})`
    : product.name,
  unitPriceCents: effectivePrice(product),
  unitCostCents: costOf(product),
});

interface ComboPart {
  productId: string;
  quantity: number;
}

const withCategory = { include: { category: true } } as const;
const withItems = { items: true } as const;

type DemandedItem = { productId: string; quantity: number; product: { comboItems: ComboPart[] } };

const demandOf = (items: DemandedItem[]): Record<string, number> => {
  const demand: Record<string, number> = {};
  for (const { productId, quantity, product } of items) {
    demand[productId] = (demand[productId] ?? 0) + quantity;
    for (const part of product.comboItems) {
      demand[part.productId] = (demand[part.productId] ?? 0) + part.quantity * quantity;
    }
  }
  return demand;
};

@Injectable()
export class PrismaOrderRepository extends OrderRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  findAddress(userId: string, id: string) {
    return this.prisma.address.findFirst({ where: { id, userId } });
  }

  async saveRoute(addressId: string, route: Route) {
    await this.prisma.address.update({ where: { id: addressId }, data: route });
  }

  deliveryZones() {
    return this.prisma.deliveryZone.findMany({ orderBy: { neighborhood: 'asc' } });
  }

  listByUser(userId: string): Promise<Order[]> {
    return this.prisma.order.findMany({
      where: { userId, channel: 'online' },
      include: withItems,
      orderBy: { number: 'desc' },
      take: 50,
    });
  }

  async place(userId: string, input: PlaceOrder): Promise<Order> {
    const where = { idempotencyKey: input.idempotencyKey, userId };
    const existing = await this.prisma.order.findFirst({ where, include: withItems });
    if (existing) return existing;
    await restockDaily(this.prisma);
    try {
      return await this.prisma.$transaction((tx) => this.reserve(tx, userId, input));
    } catch (error) {
      const winner = await this.prisma.order.findFirst({ where, include: withItems });
      if (winner) return winner;
      throw error;
    }
  }

  async saveCancelReason(orderId: string, reason: string): Promise<void> {
    await this.prisma.order.update({ where: { id: orderId }, data: { cancelReason: reason } });
  }

  async listAll() {
    const newest = { include: withItems, orderBy: { number: 'desc' } } as const;
    const [open, finished] = await Promise.all([
      this.prisma.order.findMany({ ...newest, where: { status: { notIn: FINISHED_STATUSES } } }),
      this.prisma.order.findMany({
        ...newest,
        where: { status: { in: FINISHED_STATUSES } },
        take: 100,
      }),
    ]);
    return [...open, ...finished].sort((a, b) => b.number - a.number);
  }

  find(orderId: string) {
    return this.prisma.order.findUnique({ where: { id: orderId }, include: withItems });
  }

  loyalty(userId: string) {
    return this.loyaltyIn(this.prisma, { userId, channel: 'online' });
  }

  counterLoyalty(phone: string) {
    return this.loyaltyIn(this.prisma, { customerPhone: phone, channel: 'counter' });
  }

  private async loyaltyIn(database: Prisma.TransactionClient, buyer: Prisma.OrderWhereInput) {
    const completed = await database.order.findMany({
      where: { ...buyer, status: 'completed' },
      orderBy: { createdAt: 'asc' },
      select: { subtotalCents: true },
    });
    const redeemed = await database.order.count({
      where: { ...buyer, discountCents: { gt: 0 }, couponCode: null, status: { not: 'cancelled' } },
    });
    return loyaltyOf(
      completed.map((order) => order.subtotalCents),
      redeemed,
    );
  }

  listSince(since: Date) {
    return this.prisma.order.findMany({ where: { createdAt: { gte: since } }, include: withItems });
  }

  async sell(adminId: string, sale: Sale): Promise<StoreOrder> {
    const where = { idempotencyKey: sale.idempotencyKey };
    const existing = await this.prisma.order.findFirst({ where, include: withItems });
    if (existing) return existing;
    await restockDaily(this.prisma);
    return this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('cash'))`;
      const cash = await tx.cashSession.findFirst({ where: { closedAt: null } });
      if (!cash) throw new ConflictException('Cash is closed');
      const products = await tx.product.findMany({
        where: { id: { in: sale.items.map((item) => item.productId) } },
        include: { comboItems: { include: { product: withCategory } } },
      });
      const lines = sale.items.map(({ productId, quantity }) => {
        const product = products.find((other) => other.id === productId);
        if (!product) throw new BadRequestException('Product not found');
        return { productId, quantity, notes: null, observation: null, product };
      });
      const reserved = await this.takeStock(tx, lines, adminId);
      const items = lines.map(toOrderItem);
      const subtotalCents = items.reduce(
        (sum, item) => sum + item.unitPriceCents * item.quantity,
        0,
      );
      const discountCents = await this.counterDiscount(tx, sale.customerPhone, subtotalCents);
      const totalCents = subtotalCents - discountCents;
      if (totalCents !== sale.expectedTotalCents) throw new ConflictException('Price changed');
      return tx.order.create({
        data: {
          userId: adminId,
          channel: 'counter',
          status: 'completed',
          paymentMethod: sale.paymentMethod,
          customerName: sale.customerName,
          customerPhone: sale.customerPhone ?? '',
          fulfillment: 'pickup',
          subtotalCents,
          discountCents,
          deliveryFeeCents: 0,
          totalCents,
          reserved,
          idempotencyKey: sale.idempotencyKey,
          expiresAt: new Date(),
          items: { create: items },
          history: { create: { status: 'completed', changedBy: adminId } },
        },
        include: withItems,
      });
    });
  }

  private async counterDiscount(
    tx: Prisma.TransactionClient,
    phone: string | null | undefined,
    subtotalCents: number,
  ): Promise<number> {
    if (!phone) return 0;
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${phone}))`;
    const { rewardCents } = await this.loyaltyIn(tx, { customerPhone: phone, channel: 'counter' });
    return Math.min(rewardCents, subtotalCents);
  }

  confirmCardPayment(orderId: string, paymentIntent: string): Promise<boolean> {
    return this.prisma.$transaction(async (tx) => {
      const { count } = await tx.order.updateMany({
        where: { id: orderId, status: 'pending_payment' },
        data: { status: 'paid', paymentMethod: 'credit', cardPaymentIntent: paymentIntent },
      });
      if (count === 0) return false;
      await tx.orderStatusHistory.create({ data: { orderId, status: 'paid' } });
      return true;
    });
  }

  async countCodeAttempt(orderId: string, limit: number): Promise<number | null> {
    const [counted] = await this.prisma.order.updateManyAndReturn({
      where: { id: orderId, codeAttempts: { lt: limit } },
      data: { codeAttempts: { increment: 1 } },
      select: { codeAttempts: true },
    });
    return counted ? limit - counted.codeAttempts : null;
  }

  advance(
    order: StoreOrder,
    to: NextStatus,
    adminId: string,
    paymentMethod: string | null,
    codeConfirmed: boolean,
  ): Promise<boolean> {
    return this.prisma.$transaction(async (tx) => {
      if (to === 'cancelled' && RESTOCKED_ON_CANCEL.includes(order.status)) {
        return this.release(tx, order.id, adminId, undefined, RESTOCKED_ON_CANCEL);
      }
      const { count } = await tx.order.updateMany({
        where: { id: order.id, status: order.status },
        data: { status: to, ...(paymentMethod && { paymentMethod }), ...(codeConfirmed && { codeConfirmed }) },
      });
      if (count === 0) return false;
      await tx.orderStatusHistory.create({
        data: { orderId: order.id, status: to, changedBy: adminId },
      });
      return true;
    });
  }

  async rate(orderId: string, userId: string, stars: number) {
    const { count } = await this.prisma.order.updateMany({
      where: { id: orderId, userId, status: 'completed', fulfillment: 'delivery', rating: null },
      data: { rating: stars },
    });
    return count === 1;
  }

  cancelPending(orderId: string, userId: string): Promise<boolean> {
    return this.prisma.$transaction((tx) => this.release(tx, orderId, userId, userId));
  }

  async cancelExpired(now: Date): Promise<void> {
    const expired = await this.prisma.order.findMany({
      where: { status: 'pending_payment', expiresAt: { lte: now } },
      select: { id: true },
    });
    for (const { id } of expired) {
      await this.prisma.$transaction((tx) => this.release(tx, id, null));
    }
    await this.prisma.cart.deleteMany({
      where: { userId: null, updatedAt: { lt: new Date(now.getTime() - GUEST_CART_MS) } },
    });
  }

  private async discount(
    tx: Prisma.TransactionClient,
    userId: string,
    subtotalCents: number,
    code: string | null | undefined,
  ) {
    const { rewardCents } = await this.loyaltyIn(tx, { userId, channel: 'online' });
    const loyaltyCents = Math.min(rewardCents, subtotalCents);
    const coupon = code ? await findUsableCoupon(tx, code, userId) : null;
    const couponCents = coupon ? couponDiscount(subtotalCents, coupon.percent) : 0;
    return coupon && couponCents > loyaltyCents
      ? { discountCents: couponCents, couponCode: coupon.code }
      : { discountCents: loyaltyCents, couponCode: null };
  }

  private async reserve(
    tx: Prisma.TransactionClient,
    userId: string,
    input: PlaceOrder,
  ): Promise<Order> {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${userId}))`;
    const cart = await tx.cart.findUnique({
      where: { userId },
      include: {
        items: {
          include: {
            product: { include: { comboItems: { include: { product: withCategory } } } },
          },
        },
      },
    });
    if (!cart?.items.length) throw new BadRequestException('Cart is empty');

    const pending = await tx.order.count({ where: { userId, status: { in: UNPAID_STATUSES } } });
    if (pending >= MAX_PENDING_ORDERS) throw new ConflictException('Too many pending orders');

    const lastHour = new Date(Date.now() - 60 * 60 * 1000);
    const recent = await tx.order.count({ where: { userId, channel: 'online', createdAt: { gte: lastHour } } });
    if (recent >= MAX_ORDERS_PER_HOUR) throw new ConflictException('Too many recent orders');

    await this.assertUnpaidUnits(tx, userId, cart.items, input.payOnReceipt);

    const reserved = await this.takeStock(tx, cart.items, userId);
    const items = cart.items.map(toOrderItem);

    const delivery = input.fulfillment === 'delivery' ? await this.quote(tx, userId, input) : null;
    const subtotalCents = items.reduce((sum, item) => sum + item.unitPriceCents * item.quantity, 0);
    const deliveryFeeCents = delivery?.feeCents ?? 0;
    const { discountCents, couponCode } = await this.discount(tx, userId, subtotalCents, input.couponCode);
    const totalCents = subtotalCents + deliveryFeeCents - discountCents;
    if (totalCents !== input.expectedTotalCents) throw new ConflictException('Price changed');

    await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
    return tx.order.create({
      data: {
        userId,
        payOnReceipt: input.payOnReceipt,
        deliveryCode: String(randomInt(10_000)).padStart(4, '0'),
        status: input.payOnReceipt ? 'received' : 'pending_payment',
        customerName: input.customerName,
        customerPhone: input.customerPhone,
        fulfillment: input.fulfillment,
        address: delivery?.address,
        latitude: delivery?.latitude,
        longitude: delivery?.longitude,
        distanceMeters: delivery?.distanceMeters,
        durationSeconds: delivery?.durationSeconds,
        pickupCode: input.fulfillment === 'delivery' ? String(randomInt(10_000)).padStart(4, '0') : null,
        observation: input.observation || null,
        subtotalCents,
        deliveryFeeCents,
        discountCents,
        couponCode,
        totalCents,
        idempotencyKey: input.idempotencyKey,
        reserved,
        expiresAt: new Date(Date.now() + PAYMENT_WINDOW_MS),
        items: { create: items },
        history: {
          create: {
            status: input.payOnReceipt ? 'received' : 'pending_payment',
            changedBy: userId,
          },
        },
      },
      include: withItems,
    });
  }

  private async takeStock(
    tx: Prisma.TransactionClient,
    items: DemandedItem[],
    buyerId: string,
  ): Promise<Record<string, number>> {
    const demand = demandOf(items);
    for (const id of Object.keys(demand).sort()) {
      const { count } = await tx.product.updateMany({
        where: {
          id,
          active: true,
          paused: false,
          category: { active: true },
          OR: [{ stockQty: null }, { stockQty: { gte: demand[id] } }],
        },
        data: { stockQty: { decrement: demand[id] } },
      });
      if (count === 0) {
        const { name } = await tx.product.findUniqueOrThrow({ where: { id } });
        throw new ConflictException(`Unavailable: ${name}`);
      }
      await logStock(tx, id, 'sale', -demand[id], buyerId);
    }
    return demand;
  }

  private async assertUnpaidUnits(
    tx: Prisma.TransactionClient,
    userId: string,
    items: DemandedItem[],
    payOnReceipt: boolean,
  ): Promise<void> {
    const open = await tx.order.findMany({ where: { userId, status: { in: UNPAID_STATUSES } }, select: { reserved: true } });
    const demands = [demandOf(items), ...open.map(({ reserved }) => reserved as Record<string, number>)];
    const limited = await tx.product.findMany({
      where: {
        id: { in: demands.flatMap((demand) => Object.keys(demand)) },
        ...(payOnReceipt
          ? { comboItems: { none: {} } }
          : { OR: [{ stockQty: { not: null } }, { dailyLimit: { not: null } }] }),
      },
      select: { id: true },
    });
    const units = demands.reduce(
      (total, demand) => total + limited.reduce((sum, { id }) => sum + (demand[id] ?? 0), 0),
      0,
    );
    if (units > MAX_UNPAID_UNITS) throw new ConflictException('Too many units');
  }

  private async quote(tx: Prisma.TransactionClient, userId: string, input: PlaceOrder) {
    const address = await tx.address.findFirst({ where: { id: input.addressId!, userId } });
    if (!address) throw new BadRequestException('Address not found');
    const zone = findZone(await tx.deliveryZone.findMany(), address.district);
    if (!zone) throw new BadRequestException('Delivery unavailable for this neighborhood');
    const { street, number, complement, district, city, state, zipCode } = address;
    const settings = settingsSchema.parse((await tx.storeSettings.findUnique({ where: { id: 1 } })) ?? {});
    const { latitude, longitude, distanceMeters, durationSeconds } = address;
    return {
      latitude,
      longitude,
      distanceMeters,
      durationSeconds,
      feeCents: deliveryFee(settings, zone.feeCents, distanceMeters),
      address: `${street}, ${number} ${complement} · ${district} · ${city}/${state} · ${zipCode}`,
    };
  }

  private async release(
    tx: Prisma.TransactionClient,
    orderId: string,
    changedBy: string | null,
    userId?: string,
    statuses: string[] = UNPAID_STATUSES,
  ): Promise<boolean> {
    const { count } = await tx.order.updateMany({
      where: { id: orderId, userId, status: { in: statuses } },
      data: { status: 'cancelled' },
    });
    if (count === 0) return false;
    const { reserved, createdAt } = await tx.order.findUniqueOrThrow({ where: { id: orderId } });
    const orderDay = businessDay(createdAt);
    for (const [id, quantity] of Object.entries(reserved as Record<string, number>).sort()) {
      const { count: returned } = await tx.product.updateMany({
        where: { id, OR: [{ dailyLimit: null }, { stockDay: orderDay }] },
        data: { stockQty: { increment: quantity } },
      });
      if (returned) await logStock(tx, id, 'return', quantity, changedBy);
    }
    await tx.orderStatusHistory.create({ data: { orderId, status: 'cancelled', changedBy } });
    return true;
  }
}
