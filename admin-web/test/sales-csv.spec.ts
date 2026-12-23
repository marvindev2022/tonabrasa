import { describe, expect, it } from 'vitest';
import { StoreOrder } from '../src/features/orders-api';
import { salesCsv } from '../src/features/sales-csv';

describe('salesCsv', () => {
  it('writes Brazilian numbers and neutralizes spreadsheet formulas', () => {
    const sale = {
      number: 7,
      createdAt: '2026-12-22T18:00:00Z',
      channel: 'counter',
      customerName: '=HYPERLINK("x")',
      paymentMethod: 'cash',
      items: [{ quantity: 2, productName: 'Carne' }],
      discountCents: 0,
      deliveryFeeCents: 0,
      totalCents: 2050,
    } as unknown as StoreOrder;

    const [, row] = salesCsv([sale]).split('\r\n');

    expect(row).toContain('"\'=HYPERLINK(""x"")"');
    expect(row).toContain('"20,50"');
  });
});
