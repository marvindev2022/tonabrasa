import { randomUUID } from 'node:crypto';
import {
  BadRequestException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { beforeEach, describe, expect, it } from 'vitest';
import { CartRepository } from '../src/modules/cart/app/cart.repository.js';
import { CartService } from '../src/modules/cart/app/cart.service.js';
import { CartProduct, NewCartItem, StoredCart } from '../src/modules/cart/domain/cart.js';

class InMemoryCartRepository extends CartRepository {
  readonly carts = new Map<string, StoredCart>();
  readonly products = new Map<string, CartProduct>();

  async create(userId: string | null): Promise<string> {
    const id = randomUUID();
    this.carts.set(id, { id, userId, items: [] });
    return id;
  }

  async findByUser(userId: string): Promise<StoredCart | null> {
    return [...this.carts.values()].find((cart) => cart.userId === userId) ?? null;
  }

  async assign(cartId: string, userId: string) {
    this.carts.get(cartId)!.userId = userId;
  }

  async merge(fromId: string, intoId: string) {
    for (const { productId, quantity, notes, observation } of this.carts.get(fromId)!.items) {
      await this.saveItem(intoId, productId, quantity, { notes, observation });
    }
    this.carts.delete(fromId);
  }

  async find(id: string): Promise<StoredCart | null> {
    return this.carts.get(id) ?? null;
  }

  async findProduct(id: string): Promise<CartProduct | null> {
    return this.products.get(id) ?? null;
  }

  async sideNames() {
    return ['Arroz', 'Farofa'];
  }

  async sidesLimits(productIds: string[]) {
    return new Map(productIds.filter((id) => this.products.has(id)).map((id) => [id, this.products.get(id)!.sidesIncluded]));
  }

  async replaceItems(cartId: string, items: NewCartItem[]) {
    this.carts.get(cartId)!.items = items.map((item) => ({ ...item, product: this.products.get(item.productId)! }));
  }

  async saveItem(cartId: string, productId: string, quantity: number, changes: ItemChanges) {
    const current = this.carts.get(cartId)!.items.find((item) => item.productId === productId);
    await this.removeItem(cartId, productId);
    const product = this.products.get(productId)!;
    this.carts.get(cartId)!.items.push({
      productId,
      quantity,
      notes: changes.notes === undefined ? (current?.notes ?? null) : changes.notes,
      observation: changes.observation === undefined ? (current?.observation ?? null) : changes.observation,
      product,
    });
  }

  async removeItem(cartId: string, productId: string) {
    const cart = this.carts.get(cartId)!;
    cart.items = cart.items.filter((item) => item.productId !== productId);
  }
}

type ItemChanges = Parameters<CartRepository['saveItem']>[3];

describe('CartService', () => {
  const productId = randomUUID();
  let product: CartProduct;
  let repository: InMemoryCartRepository;
  let service: CartService;

  beforeEach(() => {
    product = { name: 'Espeto', priceCents: 900, stockQty: 3, onSale: true, sidesIncluded: 1 };
    repository = new InMemoryCartRepository();
    repository.products.set(productId, product);
    service = new CartService(repository);
  });

  it('accepts only offered sides, up to what the item includes', async () => {
    const chosen = await service.setItem({ productId, quantity: 1, sides: ['Arroz'] }, null);

    expect(chosen.items[0].sides).toEqual(['Arroz']);
    for (const sides of [['Arroz', 'Farofa'], ['Picanha']]) {
      await expect(service.setItem({ productId, quantity: 1, sides }, null)).rejects.toThrow(
        BadRequestException,
      );
    }
  });

  it('creates a cart, keeps it and prices it', async () => {
    const created = await service.setItem({ productId, quantity: 2 }, null);

    expect(created.totalCents).toBe(1800);
    expect(await service.find(created.id, null)).toEqual(created);
  });

  it('replaces the quantity and removes the item with zero', async () => {
    const { id } = await service.setItem({ productId, quantity: 1 }, null);

    expect((await service.setItem({ cartId: id, productId, quantity: 3 }, null)).totalCents).toBe(2700);
    expect((await service.setItem({ cartId: id, productId, quantity: 0 }, null)).items).toEqual([]);
  });

  it('does not create a cart for more than the stock', async () => {
    await expect(service.setItem({ productId, quantity: 4 }, null)).rejects.toThrow(BadRequestException);
    expect(repository.carts.size).toBe(0);
  });

  it('keeps an item that became unavailable but leaves it out of the total', async () => {
    const { id } = await service.setItem({ productId, quantity: 2 }, null);
    product.onSale = false;

    const cart = await service.find(id, null);

    expect(cart).toMatchObject({ totalCents: 0, items: [{ available: false }] });
  });

  it('lets the customer lower an item that sold out, never raise it', async () => {
    const { id } = await service.setItem({ productId, quantity: 2 }, null);
    product.stockQty = 0;

    await expect(service.setItem({ cartId: id, productId, quantity: 3 }, null)).rejects.toThrow(
      BadRequestException,
    );
    expect((await service.setItem({ cartId: id, productId, quantity: 1 }, null)).items[0].quantity).toBe(1);
  });

  it('rejects an unknown cart', async () => {
    await expect(
      service.setItem({ cartId: randomUUID(), productId, quantity: 1 }, null),
    ).rejects.toThrow(NotFoundException);
  });

  it('requires login to claim a cart', async () => {
    const { id } = await service.setItem({ productId, quantity: 1 }, null);

    await expect(service.claim(id, null)).rejects.toThrow(UnauthorizedException);
  });

  it('gives the guest cart to the customer and hides it from others', async () => {
    const userId = randomUUID();
    const { id } = await service.setItem({ productId, quantity: 1 }, null);

    await service.claim(id, userId);

    expect(await service.claim(null, userId)).toMatchObject({ id, totalCents: 900 });
    expect(await service.find(id, null)).toBeNull();
    expect(await service.find(id, randomUUID())).toBeNull();
    await expect(service.setItem({ cartId: id, productId, quantity: 2 }, null)).rejects.toThrow(
      NotFoundException,
    );
  });

  it('merges the guest cart into the saved one, keeping the newest quantity', async () => {
    const userId = randomUUID();
    const saved = await service.setItem({ productId, quantity: 1 }, userId);
    const guest = await service.setItem({ productId, quantity: 3 }, null);

    const merged = await service.claim(guest.id, userId);

    expect(merged).toMatchObject({ id: saved.id, totalCents: 2700 });
    expect(repository.carts.size).toBe(1);
  });

  it('replaces the whole customer cart at once, only for a signed in customer', async () => {
    const userId = randomUUID();
    await service.setItem({ productId, quantity: 1 }, userId);

    await service.replace([{ productId, quantity: 3, sides: ['Arroz'], observation: 'sem sal' }], userId);

    expect(await service.claim(null, userId)).toMatchObject({
      totalCents: 2700,
      items: [{ quantity: 3, sides: ['Arroz'], observation: 'sem sal' }],
    });
    await expect(service.replace([{ productId, quantity: 1 }], null)).rejects.toThrow(UnauthorizedException);
  });

  it('refuses a replacement with unknown products, repeated lines or extra sides', async () => {
    const userId = randomUUID();
    for (const lines of [
      [{ productId: randomUUID(), quantity: 1 }],
      [{ productId, quantity: 1 }, { productId, quantity: 2 }],
      [{ productId, quantity: 1, sides: ['Arroz', 'Farofa'] }],
    ]) {
      await expect(service.replace(lines, userId)).rejects.toThrow(BadRequestException);
    }
    expect(repository.carts.size).toBe(0);
  });
});
