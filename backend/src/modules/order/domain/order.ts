import { z } from 'zod';

export const PAYMENT_WINDOW_MS = 30 * 60 * 1000;
export const MAX_PENDING_ORDERS = 3;
export const MAX_UNPAID_UNITS = 50;
export const GUEST_CART_MS = 30 * 24 * 60 * 60 * 1000;

export const orderIdSchema = z.uuid();

export const paymentMethodSchema = z.enum(['cash', 'pix', 'debit', 'credit']);

export const MAX_ORDERS_PER_HOUR = 10;

export const cancelReasonSchema = z.string().trim().min(1).max(140);

const NAME = /^(?:[\p{L}\p{M}\p{N}' ’-]|\.(?= |$))*$/u;
const customerName = z.string().trim().max(80).regex(NAME, 'Invalid name');

export const phoneSchema = z
  .string()
  .transform((value) => value.replace(/\D/g, ''))
  .pipe(z.string().regex(/^\d{10,11}$/));

export const saleSchema = z.object({
  idempotencyKey: z.uuid(),
  paymentMethod: paymentMethodSchema,
  customerName: customerName.default(''),
  customerPhone: phoneSchema.nullish(),
  expectedTotalCents: z.number().int().min(0),
  items: z
    .array(z.object({ productId: z.uuid(), quantity: z.number().int().min(1).max(999) }))
    .min(1)
    .max(100),
});

export type Sale = z.infer<typeof saleSchema>;

export const orderStatusSchema = z.enum([
  'paid',
  'preparing',
  'ready',
  'out_for_delivery',
  'completed',
  'cancelled',
]);

export type NextStatus = z.infer<typeof orderStatusSchema>;

export const FINISHED_STATUSES = ['completed', 'cancelled'];

export const UNPAID_STATUSES = ['pending_payment', 'received'];
export const RESTOCKED_ON_CANCEL = [...UNPAID_STATUSES, 'paid'];

export const nextStatuses = (status: string, fulfillment: string): NextStatus[] => {
  if (status === 'pending_payment') return ['paid', 'cancelled'];
  if (status === 'received') return ['preparing', 'cancelled'];
  if (status === 'paid') return ['preparing', 'cancelled'];
  if (status === 'preparing') return ['ready', 'cancelled'];
  if (status === 'ready') return [fulfillment === 'delivery' ? 'out_for_delivery' : 'completed', 'cancelled'];
  return status === 'out_for_delivery' ? ['completed', 'cancelled'] : [];
};

const RELEASE_STATUSES = ['ready', 'out_for_delivery'];
const QUEUED_STATUSES = ['received', 'paid', 'preparing'];

export const isRelease = (status: string): boolean => RELEASE_STATUSES.includes(status);

const productsOf = ({ items, reserved }: StoreOrder): string[] => [
  ...items.map((item) => item.productId),
  ...Object.keys((reserved ?? {}) as Record<string, number>),
];

export const jumpedOrder = (order: StoreOrder, orders: StoreOrder[]) => {
  const wanted = new Set(productsOf(order));
  const ahead = orders
    .filter((other) => other.channel === 'online' && QUEUED_STATUSES.includes(other.status) && other.number < order.number)
    .sort((first, second) => first.number - second.number);
  for (const other of ahead) {
    if (!productsOf(other).some((id) => wanted.has(id))) continue;
    const theirs = new Set(productsOf(other));
    const shared =
      other.items.find((item) => wanted.has(item.productId)) ??
      order.items.find((item) => theirs.has(item.productId)) ??
      other.items[0];
    if (shared) return { number: other.number, productName: shared.productName };
  }
  return null;
};

export const MAX_CODE_ATTEMPTS = 10;

export const ratingSchema = z.number().int().min(1).max(5);

export const placeOrderSchema = z
  .object({
    idempotencyKey: z.uuid(),
    fulfillment: z.enum(['delivery', 'pickup']),
    addressId: z.uuid().nullish(),
    payOnReceipt: z.boolean().default(false),
    observation: z.string().trim().max(200).nullish(),
    couponCode: z.string().max(40).nullish(),
    customerName: customerName.refine((value) => value.length >= 2),
    customerPhone: z
      .string()
      .transform((value) => value.replace(/\D/g, ''))
      .pipe(z.string().regex(/^\d{10,11}$/)),
    expectedTotalCents: z.number().int().min(0),
  })
  .refine((order) => order.fulfillment === 'pickup' || Boolean(order.addressId), {
    message: 'Address required',
    path: ['addressId'],
  });

export type PlaceOrder = z.infer<typeof placeOrderSchema>;

export interface Order {
  id: string;
  number: number;
  fulfillment: string;
  address: string | null;
  status: string;
  subtotalCents: number;
  deliveryFeeCents: number;
  discountCents: number;
  couponCode: string | null;
  payOnReceipt: boolean;
  totalCents: number;
  observation: string | null;
  cancelReason?: string | null;
  deliveryCode: string | null;
  codeConfirmed: boolean;
  expiresAt: Date;
  createdAt: Date;
  items: {
    productId: string;
    productName: string;
    quantity: number;
    unitPriceCents: number;
    unitCostCents: number | null;
    notes: string | null;
    observation: string | null;
  }[];
}

const normalize = (value: string): string =>
  value.normalize('NFD').replace(/\p{Diacritic}/gu, '').trim().toLowerCase();

export const findZone = <T extends { neighborhood: string }>(
  zones: T[],
  district: string,
): T | undefined => zones.find((zone) => normalize(zone.neighborhood) === normalize(district));

export interface StoreOrder extends Order {
  reserved?: unknown;
  runId?: string | null;
  pickupCode?: string | null;
  deliveryIssue?: string | null;
  userId: string;
  channel: string;
  paymentMethod: string | null;
  cardPaymentIntent?: string | null;
  customerName: string;
  customerPhone: string;
}
