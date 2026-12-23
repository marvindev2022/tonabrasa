const RETRY_MS = 3000;
const listeners = new Set<() => void>();
let socket: WebSocket | null = null;

const notify = () => listeners.forEach((listener) => listener());

const connect = () => {
  socket = new WebSocket(import.meta.env.VITE_API_URL.replace(/^http/, 'ws'), 'graphql-transport-ws');
  const send = (message: object) => socket?.send(JSON.stringify(message));
  socket.onopen = () => send({ type: 'connection_init' });
  socket.onmessage = ({ data }) => {
    const { type } = JSON.parse(String(data)) as { type: string };
    if (type === 'connection_ack') {
      send({ id: 'store', type: 'subscribe', payload: { query: 'subscription { storeChanged }' } });
      notify();
    }
    if (type === 'next') notify();
    if (type === 'ping') send({ type: 'pong' });
  };
  socket.onclose = () => {
    socket = null;
    setTimeout(() => {
      if (listeners.size && !socket) connect();
    }, RETRY_MS);
  };
};

export const onStoreChange = (listener: () => void) => {
  listeners.add(listener);
  if (!socket) connect();
  return () => {
    listeners.delete(listener);
  };
};
