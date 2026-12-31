import { ConflictException, Inject, Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Stripe from 'stripe';
import { Env } from '../../../config/env.js';
import { nextStatuses } from '../domain/order.js';
import { isPaidInFull } from '../domain/payment.js';
import { OrderRepository } from './order.repository.js';

export const STRIPE = Symbol('stripe');

@Injectable()
export class CardPaymentService {
  private readonly logger = new Logger(CardPaymentService.name);

  constructor(
    @Inject(STRIPE) private readonly stripe: Stripe | null,
    private readonly orders: OrderRepository,
    private readonly config: ConfigService<Env, true>,
  ) {}

  available({ status, totalCents }: { status: string; totalCents: number }) {
    return Boolean(this.stripe && this.storeUrl) && status === 'pending_payment' && totalCents > 0;
  }

  async checkout(orderId: string, userId: string | null) {
    if (!userId) throw new UnauthorizedException();
    const order = (await this.orders.listByUser(userId)).find(({ id }) => id === orderId);
    if (!order || !this.available(order)) throw new ConflictException('Card payment unavailable');
    const session = await this.stripe!.checkout.sessions.create(
      {
        mode: 'payment',
        allowed_payment_method_types: ['card'],
        metadata: { orderId },
        line_items: [
          { quantity: 1, price_data: { currency: 'brl', unit_amount: order.totalCents, product_data: { name: `Pedido ${order.number}` } } },
        ],
        success_url: `${this.storeUrl}/#conta/pedidos`,
        cancel_url: `${this.storeUrl}/#conta/pedidos`,
      },
      { idempotencyKey: `checkout-${orderId}` },
    );
    return session.url!;
  }

  async receive(payload: Buffer, signature: string) {
    const secret = this.config.get('STRIPE_WEBHOOK_SECRET', { infer: true });
    if (!this.stripe || !secret) throw new ConflictException('Card payment unavailable');
    const event = this.stripe.webhooks.constructEvent(payload, signature, secret);
    if (event.type !== 'checkout.session.completed' || event.data.object.payment_status !== 'paid') return;
    const { id, metadata, payment_intent: intent, amount_total: amountTotal, currency } = event.data.object;
    const orderId = metadata?.orderId;
    if (!orderId) return;
    const order = await this.orders.find(orderId);
    if (order && isPaidInFull(order.totalCents, amountTotal, currency)) {
      if (await this.orders.confirmCardPayment(orderId, String(intent))) return;
      const current = await this.orders.find(orderId);
      if (current && current.status !== 'cancelled' && current.paymentMethod === 'credit') return;
    } else {
      this.logger.warn(`Refunding card payment of order ${orderId}: paid ${amountTotal} ${currency}, expected ${order?.totalCents} brl`);
    }
    await this.stripe.refunds.create({ payment_intent: String(intent) }, { idempotencyKey: `refund-${id}` });
  }

  async refundCancelled(orderId: string, to: string) {
    if (to !== 'cancelled') return;
    const order = await this.orders.find(orderId);
    if (!order?.cardPaymentIntent || !nextStatuses(order.status, order.fulfillment).includes('cancelled')) return;
    if (!this.stripe) throw new ConflictException('Card payment unavailable');
    await this.stripe.refunds.create({ payment_intent: order.cardPaymentIntent }, { idempotencyKey: `refund-order-${orderId}` });
  }

  private get storeUrl() {
    return this.config.get('STORE_WEB_URL', { infer: true });
  }
}
