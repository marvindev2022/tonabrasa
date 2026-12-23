import { formatMoney } from '../../../store-web/src/features/money';
import { FinishedRun } from '../features/delivery-api';
import { earnedBy } from '../features/earnings';

const SHOWN = 4;

export const LastRoutes = ({ runs }: { runs: FinishedRun[] }) => (
  <section className="panel" aria-label="Últimas rotas">
    <h2>Últimas rotas</h2>
    {runs.length === 0 && <p className="muted">Nenhuma rota nas últimas 24 h.</p>}
    {runs.slice(0, SHOWN).map((run) => (
      <p className="line-row" key={run.id}>
        <span>
          {new Date(run.finishedAt).toLocaleTimeString('pt-BR', { timeStyle: 'short' })} · {run.orderNumbers.length}{' '}
          {run.orderNumbers.length === 1 ? 'pedido' : 'pedidos'}
        </span>
        <strong>{formatMoney(earnedBy(run))}</strong>
      </p>
    ))}
  </section>
);
