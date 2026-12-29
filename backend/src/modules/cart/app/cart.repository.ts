import { CartProduct, NewCartItem, StoredCart } from '../domain/cart.js';

export abstract class CartRepository {
  abstract create(userId: string | null): Promise<string>;
  abstract findByUser(userId: string): Promise<StoredCart | null>;
  abstract assign(cartId: string, userId: string): Promise<void>;
  abstract merge(fromId: string, intoId: string): Promise<void>;
  abstract find(id: string): Promise<StoredCart | null>;
  abstract findProduct(id: string): Promise<CartProduct | null>;
  abstract sideNames(): Promise<string[]>;
  abstract sidesLimits(productIds: string[]): Promise<Map<string, number>>;
  abstract replaceItems(cartId: string, items: NewCartItem[]): Promise<void>;
  abstract saveItem(
    cartId: string,
    productId: string,
    quantity: number,
    changes: { notes?: string | null; observation?: string | null },
  ): Promise<void>;
  abstract removeItem(cartId: string, productId: string): Promise<void>;
}
