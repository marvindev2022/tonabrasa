import { StoreOrder } from './orders-api';

export const isSpecial = (order: StoreOrder): boolean =>
  Boolean(order.observation) || order.items.some((item) => item.observation);
