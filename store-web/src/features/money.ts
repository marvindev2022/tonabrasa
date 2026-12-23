const full = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const whole = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  maximumFractionDigits: 0,
});

export const formatMoney = (cents: number): string => full.format(cents / 100);

export const formatPrice = (cents: number): string =>
  (cents % 100 ? full : whole).format(cents / 100);
