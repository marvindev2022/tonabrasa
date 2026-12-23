import { BadRequestException, Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Queue, Worker } from 'bullmq';
import { sendNotification, setVapidDetails, WebPushError } from 'web-push';
import { Env } from '../../../config/env.js';
import { PrismaService } from '../../../shared/database/prisma.service.js';
import { parse } from '../../../shared/validation/parse.js';
import { messageFor, subscriptionSchema } from '../domain/push.js';

const MAX_SUBSCRIPTIONS = 10;

interface StatusChange {
  orderId: string;
  status: string;
}

@Injectable()
export class OrderNotifications implements OnModuleDestroy {
  private readonly logger = new Logger(OrderNotifications.name);
  private readonly queue?: Queue<StatusChange>;
  private readonly worker?: Worker<StatusChange>;
  readonly publicKey: string | null;

  constructor(
    private readonly prisma: PrismaService,
    config: ConfigService<Env, true>,
  ) {
    const publicKey = config.get('VAPID_PUBLIC_KEY', { infer: true });
    const privateKey = config.get('VAPID_PRIVATE_KEY', { infer: true });
    this.publicKey = publicKey && privateKey ? publicKey : null;
    if (!publicKey || !privateKey) return;
    setVapidDetails(config.get('VAPID_SUBJECT', { infer: true }), publicKey, privateKey);
    const connection = { url: config.get('REDIS_URL', { infer: true }) };
    const name = `order-notifications-${config.get('STORE_ID', { infer: true })}`;
    this.queue = new Queue(name, { connection });
    this.worker = new Worker(name, ({ data }) => this.send(data), { connection });
    this.queue.on('error', (error) => this.logger.error(error.message));
    this.worker.on('error', (error) => this.logger.error(error.message));
    this.worker.on('failed', (_job, error) => this.logger.error(error.message));
  }

  async subscribe(userId: string, input: unknown): Promise<boolean> {
    const { endpoint, p256dh, auth } = parse(subscriptionSchema, input);
    if (!this.publicKey) throw new BadRequestException('Notifications are disabled');
    const others = await this.prisma.pushSubscription.count({ where: { userId, endpoint: { not: endpoint } } });
    if (others >= MAX_SUBSCRIPTIONS) await this.prisma.pushSubscription.deleteMany({ where: { userId } });
    await this.prisma.pushSubscription.upsert({
      where: { endpoint },
      create: { endpoint, userId, p256dh, auth },
      update: { userId, p256dh, auth },
    });
    return true;
  }

  statusChanged(change: StatusChange): void {
    void this.queue
      ?.add('status', change, { removeOnComplete: true, removeOnFail: { age: 3600 } })
      .catch((error: Error) => this.logger.error(error.message));
  }

  private async send({ orderId, status }: StatusChange): Promise<void> {
    const order = await this.prisma.order.findUnique({ where: { id: orderId } });
    const message = order && order.channel === 'online' && messageFor(order.number, status);
    if (!order || !message) return;
    const subscriptions = await this.prisma.pushSubscription.findMany({ where: { userId: order.userId } });
    await Promise.all(
      subscriptions.map(async ({ endpoint, p256dh, auth }) => {
        try {
          await sendNotification({ endpoint, keys: { p256dh, auth } }, JSON.stringify(message), {
            TTL: 3600,
            timeout: 10_000,
          });
        } catch (error) {
          if (error instanceof WebPushError && [404, 410].includes(error.statusCode)) {
            await this.prisma.pushSubscription.deleteMany({ where: { endpoint } });
          } else this.logger.warn((error as Error).message);
        }
      }),
    );
  }

  async onModuleDestroy() {
    await this.worker?.close();
    await this.queue?.close();
  }
}
