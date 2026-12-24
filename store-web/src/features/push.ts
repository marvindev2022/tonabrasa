import { request } from './api';

export const canAskForPush = (): boolean => 'PushManager' in window && Notification.permission === 'default';

const keyBytes = (key: string) =>
  Uint8Array.from(atob(key.replace(/-/g, '+').replace(/_/g, '/')), (char) => char.charCodeAt(0));

const refusals: Record<Exclude<NotificationPermission, 'granted'>, string> = {
  denied: 'As notificações estão bloqueadas. Clique no ícone à esquerda do endereço, permita Notificações e recarregue a página.',
  default: 'A permissão não foi respondida. Procure o ícone de sino na barra de endereço e escolha Permitir.',
};

export type Channel = 'customer' | 'store' | 'courier';

export const enablePush = async (channel: Channel = 'customer'): Promise<void> => {
  if (!('PushManager' in window)) throw new Error('Este navegador não permite notificações neste endereço.');
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') throw new Error(refusals[permission]);
  const { pushPublicKey } = await request<{ pushPublicKey: string | null }>('{ pushPublicKey }');
  if (!pushPublicKey) throw new Error('A loja ainda não ativou as notificações.');
  await navigator.serviceWorker.register('/sw.js');
  const { pushManager } = await navigator.serviceWorker.ready;
  const subscription =
    (await pushManager.getSubscription()) ??
    (await pushManager
      .subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(pushPublicKey) })
      .catch((cause) => {
        throw new Error('O serviço de notificações do navegador não respondeu.', { cause });
      }));
  const { endpoint, keys } = subscription.toJSON();
  await request('mutation ($input: PushSubscriptionInput!, $channel: String!) { savePushSubscription(input: $input, channel: $channel) }', {
    channel,
    input: { endpoint, p256dh: keys!.p256dh, auth: keys!.auth },
  });
};

export const disablePush = async (): Promise<void> => {
  const registration = await navigator.serviceWorker?.getRegistration();
  await (await registration?.pushManager.getSubscription())?.unsubscribe();
};
