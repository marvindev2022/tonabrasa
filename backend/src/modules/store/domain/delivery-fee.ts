import { Settings } from './settings.js';

type Pricing = Pick<Settings, 'deliveryBaseCents' | 'deliveryPerKmCents'>;

export const deliveryFee = (
  { deliveryBaseCents, deliveryPerKmCents }: Pricing,
  zoneFeeCents: number,
  distanceMeters: number | null,
): number =>
  deliveryPerKmCents > 0 && distanceMeters !== null
    ? deliveryBaseCents + Math.round((deliveryPerKmCents * distanceMeters) / 1000)
    : zoneFeeCents;
