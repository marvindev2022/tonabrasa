import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { AuthLayout } from './components/auth-layout';
import { readAuthorization } from './features/authorization';
import { ForgotForm } from './features/forgot-form';
import { LoginForm } from './features/login-form';
import { ResetForm } from './features/reset-form';
import { SignupForm } from './features/signup-form';
import './styles.css';

const { search, hash } = window.location;
const authorization = readAuthorization(search);
const screen = new URLSearchParams(search).get('screen');
const forms = { signup: SignupForm, forgot: ForgotForm };
const Form = forms[screen as keyof typeof forms] ?? LoginForm;

const content = () => {
  if (screen === 'reset') return <ResetForm token={hash.slice(1)} />;
  if (authorization) return <Form authorization={authorization} />;
  return (
    <p className="error form" role="alert">
      Link de acesso inválido. Volte à loja e tente entrar novamente.
    </p>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AuthLayout>
      {content()}
    </AuthLayout>
  </StrictMode>,
);
