import { ConfigService } from '@nestjs/config';
import { describe, expect, it, vi } from 'vitest';
import { CardPaymentService } from '../src/modules/order/app/card-payment.service.js';

const setup = (confirmed: boolean, status = 'cancelled', paymentMethod: string | null = null) => {
  const refund = vi.fn();
  const event = {
    type: 'checkout.session.completed',
    data: { object: { id: 'cs_1', payment_status: 'paid', payment_intent: 'pi_1', metadata: { orderId: 'o1' } } },
  };
  const stripe = { webhooks: { constructEvent: () => event }, refunds: { create: refund } };
  const orders = { confirmCardPayment: async () => confirmed, find: async () => ({ status, paymentMethod }) };
  const config = new ConfigService({ STRIPE_WEBHOOK_SECRET: 'secret' });
  const service = new CardPaymentService(stripe as never, orders as never, config as never);
  return { refund, receive: () => service.receive(Buffer.from(''), 'signature') };
};

describe('card payment webhook', () => {
  it('keeps the money of a confirmed order and of a repeated notification', async () => {
    for (const { receive, refund } of [setup(true), setup(false, 'preparing', 'credit')]) {
      await receive();
      expect(refund).not.toHaveBeenCalled();
    }
  });

  it('refunds a payment for an order that was cancelled or paid another way', async () => {
    for (const { receive, refund } of [setup(false), setup(false, 'paid', 'pix')]) {
      await receive();
      expect(refund).toHaveBeenCalledWith({ payment_intent: 'pi_1' }, { idempotencyKey: 'refund-cs_1' });
    }
  });
});
