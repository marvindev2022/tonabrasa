import { fetchMenu, request } from './api';
import { readLines, saveLines } from './cart-lines';
import { changeLine, priceLines } from './local-cart';

export type Fulfillment = 'delivery' | 'pickup';

export interface DeliveryQuote {
  feeCents: number | null;
  distanceMeters: number | null;
}

export interface DeliveryZone {
  neighborhood: string;
  feeCents: number;
}

export interface Order {
  id: string;
  number: number;
  fulfillment: Fulfillment;
  address: string | null;
  status: string;
  deliveryFeeCents: number;
  discountCents: number;
  couponCode: string | null;
  payOnReceipt: boolean;
  deliveryCode: string | null;
  cardAvailable: boolean;
  totalCents: number;
  pixCode?: string | null;
  expiresAt: string;
  createdAt: string;
  items: { productId: string; productName: string; quantity: number; unitPriceCents: number; notes: string | null; observation: string | null }[];
  observation: string | null;
  cancelReason: string | null;
  rating: number | null;
}

export interface NewOrder {
  idempotencyKey: string;
  fulfillment: Fulfillment;
  addressId: string | null;
  payOnReceipt: boolean;
  customerName: string;
  customerPhone: string;
  expectedTotalCents: number;
  observation: string;
  couponCode: string | null;
}

const ORDER =
  'cancelReason rating pixCode cardAvailable deliveryCode id number fulfillment address status deliveryFeeCents discountCents couponCode payOnReceipt totalCents expiresAt createdAt observation items { productId productName quantity unitPriceCents notes observation }';

export const fetchDeliveryQuote = async (addressId: string) =>
  (
    await request<{ deliveryQuote: DeliveryQuote }>(
      'query ($addressId: ID!) { deliveryQuote(addressId: $addressId) { feeCents distanceMeters } }',
      { addressId },
    )
  ).deliveryQuote;

export const fetchDeliveryZones = async () =>
  (await request<{ deliveryZones: DeliveryZone[] }>('{ deliveryZones { neighborhood feeCents } }'))
    .deliveryZones;

export interface Loyalty {
  progress: number;
  goal: number;
  rewardCents: number;
}

export const fetchLoyalty = async () =>
  (await request<{ loyalty: Loyalty }>('{ loyalty { progress goal rewardCents } }')).loyalty;

export const fetchOrders = async () =>
  (await request<{ myOrders: Order[] }>(`{ myOrders { ${ORDER} } }`)).myOrders;

export const placeOrder = async (input: NewOrder) =>
  request(`mutation ($input: PlaceOrderInput!) { placeOrder(input: $input) { id } }`, { input });

export const payWithCard = async (id: string) =>
  (await request<{ payWithCard: string }>('mutation ($id: ID!) { payWithCard(id: $id) }', { id })).payWithCard;

export const cancelOrder = async (id: string) =>
  (
    await request<{ cancelOrder: Order[] }>(
      `mutation ($id: ID!) { cancelOrder(id: $id) { ${ORDER} } }`,
      { id },
    )
  ).cancelOrder;

export const orderAgain = async ({ items }: Order): Promise<number> => {
  const menu = await fetchMenu();
  let lines = readLines();
  let added = 0;
  for (const { productId, quantity } of items) {
    const current = lines.find((line) => line.productId === productId)?.quantity ?? 0;
    const next = changeLine(lines, menu, productId, quantity - current).lines;
    if (next.some((line) => line.productId === productId) && priceLines(next, menu).items.find((item) => item.productId === productId)?.available) {
      lines = next;
      added += 1;
    }
  }
  saveLines(lines);
  return added;
};

export const rateOrder = async (id: string, stars: number) =>
  (
    await request<{ rateOrder: Order[] }>(
      `mutation ($id: ID!, $stars: Int!) { rateOrder(id: $id, stars: $stars) { ${ORDER} } }`,
      { id, stars },
    )
  ).rateOrder;
