import { useCallback, useEffect, useState } from 'react';
import { fetchDeliveries, Run, Stop } from './delivery-api';

const REFRESH_MS = 15_000;

export const useDeliveries = () => {
  const [data, setData] = useState<{ waitingDeliveries: Stop[]; deliveryRun: Run | null } | null>(null);
  const refresh = useCallback(async () => setData(await fetchDeliveries()), []);

  useEffect(() => {
    const load = () => refresh().catch(() => undefined);
    void load();
    const timer = window.setInterval(load, REFRESH_MS);
    return () => window.clearInterval(timer);
  }, [refresh]);

  return { data, refresh };
};
