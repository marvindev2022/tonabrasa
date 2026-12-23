import { useState } from 'react';
import { SectionOrder } from '../components/section-order';

const devices = { phone: 'Celular', desktop: 'Computador' };

type Device = keyof typeof devices;

export const PreviewPage = () => {
  const [device, setDevice] = useState<Device>('phone');

  return (
    <>
      <div className="chips" role="group" aria-label="Tamanho da tela">
        {(Object.keys(devices) as Device[]).map((key) => (
          <button key={key} type="button" aria-pressed={key === device} onClick={() => setDevice(key)}>
            {devices[key]}
          </button>
        ))}
      </div>
      <p className="muted">
        Este é o site como o cliente vê agora. Mudanças no cardápio aparecem em alguns segundos.
      </p>
      <div className="preview-layout">
        <SectionOrder />
        <iframe className={`preview ${device}`} title="Prévia do site" src={import.meta.env.VITE_STORE_URL} />
      </div>
    </>
  );
};
