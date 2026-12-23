import { accessToken } from './session';

export interface MenuProduct {
  id: string;
  name: string;
  description: string;
  highlight: string;
  photoUrl: string | null;
  priceCents: number;
  featured: boolean;
  sidesIncluded: number;
  contents: string;
  originalPriceCents: number | null;
  soldOut: boolean;
  lowStock: number | null;
}

export interface MenuCategory {
  id: string;
  name: string;
  isSides: boolean;
  isByWeight: boolean;
  products: MenuProduct[];
}

export interface CartItem {
  productId: string;
  name: string;
  quantity: number;
  sides: string[];
  observation: string | null;
  unitPriceCents: number;
  totalCents: number;
  available: boolean;
}

export interface Cart {
  id: string;
  totalCents: number;
  items: CartItem[];
}

const CART = 'id totalCents items { productId name quantity sides observation unitPriceCents totalCents available }';

export const request = async <T>(
  query: string,
  variables: object = {},
  givenToken?: string | null,
): Promise<T> => {
  const token = givenToken ?? (await accessToken());
  const response = await fetch(import.meta.env.VITE_API_URL, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...(token && { authorization: `Bearer ${token}` }),
    },
    body: JSON.stringify({ query, variables }),
  });
  const { data, errors } = (await response.json()) as { data: T; errors?: { message: string }[] };
  if (errors?.length) throw new Error(errors[0].message);
  return data;
};

export const fetchMenu = async () =>
  (
    await request<{ menu: MenuCategory[] }>(
      '{ menu { id name isSides isByWeight products { id name description highlight photoUrl priceCents originalPriceCents featured sidesIncluded contents soldOut lowStock } } }',
    )
  ).menu;

export const fetchCart = async (id: string) =>
  (await request<{ cart: Cart | null }>(`query ($id: ID!) { cart(id: $id) { ${CART} } }`, { id }))
    .cart;

export const claimCart = async (cartId: string | null) =>
  (
    await request<{ claimCart: Cart | null }>(
      `mutation ($cartId: ID) { claimCart(cartId: $cartId) { ${CART} } }`,
      { cartId },
    )
  ).claimCart;

export const setCartItem = async (input: {
  cartId: string | null;
  productId: string;
  quantity: number;
  sides?: string[];
  observation?: string;
}) =>
  (
    await request<{ setCartItem: Cart }>(
      `mutation ($input: SetCartItemInput!) { setCartItem(input: $input) { ${CART} } }`,
      { input },
    )
  ).setCartItem;
