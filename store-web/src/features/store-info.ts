import { useEffect, useState } from 'react';
import { request } from './api';
import { onStoreChange } from './store-events';

export interface StoreInfo {
  deliveryBaseCents: number;
  deliveryPerKmCents: number;
  open: boolean;
  pixEnabled: boolean;
  cardEnabled: boolean;
  paused: boolean;
  hours: ({ open: string; close: string } | null)[] | null;
  phone: string;
  address: string;
  legalName: string;
  document: string;
}

const REFRESH_MS = 10_000;

const fetchStoreInfo = async () =>
  (
    await request<{ storeInfo: StoreInfo }>(
      '{ storeInfo { deliveryBaseCents deliveryPerKmCents open pixEnabled cardEnabled paused hours { open close } phone address legalName document } }',
    )
  ).storeInfo;

export const useStoreInfo = () => {
  const [info, setInfo] = useState<StoreInfo | null>(null);

  useEffect(() => {
    const load = () => fetchStoreInfo().then(setInfo, () => undefined);
    void load();
    const timer = setInterval(load, REFRESH_MS);
    document.addEventListener('visibilitychange', load);
    const unsubscribe = onStoreChange(() => void load());
    return () => {
      unsubscribe();
      clearInterval(timer);
      document.removeEventListener('visibilitychange', load);
    };
  }, []);

  return info;
};
