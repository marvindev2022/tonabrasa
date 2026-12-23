export const toCents = (value: string): number => {
  const normalized = value.includes(',') ? value.replace(/\./g, '').replace(',', '.') : value;
  return Math.round(Number(normalized) * 100);
};

export const fromCents = (cents: number | null): string =>
  cents === null ? '' : (cents / 100).toFixed(2).replace('.', ',');
