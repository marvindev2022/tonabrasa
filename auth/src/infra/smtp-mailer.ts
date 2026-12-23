import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createTransport } from 'nodemailer';
import { Mailer } from '../app/mailer.js';
import { Env } from '../config/env.js';

@Injectable()
export class SmtpMailer extends Mailer {
  private readonly logger = new Logger(SmtpMailer.name);

  constructor(private readonly config: ConfigService<Env, true>) {
    super();
  }

  async send(to: string, subject: string, text: string): Promise<void> {
    const url = this.config.get('SMTP_URL', { infer: true });
    if (!url) {
      if (this.config.get('NODE_ENV', { infer: true }) === 'development') this.logger.log(text);
      else this.logger.error('SMTP_URL is not set: e-mail not sent');
      return;
    }
    const from = this.config.get('MAIL_FROM', { infer: true });
    await createTransport(url).sendMail({ from, to, subject, text });
  }
}
