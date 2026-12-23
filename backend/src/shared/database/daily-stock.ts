import { Prisma } from '../../generated/prisma/client.js';

const calendar = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' });

export const businessDay = (date = new Date()): string => calendar.format(date);

export const restockDaily = (database: Prisma.TransactionClient) => {
  const today = businessDay();
  return database.$executeRaw`
    UPDATE product SET stock_qty = daily_limit, stock_day = ${today}
    WHERE daily_limit IS NOT NULL AND stock_day IS DISTINCT FROM ${today}`;
};

export const remainingForLimit = (
  product: { dailyLimit: number | null; stockQty: number | null; stockDay: string | null },
  limit: number,
): number => {
  const soldToday =
    product.dailyLimit !== null && product.stockDay === businessDay()
      ? product.dailyLimit - (product.stockQty ?? 0)
      : 0;
  return Math.max(0, limit - soldToday);
};
