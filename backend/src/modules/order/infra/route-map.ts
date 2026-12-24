import { Injectable, Logger } from '@nestjs/common';
import { setDefaultAutoSelectFamilyAttemptTimeout } from 'node:net';

const GEOCODER = 'https://nominatim.openstreetmap.org/search';
const ROUTER = 'https://router.project-osrm.org/route/v1/driving';
const TABLE = 'https://router.project-osrm.org/table/v1/driving';
const MAX_METERS = 60_000;

setDefaultAutoSelectFamilyAttemptTimeout(2000);

interface Destination {
  street: string;
  number: string;
  district: string;
  city: string;
  state: string;
}

export type Point = [latitude: number, longitude: number];

export interface Trip {
  order: number[];
  distanceMeters: number;
  durationSeconds: number;
  path: Point[];
}

export interface Route {
  latitude: number;
  longitude: number;
  distanceMeters: number;
  durationSeconds: number;
}

const getJson = async <T>(url: string): Promise<T> => {
  const response = await fetch(url, {
    headers: { 'user-agent': 'tonabrasa-demo' },
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) throw new Error(`${new URL(url).host} answered ${response.status}`);
  return (await response.json()) as T;
};

@Injectable()
export class RouteMap {
  private readonly logger = new Logger(RouteMap.name);

  async trip(origin: string, stops: Point[], arrange: (seconds: number[][]) => number[]): Promise<Trip | null> {
    try {
      const points = [origin.split(',').map(Number) as Point, ...stops];
      const toPath = (list: Point[]) => list.map(([latitude, longitude]) => `${longitude},${latitude}`).join(';');
      const { durations } = await getJson<{ durations?: number[][] }>(`${TABLE}/${toPath(points)}`);
      if (!durations) return null;
      const order = arrange(durations);
      const visited = [points[0], ...order.map((index) => stops[index]), points[0]];
      const { routes } = await getJson<{
        routes?: { distance: number; duration: number; geometry: { coordinates: [number, number][] } }[];
      }>(`${ROUTER}/${toPath(visited)}?overview=simplified&geometries=geojson`);
      if (!routes?.length) return null;
      return {
        order,
        distanceMeters: Math.round(routes[0].distance),
        durationSeconds: Math.round(routes[0].duration),
        path: routes[0].geometry.coordinates.map(([longitude, latitude]) => [latitude, longitude]),
      };
    } catch (error) {
      this.logger.warn((error as Error).message);
      return null;
    }
  }

  async measure(origin: string, destination: Destination): Promise<Route | null> {
    try {
      const place = await this.locate(destination);
      if (!place) return null;
      const [latitude, longitude] = origin.split(',').map(Number);
      const { routes } = await getJson<{ routes?: { distance: number; duration: number }[] }>(
        `${ROUTER}/${longitude},${latitude};${place.lon},${place.lat}?overview=false`,
      );
      const distanceMeters = Math.round(routes?.[0]?.distance ?? Infinity);
      if (distanceMeters > MAX_METERS) return null;
      return {
        latitude: Number(place.lat),
        longitude: Number(place.lon),
        distanceMeters,
        durationSeconds: Math.round(routes![0].duration),
      };
    } catch (error) {
      this.logger.warn((error as Error).message);
      return null;
    }
  }

  private async locate({ street, number, district, city, state }: Destination) {
    for (const parts of [[`${number} ${street}`, district], [street, district], [district]]) {
      const query = new URLSearchParams({ q: [...parts, city, state, 'Brasil'].join(', '), format: 'json', limit: '1' });
      const [place] = await getJson<{ lat: string; lon: string }[]>(`${GEOCODER}?${query}`);
      if (place) return place;
    }
    return null;
  }
}
