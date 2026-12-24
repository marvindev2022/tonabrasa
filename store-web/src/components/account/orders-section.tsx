import { canAskForPush, enablePush } from '../../features/push';
import { openCart } from '../../features/account-modal';
import { Skeleton } from '../skeleton';
import { useEffect, useState } from 'react';
import { LoyaltyCard } from '../loyalty-card';
import { OrderCard } from '../order-card';
import { cancelOrder, fetchLoyalty, fetchOrders, Loyalty, Order, orderAgain, rateOrder } from '../../features/orders-api';
import { useAction } from '../../features/use-action';
import { confirmDialog } from '../../features/dialogs';

const REFRESH_MS = 5000;

export const OrdersSection = () => {
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [loyalty, setLoyalty] = useState<Loyalty | null>(null);
  const { pending, run } = useAction();
  const [askPush, setAskPush] = useState(canAskForPush);

  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState !== 'visible') return;
      fetchOrders().then(setOrders, () => undefined);
      fetchLoyalty().then(setLoyalty, () => undefined);
    };
    refresh();
    const timer = setInterval(refresh, REFRESH_MS);
    return () => clearInterval(timer);
  }, []);

  const activatePush = () =>
    void run(async () => {
      await enablePush().finally(() => setAskPush(canAskForPush()));
    }, 'Notificações ativadas.');

  const cancel = async (order: Order) => {
    if (!(await confirmDialog(`Cancelar o pedido ${order.number}?`, 'Sim, cancelar o pedido'))) return;
    void run(async () => setOrders(await cancelOrder(order.id)), 'Pedido cancelado.');
  };

  const rate = (order: Order, stars: number) =>
    void run(async () => setOrders(await rateOrder(order.id, stars)), 'Obrigado pela avaliação.');

  const repeat = (order: Order) =>
    void run(async () => {
      if ((await orderAgain(order)) === 0) throw new Error('Nenhum item desse pedido está disponível.');
      openCart();
    });

  return (
    <>
      <section className="panel">
        <h2>Pedidos</h2>
        {askPush && (
          <button type="button" className="button secondary" disabled={pending} onClick={activatePush}>
            Avisar quando meu pedido mudar
          </button>
        )}
        {loyalty && <LoyaltyCard loyalty={loyalty} />}
        {!orders && <Skeleton />}
        {orders?.length === 0 && <p className="muted">Você ainda não fez pedidos.</p>}
        {orders?.map((order) => (
          <OrderCard
            key={order.id}
            order={order}
            pending={pending}
            onCancel={() => cancel(order)}
            onOrderAgain={() => repeat(order)}
            onRate={(stars) => rate(order, stars)}
          />
        ))}
      </section>
    </>
  );
};
