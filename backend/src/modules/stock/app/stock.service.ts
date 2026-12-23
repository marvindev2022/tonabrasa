import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '../../../shared/database/prisma.service.js';
import { parse } from '../../../shared/validation/parse.js';
import { movementSchema, stockAfter } from '../domain/movement.js';

@Injectable()
export class StockService {
  constructor(private readonly prisma: PrismaService) {}

  movements() {
    return this.prisma.stockMovement.findMany({ orderBy: { createdAt: 'desc' }, take: 100 });
  }

  async move(input: unknown, adminId: string | null): Promise<boolean> {
    if (!adminId) throw new UnauthorizedException('Login required');
    const movement = parse(movementSchema, input);
    const { productId, type, note } = movement;
    await this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM product WHERE id = ${productId}::uuid FOR UPDATE`;
      const product = await tx.product.findUnique({
        where: { id: productId },
        include: { comboItems: true },
      });
      if (!product || product.comboItems.length || product.dailyLimit !== null) {
        throw new BadRequestException('Stock not managed for this product');
      }
      const stockQty = stockAfter(product.stockQty, movement);
      if (stockQty === null) throw new BadRequestException('Not enough stock');
      await tx.product.update({ where: { id: productId }, data: { stockQty } });
      await tx.stockMovement.create({
        data: {
          productId,
          productName: product.name,
          type,
          note,
          quantity: stockQty - (product.stockQty ?? 0),
          createdBy: adminId,
        },
      });
    });
    return true;
  }
}
