import { useEffect, useState } from 'react';
import { CookingList } from '../components/cooking-list';
import { DeliveryMap } from '../components/delivery-map';
import { LastRoutes } from '../components/last-routes';
import { RunView } from '../components/run-view';
import { StatusCard } from '../components/status-card';
import { WaitingList } from '../components/waiting-list';
import { Deliveries, fetchRates } from '../features/delivery-api';
import { totalsOf } from '../features/earnings';
import { useDeliveries } from '../features/use-deliveries';
import { useOfferAlert } from '../features/use-offer-alert';
import { useRuns } from '../features/use-runs';
import { useStored } from '../features/use-stored';

interface HomeProps {
  data: Deliveries;
  refresh: () => Promise<void>;
}

const Home = ({ data, refresh }: HomeProps) => {
  const [online, setOnline] = useStored('courier-online', true);
  const [store, setStore] = useState('');
  const { runs } = useRuns(1);
  const total = totalsOf(runs ?? []);
  const { deliveryRun: run, waitingDeliveries: waiting, cookingDeliveries: cooking } = data;
  useOfferAlert(
    waiting.map(({ id }) => id),
    online && !run,
  );

  useEffect(() => {
    fetchRates().then(({ location }) => setStore(location), () => undefined);
  }, []);

  return (
    <div className="home">
      <DeliveryMap origin={run?.origin ?? store} stops={run?.orders ?? (online ? waiting : [])} path={run?.path} />
      <div className="home-side">
        <StatusCard online={online} onToggle={() => setOnline(!online)} earnedCents={total.earnedCents} deliveries={total.deliveries} />
        {run && <RunView run={run} onChange={refresh} />}
        {!run && online && <WaitingList stops={waiting} onStart={refresh} />}
        {!run && !online && <p className="panel muted">Você está pausado e não recebe ofertas.</p>}
        <CookingList stops={cooking} />
        <LastRoutes runs={runs ?? []} />
      </div>
    </div>
  );
};

export const DeliveriesPage = () => {
  const { data, refresh } = useDeliveries();

  if (!data) return <p className="muted">Carregando…</p>;
  return <Home key={data.deliveryRun?.id} data={data} refresh={refresh} />;
};
