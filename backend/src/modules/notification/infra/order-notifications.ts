import { BadRequestException, ForbiddenException, Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Queue, Worker } from 'bullmq';
import { sendNotification, setVapidDetails, WebPushError } from 'web-push';
import { Env } from '../../../config/env.js';
import { PrismaService } from '../../../shared/database/prisma.service.js';
import { parse } from '../../../shared/validation/parse.js';
import { Actor, alertsFor, audiencesFor, subscriptionSchema } from '../domain/push.js';
import { whatsappFor } from '../domain/whatsapp.js';

const MAX_SUBSCRIPTIONS = 10;

const HISTORY = 30;

interface StatusChange {
  orderId: string;
  status: string;
  by?: Actor;
}

type Alert = ReturnType<typeof alertsFor>[number];

@Injectable()
export class OrderNotifications implements OnModuleDestroy {
  private readonly logger = new Logger(OrderNotifications.name);
  private readonly queue?: Queue<Alert>;
  private readonly worker?: Worker<Alert>;
  private readonly whatsapp?: { url: string; token: string };
  readonly publicKey: string | null;

  constructor(
    private readonly prisma: PrismaService,
    config: ConfigService<Env, true>,
  ) {
    const url = config.get('WHATSAPP_WEBHOOK_URL', { infer: true });
    const token = config.get('WHATSAPP_WEBHOOK_TOKEN', { infer: true });
    if (url && token) this.whatsapp = { url, token };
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

  list(channel: string, role: unknown, userId: string) {
    return this.prisma.notification.findMany({
      where: { audience: { in: this.audiences(channel, role, userId) } },
      orderBy: { createdAt: 'desc' },
      take: HISTORY,
    });
  }

  async subscribe(userId: string, input: unknown, channel: string, role: unknown): Promise<boolean> {
    this.audiences(channel, role, userId);
    const audience = channel === 'customer' ? null : channel;
    const { endpoint, p256dh, auth } = parse(subscriptionSchema, input);
    if (!this.publicKey) throw new BadRequestException('Notifications are disabled');
    const others = await this.prisma.pushSubscription.count({ where: { userId, endpoint: { not: endpoint } } });
    if (others >= MAX_SUBSCRIPTIONS) await this.prisma.pushSubscription.deleteMany({ where: { userId } });
    await this.prisma.pushSubscription.upsert({
      where: { endpoint },
      create: { endpoint, userId, p256dh, auth, audience },
      update: { userId, p256dh, auth, audience },
    });
    return true;
  }

  statusChanged(change: StatusChange): void {
    void this.publish(change).catch((error: Error) => this.logger.error(error.message));
  }

  private async publish({ orderId, status, by = 'store' }: StatusChange): Promise<void> {
    const order = await this.prisma.order.findUnique({ where: { id: orderId }, include: { run: true } });
    const alerts = order ? alertsFor(order, status, by) : [];
    if (!alerts.length) return;
    if (status === 'cancelled') await this.prisma.notification.deleteMany({ where: { orderId, audience: order!.userId } });
    await this.prisma.notification.createMany({ data: alerts });
    for (const alert of alerts) {
      await this.queue?.add('push', alert, { removeOnComplete: true, removeOnFail: { age: 3600 } });
    }
    await this.sendWhatsapp(order!, alerts, status);
  }

  private async sendWhatsapp(order: Parameters<typeof whatsappFor>[0], alerts: Alert[], status: string): Promise<void> {
    const message = this.whatsapp && whatsappFor(order, alerts, status);
    if (!message) return;
    const response = await fetch(this.whatsapp!.url, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-webhook-token': this.whatsapp!.token },
      body: JSON.stringify(message),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) this.logger.warn(`WhatsApp webhook answered ${response.status}`);
  }

  private audiences(channel: string, role: unknown, userId: string): string[] {
    const audiences = audiencesFor(channel, role, userId);
    if (!audiences) throw new ForbiddenException('Not allowed');
    return audiences;
  }

  private async send({ audience, orderId, title, body }: Alert): Promise<void> {
    const shared = audience === 'store' || audience === 'courier';
    const subscriptions = await this.prisma.pushSubscription.findMany({
      where: shared ? { audience } : { userId: audience },
    });
    const message = { title, body, tag: `order-${orderId}` };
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
