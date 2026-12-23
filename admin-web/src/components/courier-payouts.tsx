import { useEffect, useState } from 'react';
import { request } from '../../../store-web/src/features/api';
import { formatMoney } from '../../../store-web/src/features/money';
import { fetchStaff } from '../features/staff-api';

interface Payout {
  courierId: string;
  name: string;
  deliveries: number;
  meters: number;
  cents: number;
}

const fetchPayouts = async (days: number): Promise<Payout[]> => {
  const [{ courierRuns }, staff, { courierReferrals }] = await Promise.all([
    request<{
      courierRuns: { courierId: string; distanceMeters: number | null; feeShareCents: number; fuelCents: number; orderNumbers: number[] }[];
    }>('query ($days: Int!) { courierRuns(days: $days) { courierId distanceMeters feeShareCents fuelCents orderNumbers } }', { days }),
    fetchStaff(),
    request<{ courierReferrals: { referrerId: string; bonusCents: number; earnedAt: string | null }[] }>(
      '{ courierReferrals { referrerId bonusCents earnedAt } }',
    ),
  ]);
  const payouts = new Map<string, Payout>();
  for (const run of courierRuns) {
    const payout = payouts.get(run.courierId) ?? {
      courierId: run.courierId,
      name: staff.find(({ id }) => id === run.courierId)?.name ?? 'Administrador',
      deliveries: 0,
      meters: 0,
      cents: 0,
    };
    payout.deliveries += run.orderNumbers.length;
    payout.meters += run.distanceMeters ?? 0;
    payout.cents += run.feeShareCents + run.fuelCents;
    payouts.set(run.courierId, payout);
  }
  const since = Date.now() - days * 24 * 60 * 60 * 1000;
  for (const { referrerId, bonusCents, earnedAt } of courierReferrals) {
    const payout = payouts.get(referrerId);
    if (payout && earnedAt && new Date(earnedAt).getTime() >= since) payout.cents += bonusCents;
  }
  return [...payouts.values()];
};

export const CourierPayouts = () => {
  const [days, setDays] = useState(1);
  const [payouts, setPayouts] = useState<Payout[]>([]);

  useEffect(() => {
    fetchPayouts(days).then(setPayouts, () => setPayouts([]));
  }, [days]);

  return (
    <section className="panel" aria-label="Acerto dos entregadores">
      <h2>Acerto dos entregadores</h2>
      <label className="field">
        Período
        <select value={days} onChange={(event) => setDays(Number(event.target.value))}>
          <option value={1}>Últimas 24 horas</option>
          <option value={7}>7 dias</option>
          <option value={30}>30 dias</option>
        </select>
      </label>
      {payouts.length === 0 && <p className="muted">Nenhuma rota concluída no período.</p>}
      {payouts.map(({ courierId, name, deliveries, meters, cents }) => (
        <p className="line-row" key={courierId}>
          <span>
            {name} · {deliveries} entregas · {(meters / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} km
          </span>
          <strong>{formatMoney(cents)}</strong>
        </p>
      ))}
    </section>
  );
};
