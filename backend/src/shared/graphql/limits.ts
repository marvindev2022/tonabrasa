import { IncomingMessage } from 'node:http';
import { GraphQLError } from 'graphql';
import { WebSocket, WebSocketServer } from 'ws';

export const MAX_TOKENS = 300;
export const MAX_SOCKET_BYTES = 16 * 1024;
export const MAX_SUBSCRIPTIONS_PER_SOCKET = 3;
export const MAX_SOCKETS = 500;
export const MAX_SOCKETS_PER_CLIENT = 30;
export const MAX_MESSAGES_PER_SOCKET = 10;
const STORE_SUBSCRIPTION = 'subscription { storeChanged }';

export const subscriptionsOnly = (
  context: { subscriptions?: object },
  _id: string,
  { query }: { query: string },
) => {
  if (Object.keys(context.subscriptions ?? {}).length > MAX_SUBSCRIPTIONS_PER_SOCKET) {
    return [new GraphQLError('Too many subscriptions')];
  }
  return query === STORE_SUBSCRIPTION ? undefined : [new GraphQLError('Subscription not allowed')];
};

export const clientAddress = ({ headers, socket }: IncomingMessage, hops: number): string => {
  const forwarded = String(headers['x-forwarded-for'] ?? '').split(',');
  return (hops > 0 && forwarded.at(-hops)?.trim()) || (socket.remoteAddress ?? '');
};

export const socketServer = (hops: number) => {
  const open = new Map<string, number>();
  const server = new WebSocketServer({
    noServer: true,
    path: '/graphql',
    maxPayload: MAX_SOCKET_BYTES,
    maxFragments: 1,
    maxBufferedChunks: 32,
    verifyClient: ({ req }: { req: IncomingMessage }) =>
      server.clients.size < MAX_SOCKETS && (open.get(clientAddress(req, hops)) ?? 0) < MAX_SOCKETS_PER_CLIENT,
  });
  server.on('connection', (socket: WebSocket, request: IncomingMessage) => {
    const client = clientAddress(request, hops);
    open.set(client, (open.get(client) ?? 0) + 1);
    let messages = 0;
    socket.on('message', () => {
      messages += 1;
      if (messages > MAX_MESSAGES_PER_SOCKET) socket.terminate();
    });
    socket.on('close', () => {
      const left = (open.get(client) ?? 1) - 1;
      if (left > 0) open.set(client, left);
      else open.delete(client);
    });
  });
  return server;
};
