import { businessDay } from '../../../shared/database/daily-stock.js';
import { StoreOrder } from './order.js';
import { salesOf, storeHour } from './report.js';

const FAVORITE_PRODUCTS = 3;

const weekdayOf = (date: Date) => new Date(`${businessDay(date)}T12:00:00Z`).getUTCDay();
const hourOf = (date: Date) => Number(storeHour.format(date));

const count = <K>(totals: Map<K, number>, key: K, quantity = 1) => totals.set(key, (totals.get(key) ?? 0) + quantity);

const ranked = <K>(totals: Map<K, number>): [K, number][] => [...totals].sort((a, b) => b[1] - a[1]);

const customerOf = (userId: string, orders: StoreOrder[]) => {
  const newestFirst = [...orders].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  const weekdays = new Map<number, number>();
  const hours = new Map<number, number>();
  const products = new Map<string, number>();
  for (const order of newestFirst) {
    count(weekdays, weekdayOf(order.createdAt));
    count(hours, hourOf(order.createdAt));
    for (const item of order.items) count(products, item.productName, item.quantity);
  }
  const totalCents = orders.reduce((sum, order) => sum + order.totalCents, 0);
  const [latest] = newestFirst;
  return {
    userId,
    name: latest.customerName,
    phone: latest.customerPhone,
    orders: orders.length,
    totalCents,
    averageCents: Math.round(totalCents / orders.length),
    lastOrderAt: latest.createdAt,
    favoriteWeekday: ranked(weekdays)[0][0],
    favoriteHour: ranked(hours)[0][0],
    neighborhood: newestFirst.find((order) => order.address)?.address?.split(' · ')[1] ?? null,
    favoriteProducts: ranked(products)
      .slice(0, FAVORITE_PRODUCTS)
      .map(([name, quantity]) => ({ name, quantity })),
  };
};

export const buildCustomerInsights = (orders: StoreOrder[], days: number, now = new Date()) => {
  const online = salesOf(orders, days, now).filter((order) => order.channel === 'online');
  const byCustomer = new Map<string, StoreOrder[]>();
  const slots = new Map<string, { weekday: number; hour: number; orders: number }>();
  for (const order of online) {
    byCustomer.set(order.userId, [...(byCustomer.get(order.userId) ?? []), order]);
    const weekday = weekdayOf(order.createdAt);
    const hour = hourOf(order.createdAt);
    const slot = slots.get(`${weekday}-${hour}`) ?? { weekday, hour, orders: 0 };
    slot.orders += 1;
    slots.set(`${weekday}-${hour}`, slot);
  }
  return {
    slots: [...slots.values()],
    customers: [...byCustomer]
      .map(([userId, history]) => customerOf(userId, history))
      .sort((a, b) => b.totalCents - a.totalCents),
  };
};
