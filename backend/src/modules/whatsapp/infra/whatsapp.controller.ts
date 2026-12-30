import { Body, Controller, Headers, HttpCode, Post, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { timingSafeEqual } from 'node:crypto';
import { Env } from '../../../config/env.js';
import { parse } from '../../../shared/validation/parse.js';
import { ChatService } from '../app/chat.service.js';
import { incomingSchema, phoneOf } from '../domain/chat.js';

@Controller('whatsapp')
export class WhatsappController {
  constructor(
    private readonly chat: ChatService,
    private readonly config: ConfigService<Env, true>,
  ) {}

  @Post('incoming')
  @HttpCode(200)
  async incoming(@Headers('x-webhook-token') token: string | undefined, @Body() body: unknown) {
    this.authorize(token);
    const message = parse(incomingSchema, body);
    const phone = phoneOf(message);
    const reply = phone && message.text.trim() ? await this.chat.reply(phone, message.text) : null;
    return { phone: phone && `55${phone}`, reply };
  }

  private authorize(token = '') {
    const expected = Buffer.from(this.config.get('WHATSAPP_WEBHOOK_TOKEN', { infer: true }) ?? '');
    const received = Buffer.from(token);
    if (!expected.length || received.length !== expected.length || !timingSafeEqual(received, expected)) {
      throw new UnauthorizedException();
    }
  }
}
