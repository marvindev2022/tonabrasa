import { useEffect, useRef, useState } from 'react';
import { playChime, unlockSound } from '../../../store-web/src/features/chime';
import { latestNumber } from './new-orders';
import { fetchStoreOrders, StoreOrder } from './orders-api';

const SOUND = 'orderSound';

const notifyOrder = (number: number) => {
  if (Notification.permission !== 'granted') return;
  new Notification('Pedido novo', { body: `Pedido #${number}`, icon: '/brasinha.png', tag: 'new-order' });
};

export const useStoreOrders = () => {
  const [orders, setOrders] = useState<StoreOrder[] | null>(null);
  const [soundOn, setSoundOn] = useState(localStorage.getItem(SOUND) === 'on');
  const [locked, setLocked] = useState(() => !navigator.userActivation.hasBeenActive);
  const lastSeen = useRef<number | null>(null);

  useEffect(() => {
    const load = () => fetchStoreOrders().then(setOrders, () => undefined);
    void load();
    const ticker = new Worker(new URL('./ticker.worker.ts', import.meta.url), { type: 'module' });
    ticker.onmessage = load;
    return () => ticker.terminate();
  }, []);

  useEffect(() => {
    if (!orders) return;
    const latest = latestNumber(orders.filter((order) => order.channel === 'online'));
    if (soundOn && lastSeen.current !== null && latest > lastSeen.current) {
      playChime();
      notifyOrder(latest);
    }
    lastSeen.current = latest;
  }, [orders, soundOn]);

  useEffect(() => {
    if (!soundOn) return;
    const unlock = () => {
      unlockSound();
      setLocked(false);
    };
    if (navigator.userActivation.hasBeenActive) unlock();
    window.addEventListener('click', unlock, { once: true });
    return () => window.removeEventListener('click', unlock);
  }, [soundOn]);

  const toggleSound = () => {
    const next = !soundOn || locked;
    localStorage.setItem(SOUND, next ? 'on' : 'off');
    setSoundOn(next);
    if (next) {
      unlockSound();
      setLocked(false);
      playChime();
      void Notification.requestPermission();
    }
  };

  return { orders, setOrders, soundOn, soundLocked: soundOn && locked, toggleSound };
};
