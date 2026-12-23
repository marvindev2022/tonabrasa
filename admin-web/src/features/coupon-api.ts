import { request } from '../../../store-web/src/features/api';

export interface CouponData {
  code: string;
  title: string;
  percent: number;
  validUntil: string;
  active: boolean;
  featured: boolean;
}

export interface Coupon extends Omit<CouponData, 'validUntil'> {
  expiresAt: string;
  uses: number;
}

export const fetchCoupons = async () =>
  (await request<{ coupons: Coupon[] }>('{ coupons { code title percent expiresAt active featured uses } }')).coupons;

export const saveCoupon = (input: CouponData) =>
  request('mutation ($input: CouponInput!) { saveCoupon(input: $input) }', { input });
