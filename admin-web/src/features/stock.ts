import { Product } from './catalog-api';

export const tracksStock = (product: Product): boolean =>
  !product.comboItems.length && product.dailyLimit === null;

export const isLow = ({ stockQty, minStock }: Product): boolean =>
  stockQty !== null && stockQty <= (minStock ?? 0);
