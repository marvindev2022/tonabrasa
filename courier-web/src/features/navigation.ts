export interface Destination {
  latitude: number | null;
  longitude: number | null;
  address: string | null;
}

const target = ({ latitude, longitude, address }: Destination) =>
  latitude !== null && longitude !== null ? `${latitude},${longitude}` : encodeURIComponent(address ?? '');

export const wazeLink = (destination: Destination) =>
  destination.latitude !== null
    ? `https://waze.com/ul?ll=${target(destination)}&navigate=yes`
    : `https://waze.com/ul?q=${target(destination)}&navigate=yes`;

export const googleMapsLink = (destination: Destination) =>
  `https://www.google.com/maps/dir/?api=1&destination=${target(destination)}`;

export const arrivedLink = ({ customerPhone, number }: { customerPhone: string; number: number }) =>
  `https://wa.me/55${customerPhone}?text=${encodeURIComponent(
    `Olá! Cheguei com o seu pedido #${number}. Tenha em mãos o código de entrega de 4 dígitos.`,
  )}`;
