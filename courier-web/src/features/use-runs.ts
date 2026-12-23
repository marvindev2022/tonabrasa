import { useEffect, useState } from 'react';
import { fetchRuns, FinishedRun } from './delivery-api';

export const useRuns = () => {
  const [days, setDays] = useState(7);
  const [runs, setRuns] = useState<FinishedRun[] | null>(null);

  useEffect(() => {
    fetchRuns(days).then(setRuns, () => setRuns([]));
  }, [days]);

  return { days, setDays, runs };
};
