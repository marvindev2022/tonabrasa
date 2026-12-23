const CART = 'cartId';
const TOKENS = 'tokens';
const GREETED = 'mascotGreeted';

export interface Tokens {
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
}

export const storage = {
  greeted: (): boolean => localStorage.getItem(GREETED) !== null,
  markGreeted: () => localStorage.setItem(GREETED, 'yes'),
  cartId: (): string | null => localStorage.getItem(CART),
  saveCartId: (id: string | null) =>
    id ? localStorage.setItem(CART, id) : localStorage.removeItem(CART),
  tokens: (): Tokens | null => JSON.parse(localStorage.getItem(TOKENS) ?? 'null') as Tokens | null,
  saveTokens: (tokens: Tokens | null) =>
    tokens ? localStorage.setItem(TOKENS, JSON.stringify(tokens)) : localStorage.removeItem(TOKENS),
};
