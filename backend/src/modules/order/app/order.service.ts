import { ConflictException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { parse } from '../../../shared/validation/parse.js';
import {
  cancelReasonSchema,
  nextStatuses,
  findZone,
  isRelease,
  jumpedOrder,
  MAX_CODE_ATTEMPTS,
  Order,
  orderIdSchema,
  ratingSchema,
  orderStatusSchema,
  paymentMethodSchema,
  phoneSchema,
  placeOrderSchema,
  saleSchema,
  StoreOrder,
} from '../domain/order.js';
import { buildCustomerInsights } from '../domain/customer-insights.js';
import { buildReport, periodSchema, salesOf } from '../domain/report.js';
import { StoreService } from '../../store/app/store.service.js';
import { deliveryFee } from '../../store/domain/delivery-fee.js';
import { RouteMap } from '../infra/route-map.js';
import { OrderRepository } from './order.repository.js';

const DAY_MS = 24 * 60 * 60 * 1000;

const required = (viewerId: string | null): string => {
  if (!viewerId) throw new UnauthorizedException('Login required');
  return viewerId;
};

@Injectable()
export class OrderService {
  constructor(
    private readonly orders: OrderRepository,
    private readonly store: StoreService,
    private readonly routes: RouteMap,
  ) {}

  async deliveryQuote(addressId: string, viewerId: string | null) {
    const address = await this.measured(required(viewerId), parse(orderIdSchema, addressId));
    if (!address) throw new NotFoundException('Address not found');
    const zone = findZone(await this.orders.deliveryZones(), address.district);
    if (!zone) return { feeCents: null, distanceMeters: null };
    const settings = await this.store.settings();
    return {
      feeCents: deliveryFee(settings, zone.feeCents, address.distanceMeters),
      distanceMeters: address.distanceMeters,
    };
  }

  private async measured(userId: string, addressId: string) {
    const address = await this.orders.findAddress(userId, addressId);
    const { location, deliveryPerKmCents } = await this.store.settings();
    if (!address || address.distanceMeters !== null || !location || !deliveryPerKmCents) return address;
    const route = await this.routes.measure(location, address);
    if (!route) return address;
    await this.orders.saveRoute(address.id, route);
    return { ...address, ...route };
  }

  deliveryZones() {
    return this.orders.deliveryZones();
  }

  list(viewerId: string | null) {
    return this.orders.listByUser(required(viewerId));
  }

  loyalty(viewerId: string | null) {
    return this.orders.loyalty(required(viewerId));
  }

  async place(input: unknown, viewerId: string | null) {
    const userId = required(viewerId);
    const order = parse(placeOrderSchema, input);
    if (!(await this.store.info()).open) throw new ConflictException('Store closed');
    if (order.fulfillment === 'delivery') await this.measured(userId, order.addressId!);
    return this.orders.place(userId, order);
  }

  async rate(id: string, stars: number, viewerId: string | null) {
    const userId = required(viewerId);
    const rated = await this.orders.rate(parse(orderIdSchema, id), userId, parse(ratingSchema, stars));
    if (!rated) throw new ConflictException('Order cannot be rated');
    return this.orders.listByUser(userId);
  }

  async cancel(id: string, viewerId: string | null) {
    const userId = required(viewerId);
    const cancelled = await this.orders.cancelPending(parse(orderIdSchema, id), userId);
    if (!cancelled) throw new ConflictException('Order cannot be cancelled');
    return this.orders.listByUser(userId);
  }

  async storeOrders() {
    return (await this.orders.listAll()).map((order) => this.withActions(order));
  }

  sell(input: unknown, adminId: string | null) {
    return this.orders.sell(required(adminId), parse(saleSchema, input));
  }

  counterLoyalty(phone: string) {
    return this.orders.counterLoyalty(parse(phoneSchema, phone));
  }

  async sales(days: number) {
    const range = parse(periodSchema, days);
    const orders = await this.orders.listSince(new Date(Date.now() - range * DAY_MS));
    return salesOf(orders, range).map((order) => ({ ...this.withActions(order), nextStatuses: [] }));
  }

  async report(days: number) {
    const range = parse(periodSchema, days);
    const since = new Date(Date.now() - range * DAY_MS);
    return buildReport(await this.orders.listSince(since), range);
  }

  async customerInsights(days: number) {
    const range = parse(periodSchema, days);
    const since = new Date(Date.now() - range * DAY_MS);
    return buildCustomerInsights(await this.orders.listSince(since), range);
  }

  async advance(
    id: string,
    status: string,
    adminId: string | null,
    payment: string | null,
    proof: { code: string | null; skip: boolean; byStore?: boolean; reason?: string | null } = { code: null, skip: false },
  ) {
    const to = parse(orderStatusSchema, status);
    const order = await this.orders.find(parse(orderIdSchema, id));
    const paying = to === 'paid' || (to === 'completed' && order?.payOnReceipt);
    const paymentMethod = paying ? parse(paymentMethodSchema, payment) : null;
    const reason = to === 'cancelled' && proof.reason ? parse(cancelReasonSchema, proof.reason) : null;
    const allowed = order && nextStatuses(order.status, order.fulfillment).includes(to);
    if (allowed && isRelease(to)) await this.keepQueue(order.id);
    if (allowed && to === 'out_for_delivery') this.confirmPickup(order, proof);
    const codeConfirmed = Boolean(allowed) && to === 'completed' && (await this.confirmDelivery(order!, proof));
    if (!allowed || !(await this.orders.advance(order, to, required(adminId), paymentMethod, codeConfirmed))) {
      throw new ConflictException('Status change not allowed');
    }
    if (reason) await this.orders.saveCancelReason(order.id, reason);
    return this.storeOrders();
  }

  private confirmPickup({ pickupCode, runId }: StoreOrder, { code, byStore }: { code: string | null; byStore?: boolean }) {
    if (!pickupCode || (byStore && !runId)) return;
    if (!runId) throw new ConflictException('No courier');
    if (code !== pickupCode) throw new ConflictException('Wrong pickup code');
  }

  private async confirmDelivery(order: Order, { code, skip }: { code: string | null; skip: boolean }) {
    if (!order.deliveryCode || skip) return false;
    const remaining = await this.orders.countCodeAttempt(order.id, MAX_CODE_ATTEMPTS);
    if (remaining === null) throw new ConflictException('Code locked');
    if (code !== order.deliveryCode) throw new ConflictException(`Wrong code|${remaining}`);
    return true;
  }

  private async keepQueue(orderId: string) {
    const orders = await this.orders.listAll();
    const order = orders.find(({ id }) => id === orderId);
    const jumped = order && jumpedOrder(order, orders);
    if (jumped) throw new ConflictException(`Queue violation|${jumped.number}|${jumped.productName}`);
  }

  private withActions(order: StoreOrder) {
    return {
      ...order,
      deliveryCode: null,
      needsCode: Boolean(order.deliveryCode),
      pickupCode: null,
      needsPickupCode: Boolean(order.pickupCode),
      hasCourier: Boolean(order.runId),
      nextStatuses: nextStatuses(order.status, order.fulfillment),
    };
  }
}
