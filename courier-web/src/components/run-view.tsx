import { Run } from '../features/delivery-api';
import { RunMap } from './run-map';
import { StopCard } from './stop-card';

export const RunView = ({ run, onChange }: { run: Run; onChange: () => Promise<void> }) => (
  <>
    <RunMap run={run} />
    <p className="line-row">
      <span>
        {run.orders.filter(({ status }) => status === 'completed').length} de {run.orders.length} entregues
      </span>
      {run.distanceMeters !== null && (
        <strong>{(run.distanceMeters / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} km ida e volta</strong>
      )}
    </p>
    {run.orders.map((stop, index) => (
      <StopCard key={stop.id} stop={stop} position={index + 1} onDelivered={onChange} />
    ))}
  </>
);
