import { request } from '../../../store-web/src/features/api';
import { DeliveryZone } from '../../../store-web/src/features/orders-api';

export interface DayHours {
  open: string;
  close: string;
}

export interface StoreSettings {
  paused: boolean;
  hours: (DayHours | null)[] | null;
  phone: string;
  address: string;
  legalName: string;
  document: string;
  pixKey: string;
  pixName: string;
  pixCity: string;
  location: string;
  deliveryBaseCents: number;
  deliveryPerKmCents: number;
  courierPercent: number;
  fuelPriceCents: number;
  kmPerLiter: number;
  deliveryMinutes: number;
}

const SETTINGS = 'paused hours { open close } phone address legalName document pixKey pixName pixCity location deliveryBaseCents deliveryPerKmCents courierPercent fuelPriceCents kmPerLiter deliveryMinutes';

export const fetchStore = () =>
  request<{ storeSettings: StoreSettings; deliveryZones: DeliveryZone[] }>(
    `{ storeSettings { ${SETTINGS} } deliveryZones { neighborhood feeCents } }`,
  );

export const saveSettings = (input: StoreSettings) =>
  request(`mutation ($input: StoreSettingsInput!) { saveStoreSettings(input: $input) { paused } }`, { input });

export const saveZone = (neighborhood: string, feeCents: number) =>
  request('mutation ($neighborhood: String!, $feeCents: Int!) { saveZone(neighborhood: $neighborhood, feeCents: $feeCents) }', {
    neighborhood,
    feeCents,
  });

export const deleteZone = (neighborhood: string) =>
  request('mutation ($neighborhood: String!) { deleteZone(neighborhood: $neighborhood) }', { neighborhood });
