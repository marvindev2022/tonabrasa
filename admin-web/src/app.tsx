import { useEffect, useState } from 'react';
import { brand } from '../../store-web/src/brand';
import { accessToken, isSignedIn, signIn, signOut } from '../../store-web/src/features/session';
import { Role, roleOf } from './features/role';
import { LoadingScreen } from '../../store-web/src/components/loading-screen';
import { AdminLayout } from './components/admin-layout';

type Access = 'checking' | 'visitor' | 'denied' | Role;

const messages = {
  visitor: 'Entre com a sua conta da loja.',
  denied: 'Essa conta não faz parte da equipe da loja.',
};

export const App = () => {
  const [access, setAccess] = useState<Access>(isSignedIn() ? 'checking' : 'visitor');

  useEffect(() => {
    void accessToken().then((token) => {
      setAccess(token ? (roleOf(token) ?? 'denied') : 'visitor');
    });
  }, []);

  if (access === 'checking') return <LoadingScreen />;
  if (access === 'store_admin' || access === 'store_staff') return <AdminLayout role={access} />;
  return (
    <main className="gate">
      <img src="/art/mascote.webp" alt="Brasinha" />
      <h1>
        {brand.firstName} {brand.lastName} · Admin
      </h1>
      <p className="muted">{messages[access]}</p>
      {access === 'visitor' && (
        <button type="button" className="button" onClick={signIn}>
          Entrar
        </button>
      )}
      {access === 'denied' && (
        <button type="button" className="button" onClick={signOut}>
          Sair
        </button>
      )}
    </main>
  );
};
