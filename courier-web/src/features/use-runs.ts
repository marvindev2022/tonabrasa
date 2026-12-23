import { useEffect, useState } from 'react';
import { fetchRuns, FinishedRun } from './delivery-api';
import { splitPeriods } from './earnings';

export const useRuns = (initialDays = 7) => {
  const [days, setDays] = useState(initialDays);
  const [loaded, setLoaded] = useState<{ days: number; runs: FinishedRun[] } | null>(null);

  useEffect(() => {
    fetchRuns(days * 2).then(
      (runs) => setLoaded({ days, runs }),
      () => setLoaded({ days, runs: [] }),
    );
  }, [days]);

  const periods = loaded && splitPeriods(loaded.runs, loaded.days);
  return { days, setDays, runs: periods?.current ?? null, previous: periods?.previous ?? [] };
};
