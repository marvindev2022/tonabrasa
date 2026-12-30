import { useState } from 'react';
import { Modal } from '../../../store-web/src/components/modal';
import { Skeleton } from '../../../store-web/src/components/skeleton';
import { showToast } from '../../../store-web/src/features/toast';
import { useAction } from '../../../store-web/src/features/use-action';
import { OrderTile } from '../components/order-tile';
import { StoreOrderCard } from '../components/store-order';
import { Column, columns, needsDetails, ordersIn, statusFor } from '../features/order-board';
import { advanceOrder, Completion, StoreOrder } from '../features/orders-api';
import { confirmDialog, promptDialog } from '../../../store-web/src/features/dialogs';

interface OrdersPageProps {
  orders: StoreOrder[] | null;
  onChange: (orders: StoreOrder[]) => void;
  canSkipCode: boolean;
}

export const OrdersPage = ({ orders, onChange, canSkipCode }: OrdersPageProps) => {
  const [openId, setOpenId] = useState<string | null>(null);
  const [jumped, setJumped] = useState<string | null>(null);
  const { pending, run } = useAction();
  const open = orders?.find((order) => order.id === openId);

  const advance = async (order: StoreOrder, status: string, completion: Completion) => {
    const reason =
      status === 'cancelled'
        ? await promptDialog(`Por que recusar o pedido ${order.number}? O cliente vai ver o motivo.`, '', 'Recusar pedido', 140)
        : undefined;
    if (status === 'cancelled' && !reason) return;
    if (completion.withoutCode && !(await confirmDialog(`Concluir o pedido ${order.number} sem o código do cliente?`, 'Concluir'))) return;
    void run(async () => {
      try {
        onChange(await advanceOrder(order.id, status, { ...completion, reason }));
        setOpenId(null);
      } catch (error) {
        const [kind, number, productName] = (error as Error).message.split('|');
        if (kind === 'Queue violation') {
          setOpenId(null);
          setJumped(`O pedido ${order.number} não pode sair antes do ${number}, que chegou primeiro e também tem ${productName}. Libere o ${number} antes.`);
          return;
        }
        if (kind === 'Wrong code') {
          throw new Error(`Código errado. Tentativas restantes: ${number}.`, { cause: error });
        }
        if (kind === 'Wrong pickup code') {
          throw new Error('Código de retirada errado. Confira no app do motoboy.', { cause: error });
        }
        if (kind === 'No courier') {
          throw new Error('Nenhum motoboy aceitou esta entrega ainda.', { cause: error });
        }
        if (kind === 'Code locked') {
          throw new Error('Muitas tentativas erradas. Só o administrador pode concluir.', { cause: error });
        }
        throw new Error('O pedido mudou. Confira o status e tente de novo.', { cause: error });
      }
    });
  };

  const move = (order: StoreOrder, status: string) => {
    if (needsDetails(order, status)) setOpenId(order.id);
    else advance(order, status, { paymentMethod: null });
  };

  const drop = (orderId: string, column: Column) => {
    const order = orders?.find(({ id }) => id === orderId);
    if (!order || column.statuses.includes(order.status)) return;
    const status = statusFor(order, column);
    if (status) move(order, status);
    else showToast('error', `O pedido ${order.number} não pode ir direto para ${column.title}.`);
  };

  if (!orders) return <Skeleton />;

  return (
    <>
      <div className="board">
        {columns.map((column) => {
          const tiles = ordersIn(orders, column);
          return (
            <section
              key={column.key}
              className="board-column"
              aria-label={column.title}
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.preventDefault();
                drop(event.dataTransfer.getData('text/plain'), column);
              }}
            >
              <h2>
                {column.title} <span className="muted">{tiles.length}</span>
              </h2>
              {tiles.map((order) => (
                <OrderTile
                  key={order.id}
                  order={order}
                  pending={pending}
                  onOpen={() => setOpenId(order.id)}
                  onAdvance={(status) => move(order, status)}
                />
              ))}
            </section>
          );
        })}
      </div>
      {jumped && (
        <Modal title="Violação de fila" onClose={() => setJumped(null)}>
          <p className="error" role="alert">
            {jumped}
          </p>
          <button type="button" className="button" onClick={() => setJumped(null)}>
            Entendi
          </button>
        </Modal>
      )}
      {open && (
        <Modal title="Pedido" onClose={() => setOpenId(null)}>
          <StoreOrderCard
            order={open}
            pending={pending}
            canSkipCode={canSkipCode}
            onAdvance={(status, completion) => advance(open, status, completion)}
          />
        </Modal>
      )}
    </>
  );
};
