const CART = 'cartId';
const SIGNED_IN = 'signedIn';

export const storage = {
  cartId: (): string | null => localStorage.getItem(CART),
  saveCartId: (id: string | null) =>
    id ? localStorage.setItem(CART, id) : localStorage.removeItem(CART),
  signedIn: (): boolean => localStorage.getItem(SIGNED_IN) !== null,
  saveSignedIn: (signedIn: boolean) =>
    signedIn ? localStorage.setItem(SIGNED_IN, 'yes') : localStorage.removeItem(SIGNED_IN),
};
