import { FormEvent } from 'react';
import { Field } from '../../../store-web/src/components/field';
import { isExpired, toData } from '../features/coupon';
import { useCoupons } from '../features/use-coupons';

export const Coupons = ({ coupons, pending, save }: ReturnType<typeof useCoupons>) => {
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const saved = await save({
      code: String(data.get('code')),
      title: String(data.get('title')),
      percent: Number(data.get('percent')),
      validUntil: String(data.get('validUntil')),
      featured: data.has('featured'),
      active: true,
    });
    if (saved) form.reset();
  };

  return (
    <section aria-label="Cupons">
      <h2>Cupons</h2>
      <form className="coupon-form" onSubmit={submit}>
        <Field label="Código" name="code" required minLength={3} maxLength={20} />
        <Field label="Nome da promoção" name="title" required minLength={2} maxLength={60} />
        <Field label="Desconto (%)" name="percent" type="number" min={1} max={90} required />
        <Field label="Vale até" name="validUntil" type="date" required />
        <label className="check">
          <input type="checkbox" name="featured" defaultChecked />
          Destacar na loja
        </label>
        <button type="submit" className="button" disabled={pending}>
          Salvar cupom
        </button>
      </form>
      <ul className="customers">
        {coupons.map((coupon) => (
          <li key={coupon.code} className="row">
            <div className="row-info">
              <strong>
                {coupon.code} · {coupon.percent}%
              </strong>
              <span>{coupon.title}</span>
              <span className="muted">
                {isExpired(coupon) ? 'Vencido' : coupon.active ? 'Ativo' : 'Pausado'} · até{' '}
                {new Date(coupon.expiresAt).toLocaleDateString('pt-BR')} · usado {coupon.uses}×
              </span>
            </div>
            <button
              type="button"
              className="link"
              disabled={pending}
              onClick={() => void save({ ...toData(coupon), active: !coupon.active })}
            >
              {coupon.active ? 'Pausar' : 'Reativar'}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
};
