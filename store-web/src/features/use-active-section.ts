import { useEffect, useState } from 'react';

const READING_LINE = 120;

export const useActiveSection = (ids: string[]): string | undefined => {
  const [active, setActive] = useState<string>();
  const key = ids.join(' ');

  useEffect(() => {
    const update = () => {
      const sections = key.split(' ').flatMap((id) => document.getElementById(id) ?? []);
      const atEnd = window.innerHeight + window.scrollY >= document.body.scrollHeight - 2;
      const passed = sections.filter((section) => section.getBoundingClientRect().top <= READING_LINE);
      setActive((atEnd ? sections.at(-1) : (passed.at(-1) ?? sections[0]))?.id);
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, [key]);

  useEffect(() => {
    const link = document.querySelector<HTMLElement>(`a[href="#${active}"]`);
    const bar = link?.parentElement;
    if (!link || !bar) return;
    bar.scrollLeft = link.offsetLeft - (bar.clientWidth - link.clientWidth) / 2;
  }, [active]);

  return active;
};
