import { useEffect } from 'react';
import { AccountModal } from './components/account-modal';
import { AddressesSection } from './components/account/addresses-section';
import { OrdersSection } from './components/account/orders-section';
import { ProfileSection } from './components/account/profile-section';
import { SecuritySection } from './components/account/security-section';
import { useAccountSection, useCartOpen } from './features/account-modal';
import { CartModal } from './components/cart-modal';
import { isSignedIn, signIn } from './features/session';
import { useStore } from './features/use-store';
import { NotificationBell } from './components/notification-bell';
import { OrderAlert } from './components/order-alert';
import { LegalPage } from './pages/legal-page';
import { MenuPage } from './pages/menu-page';
import { NotFoundPage } from './pages/not-found-page';


const sections = {
  pedidos: OrdersSection,
  dados: ProfileSection,
  seguranca: SecuritySection,
  enderecos: AddressesSection,
};

const Account = () => {
  const current = useAccountSection();

  useEffect(() => {
    if (current && !isSignedIn()) void signIn();
  }, [current]);

  if (!current || !isSignedIn()) return null;
  const Section = sections[current];
  return (
    <AccountModal current={current}>
      <Section />
    </AccountModal>
  );
};

const Store = () => {
  const store = useStore();
  const cartOpen = useCartOpen();

  return (
    <>
      <MenuPage {...store} />
      {cartOpen && <CartModal {...store} />}
      <Account />
      <OrderAlert />
      {isSignedIn() && <NotificationBell channel="customer" onOpen={() => window.location.assign('#conta/pedidos')} />}
    </>
  );
};

export const App = ({ path }: { path: string }) => {
  if (path === '/privacidade') return <LegalPage kind="privacy" />;
  if (path === '/termos') return <LegalPage kind="terms" />;
  return path === '/' ? <Store /> : <NotFoundPage />;
};
