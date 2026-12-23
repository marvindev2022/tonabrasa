import { FinishedRun } from './delivery-api';

export const totalsOf = (runs: FinishedRun[]) =>
  runs.reduce(
    (total, run) => ({
      earnedCents: total.earnedCents + run.feeShareCents + run.fuelCents,
      feeShareCents: total.feeShareCents + run.feeShareCents,
      fuelCents: total.fuelCents + run.fuelCents,
      deliveries: total.deliveries + run.orderNumbers.length,
      meters: total.meters + (run.distanceMeters ?? 0),
      minutes: total.minutes + run.minutes,
    }),
    { earnedCents: 0, feeShareCents: 0, fuelCents: 0, deliveries: 0, meters: 0, minutes: 0 },
  );

export const byDay = (runs: FinishedRun[]) => {
  const days = new Map<string, number>();
  for (const run of [...runs].reverse()) {
    const day = new Date(run.finishedAt).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
    days.set(day, (days.get(day) ?? 0) + run.feeShareCents + run.fuelCents);
  }
  return [...days].map(([day, cents]) => ({ day, cents }));
};
