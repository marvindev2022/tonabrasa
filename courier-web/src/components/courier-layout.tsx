import { ChartColumn, History, LogOut, LucideIcon, Bike, Star, Wallet } from 'lucide-react';
import { ReactNode, useState } from 'react';
import { NotificationBell } from '../../../store-web/src/components/notification-bell';
import { signOut } from '../../../store-web/src/features/session';
import { DeliveriesPage } from '../pages/deliveries-page';
import { EarningsPage } from '../pages/earnings-page';
import { FinancePage } from '../pages/finance-page';
import { HistoryPage } from '../pages/history-page';
import { PerformancePage } from '../pages/performance-page';

type View = 'deliveries' | 'earnings' | 'performance' | 'history' | 'finance';

const views: Record<View, { label: string; Icon: LucideIcon; page: ReactNode }> = {
  deliveries: { label: 'Entregas', Icon: Bike, page: <DeliveriesPage /> },
  earnings: { label: 'Ganhos', Icon: ChartColumn, page: <EarningsPage /> },
  performance: { label: 'Desempenho', Icon: Star, page: <PerformancePage /> },
  history: { label: 'Histórico', Icon: History, page: <HistoryPage /> },
  finance: { label: 'Financeiro', Icon: Wallet, page: <FinancePage /> },
};

export const CourierLayout = () => {
  const [view, setView] = useState<View>('deliveries');

  return (
    <div className="shell">
      <aside className="sidebar">
        <p className="sidebar-brand">
          <img src="/art/motoboy.webp" alt="" />
          Entregas
        </p>
        <nav aria-label="Entregador">
          {(Object.keys(views) as View[]).map((key) => {
            const { label, Icon } = views[key];
            return (
              <button key={key} type="button" aria-current={key === view ? 'page' : undefined} onClick={() => setView(key)}>
                <Icon aria-hidden="true" size={18} />
                <span className="sidebar-label">{label}</span>
              </button>
            );
          })}
        </nav>
        <div className="sidebar-foot">
          <button type="button" className="link" onClick={signOut}>
            <LogOut aria-hidden="true" size={18} />
            <span className="sidebar-label">Sair</span>
          </button>
        </div>
      </aside>
      <NotificationBell channel="courier" onOpen={() => setView('deliveries')} />
      <main className="content">
        <h1>{views[view].label}</h1>
        {views[view].page}
      </main>
    </div>
  );
};
