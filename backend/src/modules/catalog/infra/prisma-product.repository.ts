import { Injectable } from '@nestjs/common';
import {
  businessDay,
  remainingForLimit,
  restockDaily,
} from '../../../shared/database/daily-stock.js';
import { PrismaService } from '../../../shared/database/prisma.service.js';
import { ProductRepository } from '../app/product.repository.js';
import { NewProduct, Product, ProductChanges } from '../domain/product.js';

const withCombo = { comboItems: { select: { productId: true, quantity: true } } } as const;

@Injectable()
export class PrismaProductRepository extends ProductRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async create({ comboItems, ...product }: NewProduct): Promise<Product> {
    const { _max } = await this.prisma.product.aggregate({
      where: { categoryId: product.categoryId },
      _max: { position: true },
    });
    const daily =
      product.dailyLimit === null
        ? {}
        : { stockQty: product.dailyLimit, stockDay: businessDay() };
    return this.prisma.product.create({
      data: {
        ...product,
        ...daily,
        position: (_max.position ?? -1) + 1,
        comboItems: { create: comboItems },
      },
      include: withCombo,
    });
  }

  async findAll(): Promise<Product[]> {
    await restockDaily(this.prisma);
    return this.prisma.product.findMany({
      orderBy: [{ position: 'asc' }, { name: 'asc' }],
      include: withCombo,
    });
  }

  update(id: string, { comboItems, dailyLimit, ...changes }: ProductChanges): Promise<Product | null> {
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM product WHERE id = ${id}::uuid FOR UPDATE`;
      const current = await tx.product.findUnique({ where: { id } });
      if (!current) return null;
      let daily = {};
      if (dailyLimit !== undefined && (dailyLimit !== null || current.dailyLimit !== null)) {
        daily =
          dailyLimit === null
            ? { dailyLimit, stockQty: null, stockDay: null }
            : {
                dailyLimit,
                stockQty: remainingForLimit(current, dailyLimit),
                stockDay: businessDay(),
              };
      }
      return tx.product.update({
        where: { id },
        data: {
          ...changes,
          ...daily,
          ...(comboItems && { comboItems: { deleteMany: {}, create: comboItems } }),
        },
        include: withCombo,
      });
    });
  }

  async remove(id: string): Promise<boolean> {
    const [, { count }] = await this.prisma.$transaction([
      this.prisma.cartItem.deleteMany({ where: { productId: id } }),
      this.prisma.product.deleteMany({ where: { id } }),
    ]);
    return count > 0;
  }
}
