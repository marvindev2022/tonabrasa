import { AuthForm } from '../components/auth-form';
import { Field } from '../components/field';
import { Authorization, screenHref } from './authorization';
import { usePassword } from './use-password';

export const ForgotForm = ({ authorization }: { authorization: Authorization }) => {
  const { submit, error, pending, done } = usePassword('/password/forgot', { storeId: authorization.storeId });
  return (
    <AuthForm
      title="Esqueci a senha"
      subtitle={done ? 'Se o e-mail tiver conta, enviamos um link. Confira a caixa de entrada.' : 'Enviamos um link para criar outra.'}
      action="Enviar link"
      error={error}
      pending={pending || done}
      onSubmit={submit}
      footer={<a href={screenHref(window.location.search, 'login')}>Voltar para entrar</a>}
    >
      <Field label="E-mail" name="email" type="email" autoComplete="email" placeholder="voce@email.com" />
    </AuthForm>
  );
};
