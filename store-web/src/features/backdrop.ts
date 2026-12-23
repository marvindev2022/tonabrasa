import { MouseEvent } from 'react';

export const closeOnBackdrop = (onClose: () => void) => ({ target, currentTarget, clientX, clientY }: MouseEvent<HTMLDialogElement>) => {
  if (target !== currentTarget) return;
  const box = currentTarget.getBoundingClientRect();
  if (clientX < box.left || clientX > box.right || clientY < box.top || clientY > box.bottom) onClose();
};
