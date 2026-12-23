import L from 'leaflet';
import { useEffect, useRef } from 'react';
import { Run } from '../features/delivery-api';

const pin = (label: string) => L.divIcon({ className: 'map-pin', html: label, iconSize: [28, 28] });

export const RunMap = ({ run }: { run: Run }) => {
  const container = useRef<HTMLDivElement>(null);
  const key = `${run.id}:${run.orders.map(({ status }) => status).join()}`;
  const latest = useRef(run);

  useEffect(() => {
    latest.current = run;
  });

  useEffect(() => {
    const { origin, path, orders } = latest.current;
    const map = L.map(container.current!);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '© OpenStreetMap' }).addTo(map);
    const points: [number, number][] = [];
    if (origin) {
      const store = origin.split(',').map(Number) as [number, number];
      L.marker(store, { icon: pin('L'), title: 'Loja' }).addTo(map);
      points.push(store);
    }
    orders.forEach(({ latitude, longitude, status }, index) => {
      if (latitude === null || longitude === null) return;
      L.marker([latitude, longitude], { icon: pin(status === 'completed' ? '✓' : String(index + 1)) }).addTo(map);
      points.push([latitude, longitude]);
    });
    if (path.length) L.polyline(path, { color: '#e2624b', weight: 5 }).addTo(map);
    if (points.length) map.fitBounds(path.length ? path : points, { padding: [30, 30], maxZoom: 16 });
    else map.setView([-22.65, -43.22], 12);
    return () => {
      map.remove();
    };
  }, [key]);

  return <div className="run-map" ref={container} aria-label="Mapa da rota" />;
};
