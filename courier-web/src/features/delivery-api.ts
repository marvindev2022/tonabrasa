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
  pickupCode: string | null;
  deliveryIssue: string | null;
  distanceMeters: number | null;
  durationSeconds: number | null;
  earningCents: number;
  fuelCents: number;
}

export interface Run {
  id: string;
  distanceMeters: number | null;
  durationSeconds: number | null;
  feeShareCents: number;
  fuelCents: number;
  origin: string;
  path: [number, number][];
  orders: Stop[];
}

const STOP = 'id number status customerName customerPhone address observation latitude longitude totalCents payOnReceipt pickupCode deliveryIssue distanceMeters durationSeconds earningCents fuelCents';

export interface Deliveries {
  waitingDeliveries: Stop[];
  cookingDeliveries: Stop[];
  deliveryRun: Run | null;
}

export const fetchDeliveries = () =>
  request<Deliveries>(
    `{ waitingDeliveries { ${STOP} } cookingDeliveries { ${STOP} } deliveryRun { id distanceMeters durationSeconds feeShareCents fuelCents origin path orders { ${STOP} } } }`,
  );

export const startRun = (orderIds: string[]) =>
  request('mutation ($orderIds: [ID!]!) { startRun(orderIds: $orderIds) }', { orderIds });

export const deliverOrder = (id: string, code: string, paymentMethod: string | null) =>
  request(
    'mutation ($id: ID!, $code: String!, $paymentMethod: String) { deliverOrder(id: $id, code: $code, paymentMethod: $paymentMethod) }',
    { id, code, paymentMethod },
  );

export const reportDeliveryIssue = (id: string, reason: string) =>
  request('mutation ($id: ID!, $reason: String!) { reportDeliveryIssue(id: $id, reason: $reason) }', { id, reason });

export interface FinishedRun {
  id: string;
  finishedAt: string;
  minutes: number;
  distanceMeters: number | null;
  feeShareCents: number;
  fuelCents: number;
  orderNumbers: number[];
  estimatedMinutes: number | null;
  deliveries: { number: number; rating: number | null; minutes: number }[];
}

export const fetchRuns = async (days: number) =>
  (
    await request<{ myRuns: FinishedRun[] }>(
      'query ($days: Int!) { myRuns(days: $days) { id finishedAt minutes distanceMeters feeShareCents fuelCents orderNumbers estimatedMinutes deliveries { number rating minutes } } }',
      { days },
    )
  ).myRuns;

export interface Rates {
  courierPercent: number;
  fuelPriceCents: number;
  kmPerLiter: number;
  deliveryMinutes: number;
  location: string;
}

export const fetchRates = async () =>
  (await request<{ courierRates: Rates }>('{ courierRates { courierPercent fuelPriceCents kmPerLiter deliveryMinutes location } }')).courierRates;

export interface Referral {
  friendName: string;
  deliveries: number;
  goal: number;
  bonusCents: number;
  earnedAt: string | null;
}

export const fetchReferrals = async () =>
  (await request<{ myReferrals: Referral[] }>('{ myReferrals { friendName deliveries goal bonusCents earnedAt } }')).myReferrals;
