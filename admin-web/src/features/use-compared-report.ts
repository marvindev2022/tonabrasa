import { change, comparison } from './report-series';
import { useReport } from './use-report';

export const useComparedReport = (days: number) => {
  const report = useReport(days);
  const doubled = useReport(days * 2);
  if (!report || !doubled) return null;

  const previous = doubled.byDay.slice(0, days);
  const revenueCents = previous.reduce((sum, day) => sum + day.revenueCents, 0);
  const orders = previous.reduce((sum, day) => sum + day.quantity, 0);

  return {
    report,
    series: comparison(report.byDay, doubled.byDay),
    delta: {
      revenue: change(report.revenueCents, revenueCents),
      orders: change(report.orders, orders),
      average: change(report.averageCents, orders ? revenueCents / orders : 0),
    },
  };
};
