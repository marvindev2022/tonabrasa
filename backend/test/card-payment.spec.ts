import { ConfigService } from '@nestjs/config';
import { describe, expect, it, vi } from 'vitest';
import { CardPaymentService } from '../src/modules/order/app/card-payment.service.js';

const setup = (confirmed: boolean, status = 'cancelled', paymentMethod: string | null = null, paid = {}) => {
  const refund = vi.fn();
  const event = {
    type: 'checkout.session.completed',
    data: {
      object: { id: 'cs_1', payment_status: 'paid', payment_intent: 'pi_1', metadata: { orderId: 'o1' }, amount_total: 1000, currency: 'brl', ...paid },
    },
  };
  const stripe = { webhooks: { constructEvent: () => event }, refunds: { create: refund } };
  const confirm = vi.fn(async () => confirmed);
  const find = vi.fn(async () => ({ status, paymentMethod, totalCents: 1000 }));
  const orders = { confirmCardPayment: confirm, find };
  const config = new ConfigService({ STRIPE_WEBHOOK_SECRET: 'secret' });
  const service = new CardPaymentService(stripe as never, orders as never, config as never);
  return { refund, confirm, find, receive: () => service.receive(Buffer.from(''), 'signature') };
};

const cancel = async (status: string, cardPaymentIntent: string | null) => {
  const refund = vi.fn();
  const orders = { find: async () => ({ status, fulfillment: 'pickup', cardPaymentIntent }) };
  const service = new CardPaymentService({ refunds: { create: refund } } as never, orders as never, new ConfigService() as never);
  await service.refundCancelled('o1', 'cancelled');
  return refund;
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

  it('keeps a payment confirmed by a concurrent delivery of the same event', async () => {
    const { receive, refund, find } = setup(false, 'paid', 'credit');
    find.mockResolvedValueOnce({ status: 'pending_payment', paymentMethod: null, totalCents: 1000 });
    await receive();
    expect(refund).not.toHaveBeenCalled();
  });

  it('refunds without confirming a payment that differs from the order total or currency', async () => {
    for (const paid of [{ amount_total: 900 }, { currency: 'usd' }]) {
      const { receive, refund, confirm } = setup(true, 'pending_payment', null, paid);
      await receive();
      expect(confirm).not.toHaveBeenCalled();
      expect(refund).toHaveBeenCalledWith({ payment_intent: 'pi_1' }, { idempotencyKey: 'refund-cs_1' });
    }
  });

  it('refunds when the store cancels an order paid by card', async () => {
    expect(await cancel('paid', 'pi_1')).toHaveBeenCalledWith({ payment_intent: 'pi_1' }, { idempotencyKey: 'refund-order-o1' });
    expect(await cancel('paid', null)).not.toHaveBeenCalled();
    expect(await cancel('completed', 'pi_1')).not.toHaveBeenCalled();
  });
});
