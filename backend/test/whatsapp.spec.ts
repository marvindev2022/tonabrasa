import { describe, expect, it } from 'vitest';
import { whatsappFor } from '../src/modules/notification/domain/whatsapp.js';

const order = { userId: 'customer-1', customerPhone: '(54) 99999-0000' };
const alert = (audience: string) => ({ audience, orderId: 'o1', title: 'Pedido 7', body: 'Seu pedido está pronto.' });

describe('whatsappFor', () => {
  it('sends only the customer alert, with the country code', () => {
    expect(whatsappFor(order, [alert('store'), alert('customer-1')])).toEqual({
      phone: '5554999990000',
      text: 'Pedido 7: Seu pedido está pronto.',
    });
  });

  it('keeps a number that already has the country code', () => {
    expect(whatsappFor({ ...order, customerPhone: '+55 54 99999-0000' }, [alert('customer-1')])?.phone).toBe('5554999990000');
  });

  it('sends nothing without a customer alert or a usable phone', () => {
    expect(whatsappFor(order, [alert('store'), alert('courier')])).toBeNull();
    for (const customerPhone of ['', '123', '1'.repeat(20)]) {
      expect(whatsappFor({ ...order, customerPhone }, [alert('customer-1')])).toBeNull();
    }
  });
});
