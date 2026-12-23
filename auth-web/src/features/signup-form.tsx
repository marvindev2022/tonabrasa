import { AuthForm } from '../components/auth-form';
import { Field } from '../components/field';
import { Authorization, screenHref } from './authorization';
import { useAuthorize } from './use-authorize';

const storeUrl = import.meta.env.VITE_STORE_URL || 'http://localhost:5000';

export const SignupForm = ({ authorization }: { authorization: Authorization }) => {
  const { submit, error, pending } = useAuthorize('/register', authorization);
  return (
    <AuthForm
      title="Criar conta"
      subtitle="Leva menos de um minuto."
      action="Criar conta"
      error={error}
      pending={pending}
      onSubmit={submit}
      footer={
        <>
          Já tem conta? <a href={screenHref(window.location.search, 'login')}>Entrar</a>
        </>
      }
    >
      <Field label="Nome" name="name" autoComplete="name" minLength={2} maxLength={80} placeholder="Seu nome completo" />
      <Field label="Celular" name="phone" type="tel" autoComplete="tel-national" placeholder="(00) 00000-0000" />
      <Field label="E-mail" name="email" type="email" autoComplete="email" placeholder="voce@email.com" />
      <Field label="Senha" name="password" type="password" autoComplete="new-password" minLength={8} maxLength={128} placeholder="Mínimo de 8 caracteres" />
      <label className="terms">
        <input type="checkbox" required />
        <span>
          Li e aceito os <a href={new URL('/termos', storeUrl).href} target="_blank" rel="noreferrer">termos de uso</a> e a{' '}
          <a href={new URL('/privacidade', storeUrl).href} target="_blank" rel="noreferrer">política de privacidade</a>.
        </span>
      </label>
    </AuthForm>
  );
};
