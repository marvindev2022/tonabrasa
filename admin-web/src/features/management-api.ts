import { request } from '../../../store-web/src/features/api';

export interface Total {
  key: string;
  quantity: number;
  revenueCents: number;
}

export interface Report {
  costedCents: number;
  costCents: number;
  discountCents: number;
  profitCents: number;
  uncostedCents: number;
  revenueCents: number;
  orders: number;
  averageCents: number;
  cancelled: number;
  byDay: Total[];
  byHour: Total[];
  fulfillments: Total[];
  neighborhoods: Total[];
  customers: number;
  returningCustomers: number;
  deliveryFeeCents: number;
  products: Total[];
  payments: Total[];
  channels: Total[];
}

export type MovementType = 'entry' | 'exit' | 'loss' | 'adjustment';

export interface Movement {
  id: string;
  productName: string;
  type: MovementType | 'sale' | 'return';
  quantity: number;
  note: string;
  createdAt: string;
}

export interface NewMovement {
  productId: string;
  type: MovementType;
  quantity: number;
  note: string;
}

const TOTAL = 'key quantity revenueCents';

export const fetchReport = async (days: number) =>
  (
    await request<{ report: Report }>(
      `query ($days: Int!) { report(days: $days) { costedCents costCents discountCents profitCents uncostedCents revenueCents orders averageCents cancelled byDay { ${TOTAL} } byHour { ${TOTAL} } fulfillments { ${TOTAL} } neighborhoods { ${TOTAL} } customers returningCustomers deliveryFeeCents products { ${TOTAL} } payments { ${TOTAL} } channels { ${TOTAL} } } }`,
      { days },
    )
  ).report;

export const fetchMovements = async () =>
  (
    await request<{ stockMovements: Movement[] }>(
      '{ stockMovements { id productName type quantity note createdAt } }',
    )
  ).stockMovements;

export const moveStock = (input: NewMovement) =>
  request('mutation ($input: MovementInput!) { moveStock(input: $input) }', { input });
