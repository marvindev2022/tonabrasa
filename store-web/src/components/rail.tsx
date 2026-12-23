import { useState } from 'react';
import { brand } from '../brand';
import { accountLink, cartLink } from '../features/account-modal';
import { isSignedIn } from '../features/session';
import { StoreInfo } from '../features/store-info';
import { todayLabel } from '../features/today-hours';
import { DeliveryZonesModal } from './delivery-zones-modal';
import { Icon } from './icon';

export const Rail = ({ info, count }: { info: StoreInfo | null; count: number }) => {
  const [showZones, setShowZones] = useState(false);
  const phone = info?.phone.replace(/\D/g, '');

  return (
    <nav className="rail" aria-label="Loja">
      <a className="rail-brand" href="#topo">
        {brand.firstName} {brand.lastName}
      </a>
      <a href={cartLink}>
        <Icon name="bag" />
        <span>Meu pedido</span>
        {count > 0 && <b className="rail-count">{count}</b>}
      </a>
      <button type="button" onClick={() => setShowZones(true)}>
        <Icon name="area" />
        <span>Onde entregamos</span>
      </button>
      <a href={accountLink('pedidos')}>
        <Icon name="gift" />
        <span>Fidelidade</span>
      </a>
      <a href={accountLink('dados')}>
        <Icon name="user" />
        <span>{isSignedIn() ? 'Minha conta' : 'Entrar'}</span>
      </a>
      {phone && (
        <a className="rail-extra" href={`https://wa.me/55${phone}`} target="_blank" rel="noreferrer">
          <Icon name="chat" />
          <span>Chama no zap</span>
        </a>
      )}
      {info && (
        <p className={info.open ? 'rail-extra open' : 'rail-extra shut'}>
          <Icon name="clock" />
          <span>{todayLabel(info)}</span>
        </p>
      )}
      {showZones && <DeliveryZonesModal onClose={() => setShowZones(false)} />}
    </nav>
  );
};
