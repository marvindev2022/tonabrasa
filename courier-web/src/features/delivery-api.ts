import { request } from '../../../store-web/src/features/api';

export interface Stop {
  id: string;
  number: number;
  status: string;
  customerName: string;
  customerPhone: string;
  address: string | null;
  observation: string | null;
  latitude: number | null;
  longitude: number | null;
  totalCents: number;
  payOnReceipt: boolean;
}

export interface Run {
  id: string;
  distanceMeters: number | null;
  origin: string;
  path: [number, number][];
  orders: Stop[];
}

const STOP = 'id number status customerName customerPhone address observation latitude longitude totalCents payOnReceipt';

export const fetchDeliveries = () =>
  request<{ waitingDeliveries: Stop[]; deliveryRun: Run | null }>(
    `{ waitingDeliveries { ${STOP} } deliveryRun { id distanceMeters origin path orders { ${STOP} } } }`,
  );

export const startRun = (orderIds: string[]) =>
  request('mutation ($orderIds: [ID!]!) { startRun(orderIds: $orderIds) }', { orderIds });

export const deliverOrder = (id: string, code: string, paymentMethod: string | null) =>
  request(
    'mutation ($id: ID!, $code: String!, $paymentMethod: String) { deliverOrder(id: $id, code: $code, paymentMethod: $paymentMethod) }',
    { id, code, paymentMethod },
  );
