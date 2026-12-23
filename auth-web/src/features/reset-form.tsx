import { AuthForm } from '../components/auth-form';
import { Field } from '../components/field';
import { usePassword } from './use-password';

export const ResetForm = ({ token }: { token: string }) => {
  const { submit, error, pending, done } = usePassword('/password/reset', { token });
  return (
    <AuthForm
      title="Nova senha"
      subtitle={done ? 'Senha alterada. Volte à loja e entre com ela.' : 'Escolha uma senha nova.'}
      action="Salvar senha"
      error={error}
      pending={pending || done}
      onSubmit={submit}
      footer={null}
    >
      <Field label="Senha" name="password" type="password" autoComplete="new-password" minLength={8} maxLength={128} placeholder="Mínimo de 8 caracteres" />
    </AuthForm>
  );
};
