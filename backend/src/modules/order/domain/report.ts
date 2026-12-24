import { z } from 'zod';
import { businessDay } from '../../../shared/database/daily-stock.js';
import { StoreOrder } from './order.js';

export const periodSchema = z.number().int().min(1).max(365);

const DAY_MS = 24 * 60 * 60 * 1000;
const NOT_SOLD = ['pending_payment', 'received', 'cancelled'];

interface Total {
  key: string;
  quantity: number;
  revenueCents: number;
}

const add = (totals: Map<string, Total>, key: string, quantity: number, revenueCents: number) => {
  const total = totals.get(key) ?? { key, quantity: 0, revenueCents: 0 };
  total.quantity += quantity;
  total.revenueCents += revenueCents;
  totals.set(key, total);
};

const ranked = (totals: Map<string, Total>): Total[] =>
  [...totals.values()].sort((a, b) => b.revenueCents - a.revenueCents);

export const storeHour = new Intl.DateTimeFormat('en-GB', {
  hour: '2-digit',
  hourCycle: 'h23',
  timeZone: 'America/Sao_Paulo',
});

const calendarOf = (days: number, now: Date): string[] =>
  Array.from({ length: days }, (_, index) =>
    businessDay(new Date(now.getTime() - (days - 1 - index) * DAY_MS)),
  );

const inPeriod = (orders: StoreOrder[], calendar: string[]) =>
  orders.filter((order) => calendar.includes(businessDay(order.createdAt)));

const isSold = (order: StoreOrder) =>
  !NOT_SOLD.includes(order.status) && (!order.payOnReceipt || order.status === 'completed');

export const salesOf = (orders: StoreOrder[], days: number, now = new Date()) =>
  inPeriod(orders, calendarOf(days, now)).filter(isSold);

const COMBO_CONTENTS = / \(\d+× .*\)$/;

export const buildReport = (orders: StoreOrder[], days: number, now = new Date()) => {
  const calendar = calendarOf(days, now);
  const inRange = inPeriod(orders, calendar);
  const sold = inRange.filter(isSold);
  const byDay = new Map<string, Total>();
  const products = new Map<string, Total>();
  const payments = new Map<string, Total>();
  const channels = new Map<string, Total>();
  const byHour = new Map<string, Total>();
  const fulfillments = new Map<string, Total>();
  const neighborhoods = new Map<string, Total>();
  const buyers = new Map<string, number>();

  for (const order of sold) {
    add(byDay, businessDay(order.createdAt), 1, order.totalCents);
    add(payments, order.paymentMethod ?? 'unknown', 1, order.totalCents);
    add(channels, order.channel, 1, order.totalCents);
    add(byHour, storeHour.format(order.createdAt), 1, order.totalCents);
    const online = order.channel === 'online';
    add(fulfillments, online ? order.fulfillment : order.channel, 1, order.totalCents);
    if (online) buyers.set(order.userId, (buyers.get(order.userId) ?? 0) + 1);
    const district = order.address?.split(' · ')[1];
    if (district) add(neighborhoods, district, 1, order.totalCents);
    for (const item of order.items) {
      add(products, item.productName.replace(COMBO_CONTENTS, ''), item.quantity, item.quantity * item.unitPriceCents);
    }
  }

  const revenueCents = sold.reduce((sum, order) => sum + order.totalCents, 0);
  const items = sold.flatMap((order) => order.items);
  const costed = items.filter((item) => item.unitCostCents !== null);
  const costedCents = costed.reduce((sum, item) => sum + item.quantity * item.unitPriceCents, 0);
  const costCents = costed.reduce((sum, item) => sum + item.quantity * item.unitCostCents!, 0);
  const discountCents = sold.reduce((sum, order) => sum + order.discountCents, 0);
  const itemsCents = items.reduce((sum, item) => sum + item.quantity * item.unitPriceCents, 0);
  return {
    costedCents,
    costCents,
    discountCents,
    profitCents: costedCents - costCents - discountCents,
    uncostedCents: itemsCents - costedCents,
    revenueCents,
    orders: sold.length,
    averageCents: sold.length ? Math.round(revenueCents / sold.length) : 0,
    cancelled: inRange.filter((order) => order.status === 'cancelled').length,
    byDay: calendar.map((key) => byDay.get(key) ?? { key, quantity: 0, revenueCents: 0 }),
    products: ranked(products),
    payments: ranked(payments),
    channels: ranked(channels),
    fulfillments: ranked(fulfillments),
    neighborhoods: ranked(neighborhoods),
    customers: buyers.size,
    returningCustomers: [...buyers.values()].filter((count) => count > 1).length,
    deliveryFeeCents: sold.reduce((sum, order) => sum + order.deliveryFeeCents, 0),
    byHour: [...byHour.values()].sort((a, b) => a.key.localeCompare(b.key)),
  };
};
