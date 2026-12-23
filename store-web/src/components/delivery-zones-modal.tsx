import { useEffect, useState } from 'react';
import { formatMoney } from '../features/money';
import { DeliveryZone, fetchDeliveryZones } from '../features/orders-api';
import { useStoreInfo } from '../features/store-info';
import { Modal } from './modal';

export const DeliveryZonesModal = ({ onClose }: { onClose: () => void }) => {
  const info = useStoreInfo();
  const [zones, setZones] = useState<DeliveryZone[] | null>(null);

  useEffect(() => {
    fetchDeliveryZones().then(setZones, () => setZones([]));
  }, []);

  return (
    <Modal title="Onde entregamos" onClose={onClose}>
      {zones?.length === 0 && <p className="muted">Por enquanto, só retirada na loja.</p>}
      {info && info.deliveryPerKmCents > 0 && (
        <p className="muted">
          A taxa é calculada pela distância: {formatMoney(info.deliveryBaseCents)} mais {formatMoney(info.deliveryPerKmCents)} por km.
        </p>
      )}
      <ul className="zones">
        {zones?.map((zone) => (
          <li className="line-row" key={zone.neighborhood}>
            <span>{zone.neighborhood}</span>
            {!info?.deliveryPerKmCents && <strong>{formatMoney(zone.feeCents)}</strong>}
          </li>
        ))}
      </ul>
    </Modal>
  );
};
