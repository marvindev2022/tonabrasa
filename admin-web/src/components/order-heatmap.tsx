import { OrderSlot } from '../features/customer-api';
import { WEEKDAYS } from '../features/report-series';

const STRONG = 0.55;

export const OrderHeatmap = ({ slots }: { slots: OrderSlot[] }) => {
  const busiest = Math.max(...slots.map((slot) => slot.orders));
  const first = Math.min(...slots.map((slot) => slot.hour));
  const last = Math.max(...slots.map((slot) => slot.hour));
  const hours = Array.from({ length: last - first + 1 }, (_, index) => first + index);

  return (
    <div className="heatmap">
      <table>
        <caption className="muted">Pedidos por dia da semana e horário</caption>
        <thead>
          <tr>
            <td />
            {hours.map((hour) => (
              <th key={hour} scope="col">
                {hour}h
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {WEEKDAYS.map((label, weekday) => (
            <tr key={label}>
              <th scope="row">{label}</th>
              {hours.map((hour) => {
                const orders = slots.find((slot) => slot.weekday === weekday && slot.hour === hour)?.orders ?? 0;
                const share = orders / busiest;
                return (
                  <td
                    key={hour}
                    className={share > STRONG ? 'strong' : undefined}
                    style={{ background: orders ? `color-mix(in srgb, var(--brand) ${15 + share * 85}%, transparent)` : undefined }}
                  >
                    {orders || ''}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
