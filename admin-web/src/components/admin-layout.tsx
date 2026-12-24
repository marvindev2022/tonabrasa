import {
  Bell,
  BellOff,
  Calculator,
  ChartColumn,
  ClipboardList,
  Eye,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Package,
  Percent,
  PanelLeftClose,
  PanelLeftOpen,
  Receipt,
  ShoppingCart,
  Store,
  Trophy,
  UtensilsCrossed,
  Users,
  Wallet,
} from 'lucide-react';
import { NotificationBell } from '../../../store-web/src/components/notification-bell';
import { Skeleton } from '../../../store-web/src/components/skeleton';
import { lazy, Suspense, useState } from 'react';
import { Role } from '../features/role';
import { brand } from '../../../store-web/src/brand';
import { Logo } from '../../../store-web/src/components/logo';
import { signOut } from '../../../store-web/src/features/session';
import { useStoreOrders } from '../features/use-store-orders';
import { CashPage } from '../pages/cash-page';
import { CatalogPage } from '../pages/catalog-page';
import { CostsPage } from '../pages/costs-page';
import { CustomersPage } from '../pages/customers-page';
import { DashboardPage } from '../pages/dashboard-page';
import { OrdersPage } from '../pages/orders-page';
import { PreviewPage } from '../pages/preview-page';
import { PromotionsPage } from '../pages/promotions-page';
import { PricingPage } from '../pages/pricing-page';
import { ProductsSoldPage } from '../pages/products-sold-page';
import { SalesPage } from '../pages/sales-page';
import { SellPage } from '../pages/sell-page';
import { StockPage } from '../pages/stock-page';
import { StorePage } from '../pages/store-page';

const views = {
  dashboard: { label: 'Visão geral', Icon: LayoutDashboard },
  reports: { label: 'Relatórios', Icon: ChartColumn },
  customers: { label: 'Clientes', Icon: Users },
  promotions: { label: 'Promoções', Icon: Megaphone },
  pricing: { label: 'Preços e margem', Icon: Percent },
  costs: { label: 'Custos e resultado', Icon: Calculator },
  sell: { label: 'Vender', Icon: ShoppingCart },
  orders: { label: 'Pedidos', Icon: ClipboardList },
  cash: { label: 'Caixa', Icon: Wallet },
  sales: { label: 'Vendas', Icon: Receipt },
  sold: { label: 'Produtos vendidos', Icon: Trophy },
  stock: { label: 'Estoque', Icon: Package },
  catalog: { label: 'Cardápio', Icon: UtensilsCrossed },
  preview: { label: 'Prévia do site', Icon: Eye },
  store: { label: 'Loja', Icon: Store },
};

type View = keyof typeof views;

const ReportsPage = lazy(() => import('../pages/reports-page').then((module) => ({ default: module.ReportsPage })));

const COLLAPSED = 'sidebarCollapsed';

const staffViews: View[] = ['sell', 'orders', 'cash'];

export const AdminLayout = ({ role }: { role: Role }) => {
  const allowed = role === 'store_admin' ? (Object.keys(views) as View[]) : staffViews;
  const [view, setView] = useState<View>(allowed[0]);
  const [collapsed, setCollapsed] = useState(localStorage.getItem(COLLAPSED) === 'on');
  const { orders, setOrders, soundOn, soundLocked, toggleSound } = useStoreOrders();
  const waiting = orders?.filter((order) => order.channel === 'online' && ['pending_payment', 'received'].includes(order.status)).length ?? 0;

  const pages = {
    dashboard: <DashboardPage orders={orders} />,
    reports: (
      <Suspense fallback={<Skeleton />}>
        <ReportsPage />
      </Suspense>
    ),
    customers: <CustomersPage />,
    promotions: <PromotionsPage />,
    pricing: <PricingPage />,
    costs: <CostsPage />,
    sell: <SellPage onOpenCash={() => setView('cash')} />,
    cash: <CashPage />,
    orders: <OrdersPage orders={orders} onChange={setOrders} canSkipCode={role === 'store_admin'} />,
    sales: <SalesPage orders={orders} />,
    sold: <ProductsSoldPage />,
    stock: <StockPage />,
    catalog: <CatalogPage />,
    preview: <PreviewPage />,
    store: <StorePage />,
  };

  const toggleSidebar = () => {
    localStorage.setItem(COLLAPSED, collapsed ? 'off' : 'on');
    setCollapsed(!collapsed);
  };
  const SoundIcon = soundOn ? Bell : BellOff;
  const CollapseIcon = collapsed ? PanelLeftOpen : PanelLeftClose;

  return (
    <div className="shell">
      <aside className={collapsed ? 'sidebar collapsed' : 'sidebar'}>
        <div className="sidebar-head">
          <p className="sidebar-brand">
            <Logo />
            <span className="sidebar-label">
              {brand.firstName} {brand.lastName}
            </span>
          </p>
          <button
            type="button"
            className="link sidebar-toggle"
            title={collapsed ? 'Expandir menu' : 'Recolher menu'}
            aria-label={collapsed ? 'Expandir menu' : 'Recolher menu'}
            aria-expanded={!collapsed}
            onClick={toggleSidebar}
          >
            <CollapseIcon aria-hidden="true" size={20} />
          </button>
        </div>
        <nav aria-label="Admin">
          {allowed.map((key) => {
            const { label, Icon } = views[key];
            return (
              <button
                key={key}
                type="button"
                title={label}
                aria-current={key === view ? 'page' : undefined}
                onClick={() => setView(key)}
              >
                <Icon aria-hidden="true" size={18} />
                <span className="sidebar-label">{label}</span>
                {key === 'orders' && waiting > 0 && <span className="count">{waiting}</span>}
              </button>
            );
          })}
        </nav>
        <div className="sidebar-foot">
          <button type="button" className="link" title="Som de pedido novo" aria-pressed={soundOn} onClick={toggleSound}>
            <SoundIcon aria-hidden="true" size={18} />
            <span className="sidebar-label">{soundLocked ? 'Liberar som' : soundOn ? 'Som ligado' : 'Ativar som'}</span>
          </button>
          <button type="button" className="link" title="Sair" onClick={signOut}>
            <LogOut aria-hidden="true" size={18} />
            <span className="sidebar-label">Sair</span>
          </button>
        </div>
      </aside>
      <NotificationBell channel="store" onOpen={() => setView('orders')} />
      <main className="content">
        <h1>{views[view].label}</h1>
        {pages[view]}
      </main>
    </div>
  );
};
