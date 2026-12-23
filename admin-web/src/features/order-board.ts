import { StoreOrder } from './orders-api';

export const columns = [
  { key: 'new', title: 'Novos', statuses: ['pending_payment', 'received', 'paid'] },
  { key: 'preparing', title: 'Em preparo', statuses: ['preparing'] },
  { key: 'ready', title: 'Prontos', statuses: ['ready'] },
  { key: 'delivery', title: 'Em entrega', statuses: ['out_for_delivery'] },
  { key: 'done', title: 'Concluídos', statuses: ['completed'] },
];

export type Column = (typeof columns)[number];

const RECENT_DONE = 15;

export const ordersIn = (orders: StoreOrder[], column: Column): StoreOrder[] => {
  const matches = orders.filter((order) => order.channel === 'online' && column.statuses.includes(order.status));
  return column.key === 'done'
    ? matches.sort((first, second) => second.number - first.number).slice(0, RECENT_DONE)
    : matches.sort((first, second) => first.number - second.number);
};

export const stepsOf = (order: StoreOrder) => {
  const route = columns.filter((column) => order.fulfillment === 'delivery' || column.key !== 'delivery');
  const current = route.findIndex((column) => column.statuses.includes(order.status));
  return route.map((column, index) => ({ title: column.title, reached: index <= current, current: index === current }));
};

export const statusFor = (order: StoreOrder, column: Column): string | undefined =>
  order.nextStatuses.find((status) => column.statuses.includes(status));

export const collectsPayment = (order: StoreOrder, status: string): boolean =>
  status === 'paid' || (status === 'completed' && order.payOnReceipt);

export const needsDetails = (order: StoreOrder, status: string): boolean =>
  collectsPayment(order, status) || (status === 'completed' && order.needsCode) ||
  (status === 'out_for_delivery' && order.needsPickupCode);

export const waitingFor = (createdAt: string, now = Date.now()): string => {
  const minutes = Math.max(0, Math.floor((now - new Date(createdAt).getTime()) / 60_000));
  if (minutes < 60) return `há ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  return hours < 24 ? `há ${hours} h ${minutes % 60} min` : `há ${Math.floor(hours / 24)} d`;
};
