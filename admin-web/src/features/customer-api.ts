import { request } from '../../../store-web/src/features/api';

export interface OrderSlot {
  weekday: number;
  hour: number;
  orders: number;
}

export interface CustomerProfile {
  userId: string;
  name: string;
  phone: string;
  orders: number;
  totalCents: number;
  averageCents: number;
  lastOrderAt: string;
  favoriteWeekday: number;
  favoriteHour: number;
  neighborhood: string | null;
  favoriteProducts: { name: string; quantity: number }[];
}

export interface CustomerInsights {
  slots: OrderSlot[];
  customers: CustomerProfile[];
}

export const fetchCustomerInsights = async (days: number) =>
  (
    await request<{ customerInsights: CustomerInsights }>(
      'query ($days: Int!) { customerInsights(days: $days) { slots { weekday hour orders } customers { userId name phone orders totalCents averageCents lastOrderAt favoriteWeekday favoriteHour neighborhood favoriteProducts { name quantity } } } }',
      { days },
    )
  ).customerInsights;
