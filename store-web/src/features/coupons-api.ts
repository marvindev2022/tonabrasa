import { request } from './api';

export interface Coupon {
  code: string;
  title: string;
  percent: number;
  expiresAt: string;
}

const COUPON = 'code title percent expiresAt';

export const fetchFeaturedCoupons = async () =>
  (await request<{ featuredCoupons: Coupon[] }>(`{ featuredCoupons { ${COUPON} } }`)).featuredCoupons;

export const previewCoupon = async (code: string) =>
  (await request<{ couponPreview: Coupon }>(`query ($code: String!) { couponPreview(code: $code) { ${COUPON} } }`, { code }))
    .couponPreview;
