import { z } from 'zod';

const PUSH_HOSTS = [
  'fcm.googleapis.com',
  '.push.services.mozilla.com',
  '.notify.windows.com',
  '.push.apple.com',
];

const isPushService = (value: string): boolean => {
  const { protocol, hostname } = new URL(value);
  return (
    protocol === 'https:' &&
    PUSH_HOSTS.some((host) => (host.startsWith('.') ? hostname.endsWith(host) : hostname === host))
  );
};

export const subscriptionSchema = z.object({
  endpoint: z.url().max(1000).refine(isPushService),
  p256dh: z.string().min(1).max(200),
  auth: z.string().min(1).max(100),
});

const messages: Record<string, string> = {
  paid: 'Pagamento confirmado.',
  preparing: 'Seu pedido está em preparo.',
  ready: 'Seu pedido está pronto.',
  out_for_delivery: 'Seu pedido saiu para entrega. Informe o código só quando receber.',
  completed: 'Pedido concluído. Bom apetite!',
  cancelled: 'Seu pedido foi cancelado.',
};

export const messageFor = (number: number, status: string) =>
  messages[status] ? { title: `Pedido ${number}`, body: messages[status], tag: `order-${number}` } : null;
