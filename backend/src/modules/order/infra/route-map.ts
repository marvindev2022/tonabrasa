import { Injectable, Logger } from '@nestjs/common';
import { setDefaultAutoSelectFamilyAttemptTimeout } from 'node:net';

const GEOCODER = 'https://nominatim.openstreetmap.org/search';
const ROUTER = 'https://router.project-osrm.org/route/v1/driving';
const TRIP = 'https://router.project-osrm.org/trip/v1/driving';
const MAX_METERS = 60_000;

setDefaultAutoSelectFamilyAttemptTimeout(2000);

interface Destination {
  street: string;
  number: string;
  city: string;
  state: string;
}

export type Point = [latitude: number, longitude: number];

export interface Trip {
  order: number[];
  distanceMeters: number;
  path: Point[];
}

export interface Route {
  latitude: number;
  longitude: number;
  distanceMeters: number;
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

  async trip(origin: string, stops: Point[]): Promise<Trip | null> {
    try {
      const points = [origin.split(',').map(Number) as Point, ...stops];
      const coordinates = points.map(([latitude, longitude]) => `${longitude},${latitude}`).join(';');
      const { trips, waypoints } = await getJson<{
        trips?: { distance: number; geometry: { coordinates: [number, number][] } }[];
        waypoints: { waypoint_index: number }[];
      }>(`${TRIP}/${coordinates}?roundtrip=true&source=first&overview=simplified&geometries=geojson`);
      if (!trips?.length) return null;
      return {
        order: stops.map((_, index) => index).sort((a, b) => waypoints[a + 1].waypoint_index - waypoints[b + 1].waypoint_index),
        distanceMeters: Math.round(trips[0].distance),
        path: trips[0].geometry.coordinates.map(([longitude, latitude]) => [latitude, longitude]),
      };
    } catch (error) {
      this.logger.warn((error as Error).message);
      return null;
    }
  }

  async measure(origin: string, { street, number, city, state }: Destination): Promise<Route | null> {
    try {
      const query = new URLSearchParams({ street: `${number} ${street}`, city, state, country: 'Brasil', format: 'json', limit: '1' });
      const [place] = await getJson<{ lat: string; lon: string }[]>(`${GEOCODER}?${query}`);
      if (!place) return null;
      const [latitude, longitude] = origin.split(',').map(Number);
      const { routes } = await getJson<{ routes?: { distance: number }[] }>(
        `${ROUTER}/${longitude},${latitude};${place.lon},${place.lat}?overview=false`,
      );
      const distanceMeters = Math.round(routes?.[0]?.distance ?? Infinity);
      if (distanceMeters > MAX_METERS) return null;
      return { latitude: Number(place.lat), longitude: Number(place.lon), distanceMeters };
    } catch (error) {
      this.logger.warn((error as Error).message);
      return null;
    }
  }
}
