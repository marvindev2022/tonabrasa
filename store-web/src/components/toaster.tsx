import { useEffect, useRef, useSyncExternalStore } from 'react';
import { closeToast, currentToasts, subscribeToasts } from '../features/toast';

const looks = {
  success: { title: 'Tudo certo', icon: '✓' },
  error: { title: 'Não deu certo', icon: '!' },
};

export const Toaster = () => {
  const toasts = useSyncExternalStore(subscribeToasts, currentToasts);
  const region = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = region.current;
    if (!element) return;
    if (element.matches(':popover-open') && document.querySelector('dialog[open]')) element.hidePopover();
    if (!element.matches(':popover-open')) element.showPopover();
  }, [toasts]);

  return (
    <div className="toasts" popover="manual" ref={region}>
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`toast ${toast.kind}${toast.leaving ? ' leaving' : ''}`}
          role={toast.kind === 'error' ? 'alert' : 'status'}
        >
          <span className="toast-icon" aria-hidden="true">
            {looks[toast.kind].icon}
          </span>
          <p>
            <b>{toast.title ?? looks[toast.kind].title}</b>
            <span>{toast.text}</span>
          </p>
          <button type="button" aria-label="Fechar aviso" onClick={() => closeToast(toast.id)}>
            ×
          </button>
        </div>
      ))}
    </div>
  );
};
