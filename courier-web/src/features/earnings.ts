import { FinishedRun } from './delivery-api';

const WEEKDAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const DAY_MS = 24 * 60 * 60 * 1000;

export const earnedBy = (run: FinishedRun) => run.feeShareCents + run.fuelCents;

export const dayOf = (run: FinishedRun) =>
  new Date(run.finishedAt).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });

export const totalsOf = (runs: FinishedRun[]) =>
  runs.reduce(
    (total, run) => ({
      earnedCents: total.earnedCents + earnedBy(run),
      feeShareCents: total.feeShareCents + run.feeShareCents,
      fuelCents: total.fuelCents + run.fuelCents,
      deliveries: total.deliveries + run.orderNumbers.length,
      meters: total.meters + (run.distanceMeters ?? 0),
      minutes: total.minutes + run.minutes,
    }),
    { earnedCents: 0, feeShareCents: 0, fuelCents: 0, deliveries: 0, meters: 0, minutes: 0 },
  );

export const ratio = (part: number, whole: number) => (whole ? Math.round(part / whole) : 0);

export const splitPeriods = (runs: FinishedRun[], days: number, now = Date.now()) => {
  const start = now - days * DAY_MS;
  return {
    current: runs.filter((run) => new Date(run.finishedAt).getTime() >= start),
    previous: runs.filter((run) => new Date(run.finishedAt).getTime() < start),
  };
};

export const change = (current: number, previous: number) =>
  previous ? Math.round(((current - previous) / previous) * 100) : null;

export const byDay = (runs: FinishedRun[]) => {
  const days = new Map<string, { day: string; fee: number; fuel: number }>();
  for (const run of [...runs].reverse()) {
    const day = dayOf(run);
    const total = days.get(day) ?? { day, fee: 0, fuel: 0 };
    days.set(day, { day, fee: total.fee + run.feeShareCents, fuel: total.fuel + run.fuelCents });
  }
  return [...days.values()];
};

export const byHour = (runs: FinishedRun[]) => {
  const hours = new Map<number, number>();
  for (const run of runs) {
    const hour = new Date(run.finishedAt).getHours();
    hours.set(hour, (hours.get(hour) ?? 0) + run.orderNumbers.length);
  }
  return [...hours].sort(([a], [b]) => a - b).map(([hour, deliveries]) => ({ hour: `${hour}h`, deliveries }));
};

export const byWeekday = (runs: FinishedRun[]) =>
  WEEKDAYS.map((weekday, index) => ({
    weekday,
    cents: totalsOf(runs.filter((run) => new Date(run.finishedAt).getDay() === index)).earnedCents,
  }));
