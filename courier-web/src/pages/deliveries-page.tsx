import { RunView } from '../components/run-view';
import { TodaySummary } from '../components/today-summary';
import { WaitingList } from '../components/waiting-list';
import { useDeliveries } from '../features/use-deliveries';

export const DeliveriesPage = () => {
  const { data, refresh } = useDeliveries();

  if (!data) return <p className="muted">Carregando…</p>;
  return (
    <>
      <TodaySummary key={data.deliveryRun?.id} />
      {data.deliveryRun ? (
        <RunView run={data.deliveryRun} onChange={refresh} />
      ) : (
        <WaitingList stops={data.waitingDeliveries} onStart={refresh} />
      )}
    </>
  );
};
