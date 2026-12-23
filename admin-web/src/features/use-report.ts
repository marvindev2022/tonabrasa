import { useEffect, useState } from 'react';
import { fetchReport, Report } from './management-api';

const REFRESH_MS = 15_000;

export const useReport = (days: number) => {
  const [report, setReport] = useState<Report | null>(null);

  useEffect(() => {
    const load = () => fetchReport(days).then(setReport, () => undefined);
    void load();
    const timer = setInterval(load, REFRESH_MS);
    return () => clearInterval(timer);
  }, [days]);

  return report;
};
