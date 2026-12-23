import { FormEvent } from 'react';
import { Field } from '../../../store-web/src/components/field';
import { formatMoney } from '../../../store-web/src/features/money';
import { DeliveryZone } from '../../../store-web/src/features/orders-api';
import { toCents } from '../features/price';

interface ZonesProps {
  zones: DeliveryZone[];
  pending: boolean;
  onSave: (neighborhood: string, feeCents: number) => void;
  onRemove: (neighborhood: string) => void;
}

export const Zones = ({ zones, pending, onSave, onRemove }: ZonesProps) => {
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    onSave(String(data.get('neighborhood')), toCents(String(data.get('fee'))));
    form.reset();
  };

  return (
    <section className="panel" aria-label="Bairros de entrega">
      <h2>Bairros de entrega</h2>
      {zones.map(({ neighborhood, feeCents }) => (
        <p className="line-row" key={neighborhood}>
          <span>{neighborhood}</span>
          <span>
            {formatMoney(feeCents)}{' '}
            <button type="button" className="link" disabled={pending} onClick={() => onRemove(neighborhood)}>
              Remover
            </button>
          </span>
        </p>
      ))}
      <form className="item-form" onSubmit={submit}>
        <Field label="Bairro (repetir o nome altera a taxa)" name="neighborhood" required minLength={2} maxLength={60} />
        <Field label="Taxa (R$)" name="fee" inputMode="decimal" pattern="\d{1,4}([.,]\d{1,2})?" required />
        <button type="submit" className="button secondary" disabled={pending}>
          Salvar bairro
        </button>
      </form>
    </section>
  );
};
