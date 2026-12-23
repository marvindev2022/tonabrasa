import { Settings } from './settings.js';

const FREE_UNDER_METERS = 500;

type Pricing = Pick<Settings, 'deliveryBaseCents' | 'deliveryPerKmCents'>;

export const deliveryFee = (
  { deliveryBaseCents, deliveryPerKmCents }: Pricing,
  zoneFeeCents: number,
  distanceMeters: number | null,
): number => {
  if (distanceMeters !== null && distanceMeters < FREE_UNDER_METERS) return 0;
  return deliveryPerKmCents > 0 && distanceMeters !== null
    ? deliveryBaseCents + Math.round((deliveryPerKmCents * distanceMeters) / 1000)
    : zoneFeeCents;
};
