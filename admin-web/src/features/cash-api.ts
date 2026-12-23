import { Total } from './management-api';
import { request } from '../../../store-web/src/features/api';

export interface CashSession {
  id: string;
  openedAt: string;
  openingCents: number;
  expectedCents: number;
  countedCents: number | null;
  cashSalesCents: number | null;
}

export interface Cash {
  counter: Total[];
  online: Total[];
  current: CashSession | null;
  history: CashSession[];
}

const SESSION = 'id openedAt openingCents expectedCents countedCents cashSalesCents';

export const fetchCash = async () =>
  (await request<{ cash: Cash }>(`{ cash { counter { key quantity revenueCents } online { key quantity revenueCents } current { ${SESSION} } history { ${SESSION} } } }`)).cash;

export const openCash = (openingCents: number) =>
  request('mutation ($openingCents: Int!) { openCash(openingCents: $openingCents) }', { openingCents });

export const closeCash = (countedCents: number) =>
  request('mutation ($countedCents: Int!) { closeCash(countedCents: $countedCents) }', { countedCents });
