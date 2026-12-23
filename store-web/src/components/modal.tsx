import { ReactNode, useEffect, useRef } from 'react';
import { closeOnBackdrop } from '../features/backdrop';

interface ModalProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
}

export const Modal = ({ title, onClose, children }: ModalProps) => {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  return (
    <dialog ref={dialog} className="modal" aria-label={title} onClose={onClose} onMouseDown={closeOnBackdrop(onClose)}>
      <header className="modal-header">
        <h1>{title}</h1>
        <button type="button" className="close" aria-label="Fechar" onClick={onClose}>
          ×
        </button>
      </header>
      {children}
    </dialog>
  );
};
