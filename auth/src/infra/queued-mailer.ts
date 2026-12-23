import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Queue, Worker } from 'bullmq';
import { Mailer } from '../app/mailer.js';
import { Env } from '../config/env.js';
import { SmtpMailer } from './smtp-mailer.js';

const QUEUE = 'mail';

interface Mail {
  to: string;
  subject: string;
  text: string;
}

@Injectable()
export class QueuedMailer extends Mailer implements OnModuleDestroy {
  private readonly logger = new Logger(QueuedMailer.name);
  private readonly queue: Queue<Mail>;
  private readonly worker: Worker<Mail>;

  constructor(config: ConfigService<Env, true>, smtp: SmtpMailer) {
    super();
    const connection = { url: config.get('REDIS_URL', { infer: true }) };
    this.queue = new Queue(QUEUE, { connection });
    this.worker = new Worker(QUEUE, ({ data }) => smtp.send(data.to, data.subject, data.text), { connection });
    this.worker.on('failed', (_job, error) => this.logger.error(error.message));
    this.queue.on('error', (error) => this.logger.error(error.message));
    this.worker.on('error', (error) => this.logger.error(error.message));
  }

  async send(to: string, subject: string, text: string): Promise<void> {
    await this.queue.add(
      'send',
      { to, subject, text },
      { attempts: 5, backoff: { type: 'exponential', delay: 5000 }, removeOnComplete: true, removeOnFail: { age: 3600 } },
    );
  }

  async onModuleDestroy(): Promise<void> {
    await this.worker.close();
    await this.queue.close();
  }
}
