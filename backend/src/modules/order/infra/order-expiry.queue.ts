import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Queue, Worker } from 'bullmq';
import { Env } from '../../../config/env.js';
import { OrderRepository } from '../app/order.repository.js';

const SWEEP_MS = 60_000;

@Injectable()
export class OrderExpiryQueue implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(OrderExpiryQueue.name);
  private queue?: Queue;
  private worker?: Worker;

  constructor(
    private readonly orders: OrderRepository,
    private readonly config: ConfigService<Env, true>,
  ) {}

  async onModuleInit() {
    const connection = { url: this.config.get('REDIS_URL', { infer: true }) };
    const name = `order-expiry-${this.config.get('STORE_ID', { infer: true })}`;
    this.queue = new Queue(name, { connection });
    this.worker = new Worker(name, () => this.orders.cancelExpired(new Date()), { connection });
    this.queue.on('error', (error) => this.logger.error(error.message));
    this.worker.on('error', (error) => this.logger.error(error.message));
    this.worker.on('failed', (_job, error) => this.logger.error(error.message));
    await this.queue.upsertJobScheduler(
      'sweep',
      { every: SWEEP_MS },
      { name: 'sweep', opts: { removeOnComplete: true, removeOnFail: 100 } },
    );
  }

  async onModuleDestroy() {
    await this.worker?.close();
    await this.queue?.close();
  }
}
