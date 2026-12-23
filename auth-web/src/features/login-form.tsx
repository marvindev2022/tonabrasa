import { AuthForm } from '../components/auth-form';
import { Field } from '../components/field';
import { Authorization, screenHref } from './authorization';
import { useAuthorize } from './use-authorize';

export const LoginForm = ({ authorization }: { authorization: Authorization }) => {
  const { submit, error, pending } = useAuthorize('/login', authorization);
  return (
    <AuthForm
      title="Entrar"
      subtitle="Entre para finalizar o seu pedido."
      action="Entrar"
      error={error}
      pending={pending}
      onSubmit={submit}
      footer={
        <>
          Ainda não tem conta? <a href={screenHref(window.location.search, 'signup')}>Cadastre-se</a>
        </>
      }
    >
      <Field label="E-mail" name="email" type="email" autoComplete="email" placeholder="voce@email.com" />
      <Field label="Senha" name="password" type="password" autoComplete="current-password" placeholder="••••••••" />
      <a href={screenHref(window.location.search, 'forgot')}>Esqueci a senha</a>
    </AuthForm>
  );
};
