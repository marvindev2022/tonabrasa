import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Field } from '../../../store-web/src/components/field';
import { useAction } from '../../../store-web/src/features/use-action';
import { createStaff, fetchStaff, referCourier, removeStaff, Staff } from '../features/staff-api';
import { confirmDialog } from '../../../store-web/src/features/dialogs';

export const Team = () => {
  const [staff, setStaff] = useState<Staff[]>([]);
  const { pending, run } = useAction();
  const refresh = useCallback(async () => setStaff(await fetchStaff()), []);

  useEffect(() => {
    refresh().catch(() => undefined);
  }, [refresh]);

  const add = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const { referrerId, ...data } = Object.fromEntries(new FormData(form)) as unknown as Parameters<typeof createStaff>[0] & {
      referrerId: string;
    };
    void run(async () => {
      await createStaff(data);
      if (data.role === 'courier' && referrerId) await referCourier(data.email, referrerId);
      form.reset();
      await refresh();
    }, 'Acesso criado.');
  };

  const remove = async ({ id, name }: Staff) => {
    if (!(await confirmDialog(`Remover o acesso de ${name}?`, 'Remover'))) return;
    void run(async () => {
      await removeStaff(id);
      await refresh();
    }, 'Acesso removido.');
  };

  return (
    <section className="panel" aria-label="Equipe">
      <h2>Equipe</h2>
      <p className="muted">
        Funcionário vende, toca pedidos e opera o caixa. Não vê custo, lucro nem cardápio. Entregador usa o app de
        entregas e também pode comprar no site. Se o e-mail já é de um cliente, a senha dele continua a mesma.
      </p>
      {staff.map((person) => (
        <p className="line-row" key={person.id}>
          <span>
            {person.name} · {person.email}
            {person.role === 'courier' && ' · entregador'}
          </span>
          <button type="button" className="link" disabled={pending} onClick={() => void remove(person)}>
            Remover
          </button>
        </p>
      ))}
      <form className="item-form" onSubmit={add}>
        <Field label="Nome" name="name" required minLength={2} maxLength={80} />
        <Field label="E-mail" name="email" type="email" required autoComplete="off" />
        <Field label="Senha inicial" name="password" type="password" required minLength={8} maxLength={128} autoComplete="new-password" />
        <label className="field">
          Função
          <select name="role">
            <option value="store_staff">Funcionário</option>
            <option value="courier">Entregador</option>
          </select>
        </label>
        <label className="field">
          Entregador indicado por
          <select name="referrerId">
            <option value="">Ninguém</option>
            {staff
              .filter(({ role }) => role === 'courier')
              .map(({ id, name }) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
          </select>
        </label>
        <button type="submit" className="button secondary" disabled={pending}>
          Criar acesso
        </button>
      </form>
    </section>
  );
};
