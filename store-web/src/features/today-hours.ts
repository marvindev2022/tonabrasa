import { StoreInfo } from './store-info';

export const todayLabel = (info: StoreInfo | null): string => {
  if (!info) return '';
  if (info.paused) return 'Pausado';
  if (!info.hours) return info.open ? 'Aberto' : 'Fechado';
  const today = info.hours[new Date().getDay()];
  return today ? `${today.open} às ${today.close}` : 'Fechado hoje';
};
