import { channelLabels, paymentLabels, StoreOrder } from './orders-api';

const dateTime = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

const money = (cents: number): string => (cents / 100).toFixed(2).replace('.', ',');

const cell = (value: string): string => {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
};

export const salesCsv = (sales: StoreOrder[]): string => {
  const header = ['Pedido', 'Data', 'Origem', 'Cliente', 'Pagamento', 'Itens', 'Desconto', 'Entrega', 'Total'];
  const byDate = [...sales].sort((first, second) => first.createdAt.localeCompare(second.createdAt));
  const rows = byDate.map((sale) => [
    String(sale.number),
    dateTime.format(new Date(sale.createdAt)),
    channelLabels[sale.channel],
    sale.customerName,
    paymentLabels[sale.paymentMethod ?? 'unknown'],
    sale.items.map((item) => `${item.quantity}x ${item.productName}`).join(', '),
    money(sale.discountCents),
    money(sale.deliveryFeeCents),
    money(sale.totalCents),
  ]);
  return [header, ...rows].map((row) => row.map(cell).join(';')).join('\r\n');
};

export const downloadCsv = (name: string, content: string) => {
  const url = URL.createObjectURL(new Blob(['\ufeff', content], { type: 'text/csv;charset=utf-8' }));
  const link = Object.assign(document.createElement('a'), { href: url, download: name });
  link.click();
  URL.revokeObjectURL(url);
};
