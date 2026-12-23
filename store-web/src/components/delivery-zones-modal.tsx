import { useEffect, useState } from 'react';
import { formatMoney } from '../features/money';
import { DeliveryZone, fetchDeliveryZones } from '../features/orders-api';
import { Modal } from './modal';

export const DeliveryZonesModal = ({ onClose }: { onClose: () => void }) => {
  const [zones, setZones] = useState<DeliveryZone[] | null>(null);

  useEffect(() => {
    fetchDeliveryZones().then(setZones, () => setZones([]));
  }, []);

  return (
    <Modal title="Onde entregamos" onClose={onClose}>
      {zones?.length === 0 && <p className="muted">Por enquanto, só retirada na loja.</p>}
      <ul className="zones">
        {zones?.map((zone) => (
          <li className="line-row" key={zone.neighborhood}>
            <span>{zone.neighborhood}</span>
            <strong>{formatMoney(zone.feeCents)}</strong>
          </li>
        ))}
      </ul>
    </Modal>
  );
};
