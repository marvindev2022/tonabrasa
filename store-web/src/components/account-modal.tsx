import { ReactNode } from 'react';
import { AccountSection, closeModal, switchAccount } from '../features/account-modal';
import { signOut } from '../features/session';
import { Modal } from './modal';

const tabs: { section: AccountSection; label: string }[] = [
  { section: 'pedidos', label: 'Pedidos' },
  { section: 'dados', label: 'Meus dados' },
  { section: 'seguranca', label: 'Segurança' },
  { section: 'enderecos', label: 'Endereços' },
];

export const AccountModal = ({ current, children }: { current: AccountSection; children: ReactNode }) => (
  <Modal title="Minha conta" onClose={closeModal}>
    <nav className="tabs" aria-label="Minha conta">
      {tabs.map(({ section, label }) => (
        <button
          key={section}
          type="button"
          aria-current={section === current ? 'page' : undefined}
          onClick={() => switchAccount(section)}
        >
          {label}
        </button>
      ))}
    </nav>
    {children}
    <button type="button" className="link" onClick={signOut}>
      Sair da conta
    </button>
  </Modal>
);
