import { Prisma } from '../../generated/prisma/client.js';

export const logStock = async (
  database: Prisma.TransactionClient,
  productId: string,
  type: string,
  quantity: number,
  createdBy: string | null,
  note = '',
): Promise<void> => {
  const product = await database.product.findUnique({ where: { id: productId } });
  if (!product || product.stockQty === null) return;
  await database.stockMovement.create({
    data: { productId, productName: product.name, type, quantity, createdBy, note },
  });
};
