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

const announce = (order: Order, previous: string | undefined) => {
  if (!previous || previous === order.status) return;
  if (order.status === 'completed') showToast('success', `Pedido ${order.number} concluído. Bom apetite!`);
  if (order.status === 'cancelled') showToast('error', `O pedido ${order.number} foi cancelado.`);
  playChime();
  navigator.vibrate?.([200, 100, 200]);
};

export const OrderAlert = () => {
  const [alerts, setAlerts] = useState<Order[]>([]);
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

  return (
    <div className="order-alerts" role="status">
      {alerts.map((order) => (
        <a key={order.id} href="#conta/pedidos">
          Seu pedido {order.number} {messages[order.status]}.
          {order.status === (order.fulfillment === 'delivery' ? 'out_for_delivery' : 'ready') && order.deliveryCode && ` Código: ${order.deliveryCode}.`}
        </a>
      ))}
    </div>
  );
};
