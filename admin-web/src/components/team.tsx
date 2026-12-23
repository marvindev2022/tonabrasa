import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Field } from '../../../store-web/src/components/field';
import { useAction } from '../../../store-web/src/features/use-action';
import { createStaff, fetchStaff, removeStaff, Staff } from '../features/staff-api';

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
    const data = Object.fromEntries(new FormData(form)) as { name: string; email: string; password: string };
    void run(async () => {
      await createStaff(data);
      form.reset();
      await refresh();
    }, 'Funcionário criado.');
  };

  const remove = ({ id, name }: Staff) => {
    if (!window.confirm(`Remover o acesso de ${name}?`)) return;
    void run(async () => {
      await removeStaff(id);
      await refresh();
    }, 'Acesso removido.');
  };

  return (
    <section className="panel" aria-label="Equipe">
      <h2>Equipe</h2>
      <p className="muted">Funcionário vende, toca pedidos e opera o caixa. Não vê custo, lucro nem cardápio.</p>
      {staff.map((person) => (
        <p className="line-row" key={person.id}>
          <span>
            {person.name} · {person.email}
          </span>
          <button type="button" className="link" disabled={pending} onClick={() => remove(person)}>
            Remover
          </button>
        </p>
      ))}
      <form className="item-form" onSubmit={add}>
        <Field label="Nome" name="name" required minLength={2} maxLength={80} />
        <Field label="E-mail" name="email" type="email" required autoComplete="off" />
        <Field label="Senha inicial" name="password" type="password" required minLength={8} maxLength={128} autoComplete="new-password" />
        <button type="submit" className="button secondary" disabled={pending}>
          Criar funcionário
        </button>
      </form>
    </section>
  );
};
