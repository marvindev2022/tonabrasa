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

export type Actor = 'customer' | 'courier' | 'store';

export type Channel = 'customer' | 'store' | 'courier';

interface AlertedOrder {
  id: string;
  number: number;
  userId: string;
  channel: string;
  fulfillment: string;
  runId: string | null;
  deliveryIssue: string | null;
  cancelReason?: string | null;
  run: { courierId: string } | null;
}

export const alertsFor = (order: AlertedOrder, event: string, by: Actor) => {
  if (order.channel !== 'online') return [];
  const alert = (audience: string, body: string) => ({ audience, orderId: order.id, title: `Pedido ${order.number}`, body });
  const reason = event === 'cancelled' && order.cancelReason ? ` Motivo: ${order.cancelReason}` : '';
  const customer = by !== 'customer' && messages[event] ? [alert(order.userId, `${messages[event]}${reason}`)] : [];
  const store = [
    event === 'new' && 'Pedido novo.',
    event === 'cancelled' && by === 'customer' && 'O cliente cancelou o pedido.',
    event === 'issue' && `Motoboy não entregou: ${order.deliveryIssue}`,
    event === 'completed' && by === 'courier' && 'Entregue pelo motoboy.',
  ].flatMap((body) => (body ? [alert('store', body)] : []));
  const offered = event === 'ready' && order.fulfillment === 'delivery' && !order.runId ? [alert('courier', 'Pronto para pegar na loja.')] : [];
  const dropped = event === 'cancelled' && order.run ? [alert(order.run.courierId, 'Cancelado. Não precisa entregar.')] : [];
  return [...customer, ...store, ...offered, ...dropped];
};

export const audiencesFor = (channel: string, role: unknown, userId: string): string[] | null => {
  if (channel === 'customer') return [userId];
  if (channel === 'store') return role === 'store_admin' || role === 'store_staff' ? ['store'] : null;
  if (channel === 'courier') return role === 'courier' || role === 'store_admin' ? ['courier', userId] : null;
  return null;
};
