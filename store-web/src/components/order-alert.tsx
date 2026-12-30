import { useEffect, useRef, useState } from 'react';
import { playChime, unlockSound } from '../features/chime';
import { fetchOrders, Order } from '../features/orders-api';
import { isSignedIn } from '../features/session';
import { showToast } from '../features/toast';

const REFRESH_MS = 5000;

const messages: Record<string, string> = {
  pending_payment: 'aguarda o pagamento',
  received: 'foi recebido pela loja',
  paid: 'está pago e aguarda o preparo',
  preparing: 'está em preparo',
  ready: 'está pronto',
  out_for_delivery: 'saiu para entrega',
};

const DISMISSED_KEY = 'dismissedAlerts';

const alertKey = ({ id, status }: Order) => `${id}:${status}`;

const storedDismissals = (): string[] => JSON.parse(sessionStorage.getItem(DISMISSED_KEY) ?? '[]');

const announce = (order: Order, previous: string | undefined) => {
  if (!previous || previous === order.status) return;
  if (order.status === 'completed') showToast('success', `Pedido ${order.number} concluído. Bom apetite!`);
  if (order.status === 'cancelled') showToast('error', `O pedido ${order.number} foi cancelado.${order.cancelReason ? ` ${order.cancelReason}` : ''}`);
  playChime();
  navigator.vibrate?.([200, 100, 200]);
};

export const OrderAlert = () => {
  const [alerts, setAlerts] = useState<Order[]>([]);
  const [dismissed, setDismissed] = useState(storedDismissals);
  const seen = useRef(new Map<string, string>());

  useEffect(() => {
    if (!isSignedIn()) return;
    window.addEventListener('pointerdown', unlockSound);
    const load = () =>
      fetchOrders().then(
        (orders) => {
          orders.forEach((order) => announce(order, seen.current.get(order.id)));
          seen.current = new Map(orders.map((order) => [order.id, order.status]));
          setAlerts(orders.filter((order) => order.status in messages));
        },
        () => undefined,
      );
    void load();
    const timer = setInterval(load, REFRESH_MS);
    return () => {
      clearInterval(timer);
      window.removeEventListener('pointerdown', unlockSound);
    };
  }, []);

  const dismiss = (order: Order) => {
    const next = [...dismissed, alertKey(order)];
    sessionStorage.setItem(DISMISSED_KEY, JSON.stringify(next));
    setDismissed(next);
  };

  return (
    <div className="order-alerts" role="status">
      {alerts
        .filter((order) => !dismissed.includes(alertKey(order)))
        .map((order) => (
          <p key={order.id}>
            <a href="#conta/pedidos">
              Seu pedido {order.number} {messages[order.status]}.
              {order.status === (order.fulfillment === 'delivery' ? 'out_for_delivery' : 'ready') && order.deliveryCode && ` Código: ${order.deliveryCode}.`}
            </a>
            <button type="button" aria-label={`Fechar aviso do pedido ${order.number}`} onClick={() => dismiss(order)}>
              ×
            </button>
          </p>
        ))}
    </div>
  );
};
