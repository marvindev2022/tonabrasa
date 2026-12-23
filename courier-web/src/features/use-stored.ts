import { useState } from 'react';

export const useStored = <Value>(key: string, initial: Value) => {
  const [value, setValue] = useState<Value>(() => {
    const saved = localStorage.getItem(key);
    return saved === null ? initial : (JSON.parse(saved) as Value);
  });

  const save = (next: Value) => {
    localStorage.setItem(key, JSON.stringify(next));
    setValue(next);
  };

  return [value, save] as const;
};
