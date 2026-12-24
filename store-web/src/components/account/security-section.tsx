import { FormEvent } from 'react';
import { Field } from '../field';
import { changePassword, deleteAccount, signOutEverywhere } from '../../features/account-api';
import { forgetSession } from '../../features/session';
import { useAction } from '../../features/use-action';
import { confirmDialog } from '../../features/dialogs';

export const SecuritySection = () => {
  const password = useAction();
  const devices = useAction();
  const removal = useAction();

  const change = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const changed = await password.run(
      () =>
        changePassword({
          currentPassword: String(data.get('currentPassword')),
          newPassword: String(data.get('newPassword')),
        }),
      'Senha alterada. Os outros aparelhos precisam entrar de novo.',
    );
    if (changed) form.reset();
  };

  const leaveEverywhere = () =>
    devices.run(async () => {
      await signOutEverywhere();
      forgetSession();
    });

  const remove = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const typed = String(new FormData(event.currentTarget).get('password'));
    if (!(await confirmDialog('Excluir a conta apaga seus dados, endereços e carrinho. Não dá para desfazer.', 'Excluir conta'))) return;
    void removal.run(async () => {
      await deleteAccount(typed);
      forgetSession();
    });
  };

  return (
    <>
      <form className="panel" onSubmit={change}>
        <h2>Trocar senha</h2>
        <Field label="Senha atual" name="currentPassword" type="password" autoComplete="current-password" required />
        <Field label="Nova senha (mínimo 8 caracteres)" name="newPassword" type="password" autoComplete="new-password" required minLength={8} />
        <button type="submit" className="button" disabled={password.pending}>
          Alterar senha
        </button>
      </form>
      <section className="panel">
        <h2>Aparelhos</h2>
        <p className="muted">Encerra o acesso em todos os aparelhos, inclusive neste.</p>
        <button type="button" className="button secondary" disabled={devices.pending} onClick={leaveEverywhere}>
          Sair de todos os aparelhos
        </button>
      </section>
      <form className="panel" onSubmit={remove}>
        <h2>Excluir conta</h2>
        <p className="muted">Apaga seus dados, endereços e carrinho, e tira seus dados dos pedidos. Não dá para desfazer.</p>
        <Field label="Sua senha" name="password" type="password" autoComplete="current-password" required />
        <button type="submit" className="button danger" disabled={removal.pending}>
          Excluir minha conta
        </button>
      </form>
    </>
  );
};
