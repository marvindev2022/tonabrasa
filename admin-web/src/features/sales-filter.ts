import { StoreOrder } from './orders-api';

export const PAGE_SIZE = 15;

export interface SalesFilters {
  channel: string;
  payment: string;
  fulfillment: string;
  search: string;
}

export const noFilters: SalesFilters = { channel: '', payment: '', fulfillment: '', search: '' };

export const filterSales = (sales: StoreOrder[], { channel, payment, fulfillment, search }: SalesFilters) => {
  const term = search.trim().toLocaleLowerCase('pt-BR');
  return sales
    .filter(
      (sale) =>
        (!channel || sale.channel === channel) &&
        (!payment || (sale.paymentMethod ?? 'unknown') === payment) &&
        (!fulfillment || (sale.channel === 'online' && sale.fulfillment === fulfillment)) &&
        (!term || `#${sale.number} ${sale.customerName}`.toLocaleLowerCase('pt-BR').includes(term)),
    )
    .sort((first, second) => second.number - first.number);
};
