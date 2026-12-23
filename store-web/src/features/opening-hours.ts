import { StoreInfo } from './store-info';

const days = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

export const openingLines = (hours: StoreInfo['hours']): string[] =>
  hours?.flatMap((day, index) => (day ? [`${days[index]} ${day.open} às ${day.close}`] : [])) ?? [];
