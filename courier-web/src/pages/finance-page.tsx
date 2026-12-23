import { useEffect, useState } from 'react';
import { formatMoney } from '../../../store-web/src/features/money';
import { Metric } from '../components/metric';
import { PeriodSwitch } from '../components/period-switch';
import { Referrals } from '../components/referrals';
import { fetchRates, Rates } from '../features/delivery-api';
import { ratio, totalsOf } from '../features/earnings';
import { useRuns } from '../features/use-runs';

export const FinancePage = () => {
  const { days, setDays, runs } = useRuns();
  const [rates, setRates] = useState<Rates | null>(null);
  const total = totalsOf(runs ?? []);

  useEffect(() => {
    fetchRates().then(setRates, () => undefined);
  }, []);

  return (
    <>
      <PeriodSwitch days={days} onChange={setDays} />
      <div className="panel">
        <p className="line-row">
          <span>Sua parte das taxas</span>
          <strong>{formatMoney(total.feeShareCents)}</strong>
        </p>
        <p className="line-row">
          <span>Ajuda de combustível</span>
          <strong>{formatMoney(total.fuelCents)}</strong>
        </p>
        <p className="line-row">
          <span>Total a receber no período</span>
          <strong className="amount">{formatMoney(total.earnedCents)}</strong>
        </p>
      </div>
      <div className="metrics">
        <Metric label="Por entrega" value={formatMoney(ratio(total.earnedCents, total.deliveries))} />
        <Metric label="Por km" value={formatMoney(ratio(total.earnedCents * 1000, total.meters))} />
        <Metric value={`${((rates ? total.meters / 1000 / rates.kmPerLiter : 0)).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} L`} label="Combustível estimado" />
      </div>
      {rates && (
        <p className="muted">
          Você recebe {rates.courierPercent}% da taxa de cada entrega, mais o combustível da rota: litro a{' '}
          {formatMoney(rates.fuelPriceCents)} e {rates.kmPerLiter} km por litro.
        </p>
      )}
      <Referrals />
    </>
  );
};
