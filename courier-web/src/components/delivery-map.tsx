import L from 'leaflet';
import { useEffect, useRef } from 'react';
import { Stop } from '../features/delivery-api';

const pin = (label: string) => L.divIcon({ className: 'map-pin', html: label, iconSize: [28, 28] });

interface DeliveryMapProps {
  origin: string;
  stops: Stop[];
  path?: [number, number][];
}

export const DeliveryMap = ({ origin, stops, path = [] }: DeliveryMapProps) => {
  const container = useRef<HTMLDivElement>(null);
  const key = [origin, path.length, ...stops.map(({ id, status }) => `${id}${status}`)].join();
  const latest = useRef({ origin, stops, path });

  useEffect(() => {
    latest.current = { origin, stops, path };
  });

  useEffect(() => {
    const { origin, stops, path } = latest.current;
    const map = L.map(container.current!);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '© OpenStreetMap' }).addTo(map);
    const points: [number, number][] = [];
    if (origin) {
      const store = origin.split(',').map(Number) as [number, number];
      L.marker(store, { icon: pin('L'), title: 'Loja' }).addTo(map);
      points.push(store);
    }
    stops.forEach(({ latitude, longitude, status, number }, index) => {
      if (latitude === null || longitude === null) return;
      const label = status === 'completed' ? '✓' : String(index + 1);
      L.marker([latitude, longitude], { icon: pin(label), title: `Pedido ${number}` }).addTo(map);
      points.push([latitude, longitude]);
    });
    if (path.length) L.polyline(path, { color: '#e2624b', weight: 5 }).addTo(map);
    if (points.length) map.fitBounds(path.length ? path : points, { padding: [30, 30], maxZoom: 15 });
    else map.setView([-22.65, -43.22], 12);
    return () => {
      map.remove();
    };
  }, [key]);

  return <div className="delivery-map" ref={container} aria-label="Mapa das entregas" />;
};
