import { StoreOrder } from './orders-api';

export const latestNumber = (orders: StoreOrder[]): number =>
  Math.max(0, ...orders.map((order) => order.number));
