import { formatMoney } from '../../../store-web/src/features/money';
import { Stop } from '../features/delivery-api';
import { trip } from '../features/format';

export const CookingList = ({ stops }: { stops: Stop[] }) => (
  <section className="panel" aria-label="Na cozinha">
    <h2>Na cozinha</h2>
    {stops.length === 0 && <p className="muted">Nada em preparo.</p>}
    {stops.map(({ id, number, distanceMeters, durationSeconds, earningCents, fuelCents }) => (
      <p className="line-row" key={id}>
        <span>
          #{number} · <span className="muted">{trip(distanceMeters, durationSeconds)}</span>
        </span>
        <strong>{formatMoney(earningCents + fuelCents)}</strong>
      </p>
    ))}
  </section>
);
