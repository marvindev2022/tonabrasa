export const isPaidInFull = (totalCents: number, paidCents: number | null, currency: string | null): boolean =>
  currency === 'brl' && paidCents === totalCents;
