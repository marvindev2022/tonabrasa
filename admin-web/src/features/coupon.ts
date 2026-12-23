import { Coupon, CouponData } from './coupon-api';

const storeDay = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' });

export const toData = ({ code, title, percent, expiresAt, active, featured }: Coupon): CouponData => ({
  code,
  title,
  percent,
  active,
  featured,
  validUntil: storeDay.format(new Date(expiresAt)),
});

export const isExpired = (coupon: Coupon, now = new Date()) => new Date(coupon.expiresAt) < now;

export const couponOffer = (coupons: Coupon[]): string => {
  const coupon = coupons.find((item) => item.active && !isExpired(item));
  return coupon
    ? ` Use o cupom ${coupon.code}: ${coupon.percent}% de desconto até ${new Date(coupon.expiresAt).toLocaleDateString('pt-BR')}.`
    : '';
};
