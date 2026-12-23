import { useEffect, useRef } from 'react';

const beep = () => {
  const audio = new AudioContext();
  const tone = audio.createOscillator();
  tone.frequency.value = 880;
  tone.connect(audio.destination);
  tone.start();
  tone.stop(audio.currentTime + 0.4);
  tone.onended = () => void audio.close();
};

export const useOfferAlert = (ids: string[], enabled: boolean) => {
  const seen = useRef<string[]>([]);
  const key = ids.join();

  useEffect(() => {
    const current = key ? key.split(',') : [];
    const fresh = current.some((id) => !seen.current.includes(id));
    seen.current = current;
    if (!fresh || !enabled) return;
    beep();
    navigator.vibrate?.(400);
  }, [key, enabled]);
};
