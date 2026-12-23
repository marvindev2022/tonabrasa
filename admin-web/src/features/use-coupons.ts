import { useCallback, useEffect, useState } from 'react';
import { useAction } from '../../../store-web/src/features/use-action';
import { Coupon, CouponData, fetchCoupons, saveCoupon } from './coupon-api';

export const useCoupons = () => {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const { pending, run } = useAction();

  const refresh = useCallback(async () => setCoupons(await fetchCoupons()), []);

  useEffect(() => {
    void refresh().catch(() => undefined);
  }, [refresh]);

  const save = (data: CouponData) =>
    run(async () => {
      try {
        await saveCoupon(data);
      } catch (error) {
        throw new Error('Não foi possível salvar o cupom. Use de 3 a 20 letras ou números no código.', { cause: error });
      }
      await refresh();
    });

  return { coupons, pending, save };
};
