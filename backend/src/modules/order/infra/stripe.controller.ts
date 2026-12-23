import { BadRequestException, Controller, Headers, HttpCode, Post, RawBodyRequest, Req } from '@nestjs/common';
import { Request } from 'express';
import Stripe from 'stripe';
import { CardPaymentService } from '../app/card-payment.service.js';

@Controller('stripe')
export class StripeController {
  constructor(private readonly payments: CardPaymentService) {}

  @Post('webhook')
  @HttpCode(200)
  async webhook(@Req() request: RawBodyRequest<Request>, @Headers('stripe-signature') signature = '') {
    try {
      await this.payments.receive(request.rawBody!, signature);
    } catch (error) {
      if (error instanceof Stripe.errors.StripeSignatureVerificationError) throw new BadRequestException();
      throw error;
    }
  }
}
