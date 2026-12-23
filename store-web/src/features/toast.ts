export type ToastKind = 'success' | 'error';

export interface Toast {
  id: number;
  kind: ToastKind;
  text: string;
  title?: string;
  leaving: boolean;
}

const VISIBLE_MS = 5000;
const EXIT_MS = 200;

let toasts: Toast[] = [];
let lastId = 0;
const listeners = new Set<() => void>();

const publish = (next: Toast[]) => {
  toasts = next;
  listeners.forEach((listener) => listener());
};

export const subscribeToasts = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

export const currentToasts = () => toasts;

export const closeToast = (id: number) => {
  publish(toasts.map((toast) => (toast.id === id ? { ...toast, leaving: true } : toast)));
  setTimeout(() => publish(toasts.filter((toast) => toast.id !== id)), EXIT_MS);
};

export const showToast = (kind: ToastKind, text: string, title?: string) => {
  const id = ++lastId;
  publish([...toasts.filter((toast) => toast.text !== text), { id, kind, text, title, leaving: false }]);
  setTimeout(() => closeToast(id), VISIBLE_MS);
};
