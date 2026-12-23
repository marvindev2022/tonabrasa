import { RunView } from '../components/run-view';
import { WaitingList } from '../components/waiting-list';
import { useDeliveries } from '../features/use-deliveries';

export const DeliveriesPage = () => {
  const { data, refresh } = useDeliveries();

  if (!data) return <p className="muted">Carregando…</p>;
  return data.deliveryRun ? (
    <RunView run={data.deliveryRun} onChange={refresh} />
  ) : (
    <WaitingList stops={data.waitingDeliveries} onStart={refresh} />
  );
};
