import { useEffect, useState } from 'react';
import { storage } from '../features/storage';

export const GreetingMascot = ({ alt }: { alt: string }) => {
  const [greeting, setGreeting] = useState(() => !storage.greeted());

  useEffect(() => storage.markGreeted(), []);

  return (
    <span
      className={greeting ? 'greeting greet' : 'greeting'}
      onMouseEnter={() => setGreeting(true)}
      onAnimationEnd={() => setGreeting(false)}
    >
      <img src="/art/brasinha-body.webp" alt={alt} />
      <img className="greeting-arm" src="/art/brasinha-arm.webp" alt="" />
      <span className="greeting-lid" aria-hidden="true" />
    </span>
  );
};
