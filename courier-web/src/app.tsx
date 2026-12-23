import { useEffect, useState } from 'react';
import { brand } from '../../store-web/src/brand';
import { accessToken, isSignedIn, signIn, signOut } from '../../store-web/src/features/session';
import { CourierLayout } from './components/courier-layout';
import { canDeliver } from './features/role';

type Access = 'checking' | 'visitor' | 'denied' | 'courier';

const messages = {
  checking: 'Carregando…',
  visitor: 'Entre com a sua conta de entregador.',
  denied: 'Essa conta não é de entregador.',
};

export const App = () => {
  const [access, setAccess] = useState<Access>(isSignedIn() ? 'checking' : 'visitor');

  useEffect(() => {
    void accessToken().then((token) => {
      setAccess(token ? (canDeliver(token) ? 'courier' : 'denied') : 'visitor');
    });
  }, []);

  if (access === 'courier') return <CourierLayout />;
  return (
    <main className="gate">
      <img src="/art/motoboy.webp" alt="Brasinha de moto, fazendo entrega" />
      <h1>
        {brand.firstName} {brand.lastName} · Entregas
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
