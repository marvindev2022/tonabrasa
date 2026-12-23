export const km = (meters: number) => `${(meters / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} km`;

export const minutes = (seconds: number) => `${Math.max(1, Math.round(seconds / 60))} min`;

export const trip = (meters: number | null, seconds: number | null) =>
  meters === null ? 'distância indisponível' : [km(meters), seconds !== null && minutes(seconds)].filter(Boolean).join(' · ');
