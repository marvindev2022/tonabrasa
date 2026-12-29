import { Address } from '../../../generated/prisma/client.js';
import { Route } from '../infra/route-map.js';
import { Loyalty } from '../domain/loyalty.js';
import { NextStatus, Order, PlaceOrder, Sale, StoreOrder } from '../domain/order.js';

export abstract class OrderRepository {
  abstract findAddress(userId: string, id: string): Promise<Address | null>;
  abstract saveRoute(addressId: string, route: Route): Promise<void>;
  abstract deliveryZones(): Promise<{ neighborhood: string; feeCents: number }[]>;
  abstract loyalty(userId: string): Promise<Loyalty>;
  abstract counterLoyalty(phone: string): Promise<Loyalty>;
  abstract listByUser(userId: string): Promise<Order[]>;
  abstract place(userId: string, order: PlaceOrder): Promise<Order>;
  abstract rate(orderId: string, userId: string, stars: number): Promise<boolean>;
  abstract cancelPending(orderId: string, userId: string): Promise<boolean>;
  abstract listAll(): Promise<StoreOrder[]>;
  abstract find(orderId: string): Promise<StoreOrder | null>;
  abstract advance(
    order: StoreOrder,
    to: NextStatus,
    adminId: string,
    paymentMethod: string | null,
    codeConfirmed: boolean,
  ): Promise<boolean>;
  abstract saveCancelReason(orderId: string, reason: string): Promise<void>;
  abstract confirmCardPayment(orderId: string, paymentIntent: string): Promise<boolean>;
  abstract countCodeAttempt(orderId: string, limit: number): Promise<number | null>;
  abstract sell(adminId: string, sale: Sale): Promise<StoreOrder>;
  abstract listSince(since: Date): Promise<StoreOrder[]>;
  abstract cancelExpired(now: Date): Promise<void>;
}
