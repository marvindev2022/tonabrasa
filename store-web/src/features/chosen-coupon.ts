const KEY = 'coupon';

export const chosenCoupon = () => localStorage.getItem(KEY) ?? '';

export const chooseCoupon = (code: string) => localStorage.setItem(KEY, code);

export const forgetCoupon = () => localStorage.removeItem(KEY);
