import { signOut } from '../../../store-web/src/features/session';
import { useDeliveries } from '../features/use-deliveries';
import { RunView } from './run-view';
import { WaitingList } from './waiting-list';

export const Deliveries = () => {
  const { data, refresh } = useDeliveries();

  return (
    <>
      <header className="courier-header">
        <img src="/art/motoboy.webp" alt="" />
        <h1>{data?.deliveryRun ? 'Rota em andamento' : 'Entregas'}</h1>
        <button type="button" className="link" onClick={signOut}>
          Sair
        </button>
      </header>
      <main className="courier-page">
        {!data && <p className="muted">Carregando…</p>}
        {data?.deliveryRun && <RunView run={data.deliveryRun} onChange={refresh} />}
        {data && !data.deliveryRun && <WaitingList stops={data.waitingDeliveries} onStart={refresh} />}
      </main>
    </>
  );
};
