import { useEffect, useState } from 'react';
import { chooseCoupon, chosenCoupon, forgetCoupon } from './chosen-coupon';
import { Coupon, previewCoupon } from './coupons-api';

const messageOf = ({ message }: Error) =>
  /already used/.test(message) ? 'Você já usou esse cupom.' : 'Cupom inválido ou vencido.';

export const useCoupon = () => {
  const [code, setCode] = useState(chosenCoupon);
  const [coupon, setCoupon] = useState<Coupon | null>(null);
  const [error, setError] = useState('');

  const apply = (typed: string) =>
    previewCoupon(typed).then(
      (found) => {
        setCoupon(found);
        setError('');
        chooseCoupon(found.code);
      },
      (failure: Error) => {
        setCoupon(null);
        setError(messageOf(failure));
        forgetCoupon();
      },
    );

  useEffect(() => {
    if (chosenCoupon()) void apply(chosenCoupon());
  }, []);

  const clear = () => {
    forgetCoupon();
    setCoupon(null);
    setCode('');
  };

  return { code, setCode, coupon, error, apply: () => apply(code), clear };
};
