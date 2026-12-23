import { Settings } from '../../store/domain/settings.js';

type Rates = Pick<Settings, 'courierPercent' | 'fuelPriceCents' | 'kmPerLiter'>;

export const feeShare = ({ courierPercent }: Rates, deliveryFeeCents: number): number =>
  Math.round((deliveryFeeCents * courierPercent) / 100);

export const fuelCost = ({ fuelPriceCents, kmPerLiter }: Rates, distanceMeters: number | null): number =>
  Math.round(((distanceMeters ?? 0) / 1000 / kmPerLiter) * fuelPriceCents);
