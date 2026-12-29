import { Loyalty } from '../../../store-web/src/features/orders-api';
import { request } from '../../../store-web/src/features/api';
import { Order } from '../../../store-web/src/features/orders-api';

export type PaymentMethod = 'cash' | 'pix' | 'debit' | 'credit';

export const paymentLabels: Record<string, string> = {
  cash: 'Dinheiro',
  pix: 'Pix',
  debit: 'Débito',
  credit: 'Crédito',
  unknown: 'Não informado',
};

export const channelLabels: Record<string, string> = { online: 'Site', counter: 'Balcão' };

export interface StoreOrder extends Order {
  channel: 'online' | 'counter';
  paymentMethod: PaymentMethod | null;
  customerName: string;
  customerPhone: string;
  nextStatuses: string[];
  needsCode: boolean;
  needsPickupCode: boolean;
  deliveryIssue: string | null;
  hasCourier: boolean;
  codeConfirmed: boolean;
}

const ORDER =
  'id number fulfillment address status deliveryFeeCents discountCents payOnReceipt totalCents expiresAt createdAt channel paymentMethod customerName customerPhone nextStatuses needsCode needsPickupCode hasCourier deliveryIssue codeConfirmed observation items { productId productName quantity unitPriceCents notes observation }';

export const fetchStoreOrders = async () =>
  (await request<{ storeOrders: StoreOrder[] }>(`{ storeOrders { ${ORDER} } }`)).storeOrders;

export interface Sale {
  idempotencyKey: string;
  paymentMethod: PaymentMethod;
  customerName: string;
  customerPhone: string | null;
  expectedTotalCents: number;
  items: { productId: string; quantity: number }[];
}

export const sell = (input: Sale) =>
  request('mutation ($input: SaleInput!) { sell(input: $input) { id } }', { input });

export const fetchSales = async (days: number) =>
  (await request<{ sales: StoreOrder[] }>(`query ($days: Int!) { sales(days: $days) { ${ORDER} } }`, { days }))
    .sales;

export const fetchCounterLoyalty = async (phone: string) =>
  (
    await request<{ counterLoyalty: Loyalty }>(
      'query ($phone: String!) { counterLoyalty(phone: $phone) { progress goal rewardCents } }',
      { phone },
    )
  ).counterLoyalty;

export interface Completion {
  paymentMethod: PaymentMethod | null;
  code?: string;
  withoutCode?: boolean;
  byStore?: boolean;
  reason?: string | null;
}

export const advanceOrder = async (id: string, status: string, completion: Completion) =>
  (
    await request<{ advanceOrder: StoreOrder[] }>(
      `mutation ($id: ID!, $status: String!, $paymentMethod: String, $code: String, $withoutCode: Boolean, $byStore: Boolean, $reason: String) { advanceOrder(id: $id, status: $status, paymentMethod: $paymentMethod, code: $code, withoutCode: $withoutCode, byStore: $byStore, reason: $reason) { ${ORDER} } }`,
      { id, status, ...completion },
    )
  ).advanceOrder;
