import { useEffect, useRef } from 'react';

export const useParallax = <T extends HTMLElement>() => {
  const area = useRef<T>(null);

  useEffect(() => {
    const element = area.current;
    if (!element || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const move = ({ clientX, clientY }: PointerEvent) => {
      element.style.setProperty('--pointer-x', String(clientX / window.innerWidth - 0.5));
      element.style.setProperty('--pointer-y', String(clientY / window.innerHeight - 0.5));
    };
    element.addEventListener('pointermove', move);
    return () => element.removeEventListener('pointermove', move);
  }, []);

  return area;
};
