import { describe, expect, it } from 'vitest';
import { whatsappFor } from '../src/modules/notification/domain/whatsapp.js';

const order = {
  userId: 'customer-1',
  customerName: 'CAMILLA SOUZA',
  customerPhone: '(54) 99999-0000',
  number: 7,
  fulfillment: 'delivery',
  deliveryCode: '1234',
};
const alerts = [{ audience: 'store' }, { audience: 'customer-1' }];
const afternoon = new Date('2026-12-29T18:00:00Z');

describe('whatsappFor', () => {
  it('greets the customer by name and time of day', () => {
    expect(whatsappFor(order, alerts, 'out_for_delivery', afternoon)).toEqual({
      phone: '5554999990000',
      text: 'Boa tarde, Camilla! Aqui é do *Tô na Brasa*.\n\nSeu pedido *#7* está saindo para entrega 🛵\n\nSeu código de entrega é *1234*. Informe só quando o pedido estiver em mãos, combinado?',
    });
    expect(whatsappFor(order, alerts, 'preparing', new Date('2026-12-29T12:00:00Z'))?.text).toContain('Bom dia');
    expect(whatsappFor(order, alerts, 'preparing', new Date('2026-12-29T23:00:00Z'))?.text).toContain('Boa noite');
  });

  it('invites a pickup customer to come and get the order', () => {
    expect(whatsappFor({ ...order, fulfillment: 'pickup' }, alerts, 'ready', afternoon)?.text).toContain('Pode vir buscar');
  });

  it('tells why the order was cancelled', () => {
    expect(whatsappFor({ ...order, cancelReason: 'Acabou a picanha' }, alerts, 'cancelled', afternoon)?.text).toContain('Motivo: Acabou a picanha');
  });

  it('keeps a number that already has the country code', () => {
    expect(whatsappFor({ ...order, customerPhone: '+55 54 99999-0000' }, alerts, 'ready')?.phone).toBe('5554999990000');
  });

  it('sends nothing without a customer alert, a known status or a usable phone', () => {
    expect(whatsappFor(order, [{ audience: 'store' }], 'ready')).toBeNull();
    expect(whatsappFor(order, alerts, 'issue')).toBeNull();
    for (const customerPhone of ['', '123', '1'.repeat(20)]) {
      expect(whatsappFor({ ...order, customerPhone }, alerts, 'ready')).toBeNull();
    }
  });
});
