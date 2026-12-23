import { useEffect, useState } from 'react';
import { formatMoney } from '../../../store-web/src/features/money';
import { Metric } from '../components/metric';
import { PeriodSwitch } from '../components/period-switch';
import { fetchRates, Rates } from '../features/delivery-api';
import { totalsOf } from '../features/earnings';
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
        <Metric value={formatMoney(total.deliveries ? Math.round(total.earnedCents / total.deliveries) : 0)} label="por entrega" />
        <Metric value={formatMoney(total.meters ? Math.round((total.earnedCents * 1000) / total.meters) : 0)} label="por km" />
        <Metric value={`${((rates ? total.meters / 1000 / rates.kmPerLiter : 0)).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} L`} label="combustível estimado" />
      </div>
      {rates && (
        <p className="muted">
          Você recebe {rates.courierPercent}% da taxa de cada entrega, mais o combustível da rota: litro a{' '}
          {formatMoney(rates.fuelPriceCents)} e {rates.kmPerLiter} km por litro.
        </p>
      )}
    </>
  );
};
