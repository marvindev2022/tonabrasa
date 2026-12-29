import { Injectable } from '@nestjs/common';
import { Prisma } from '../../../generated/prisma/client.js';
import { restockDaily } from '../../../shared/database/daily-stock.js';
import { PrismaService } from '../../../shared/database/prisma.service.js';
import { availabilityOf, effectivePrice } from '../../catalog/domain/product.js';
import { CartRepository } from '../app/cart.repository.js';
import { CartProduct, NewCartItem, StoredCart } from '../domain/cart.js';

const withParts = {
  include: {
    category: true,
    comboItems: { include: { product: { include: { category: true } } } },
  },
} as const;

type ProductRow = Prisma.ProductGetPayload<typeof withParts>;

const toCartProduct = (row: ProductRow): CartProduct => {
  const { onSale, stockQty } = availabilityOf(row, row.comboItems);
  return {
    name: row.name,
    priceCents: effectivePrice(row),
    stockQty,
    onSale: onSale && row.category.active,
    sidesIncluded: row.sidesIncluded,
  };
};

@Injectable()
export class PrismaCartRepository extends CartRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async create(userId: string | null): Promise<string> {
    const { id } = await this.prisma.cart.create({ data: { userId } });
    return id;
  }

  find(id: string): Promise<StoredCart | null> {
    return this.findWhere({ id });
  }

  findByUser(userId: string): Promise<StoredCart | null> {
    return this.findWhere({ userId });
  }

  async assign(cartId: string, userId: string): Promise<void> {
    await this.prisma.cart.update({
      where: { id: cartId },
      data: { userId, updatedAt: new Date() },
    });
  }

  async merge(fromId: string, intoId: string): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const items = await tx.cartItem.findMany({ where: { cartId: fromId } });
      for (const { productId, quantity, notes, observation } of items) {
        await tx.cartItem.upsert({
          where: { cartId_productId: { cartId: intoId, productId } },
          create: { cartId: intoId, productId, quantity, notes, observation },
          update: { quantity, notes, observation },
        });
      }
      await tx.cart.delete({ where: { id: fromId } });
      await tx.cart.update({ where: { id: intoId }, data: { updatedAt: new Date() } });
    });
  }

  private async findWhere(where: { id: string } | { userId: string }): Promise<StoredCart | null> {
    await restockDaily(this.prisma);
    const cart = await this.prisma.cart.findUnique({
      where,
      include: { items: { orderBy: { createdAt: 'asc' }, include: { product: withParts } } },
    });
    if (!cart) return null;
    return {
      id: cart.id,
      userId: cart.userId,
      items: cart.items.map(({ productId, quantity, notes, observation, product }) => ({
        productId,
        quantity,
        notes,
        observation,
        product: toCartProduct(product),
      })),
    };
  }

  async findProduct(id: string): Promise<CartProduct | null> {
    await restockDaily(this.prisma);
    const product = await this.prisma.product.findUnique({ where: { id }, ...withParts });
    return product && toCartProduct(product);
  }

  async sideNames(): Promise<string[]> {
    const products = await this.prisma.product.findMany({
      where: { active: true, paused: false, category: { isSides: true, active: true } },
      select: { name: true },
    });
    return products.map((product) => product.name);
  }

  async sidesLimits(productIds: string[]): Promise<Map<string, number>> {
    const products = await this.prisma.product.findMany({
      where: { id: { in: productIds } },
      select: { id: true, sidesIncluded: true },
    });
    return new Map(products.map(({ id, sidesIncluded }) => [id, sidesIncluded]));
  }

  async replaceItems(cartId: string, items: NewCartItem[]): Promise<void> {
    await this.prisma.$transaction([
      this.prisma.cartItem.deleteMany({ where: { cartId } }),
      this.prisma.cartItem.createMany({ data: items.map((item) => ({ cartId, ...item })) }),
      this.touch(cartId),
    ]);
  }

  async saveItem(
    cartId: string,
    productId: string,
    quantity: number,
    changes: { notes?: string | null; observation?: string | null },
  ): Promise<void> {
    await this.prisma.$transaction([
      this.prisma.cartItem.upsert({
        where: { cartId_productId: { cartId, productId } },
        create: { cartId, productId, quantity, ...changes },
        update: { quantity, ...changes },
      }),
      this.touch(cartId),
    ]);
  }

  async removeItem(cartId: string, productId: string): Promise<void> {
    await this.prisma.$transaction([
      this.prisma.cartItem.deleteMany({ where: { cartId, productId } }),
      this.touch(cartId),
    ]);
  }

  private touch(id: string) {
    return this.prisma.cart.update({ where: { id }, data: { updatedAt: new Date() } });
  }
}
