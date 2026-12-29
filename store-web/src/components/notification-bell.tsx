import { useEffect, useState } from 'react';
import { request } from '../features/api';
import { playChime, unlockSound } from '../features/chime';
import { Channel, enablePush } from '../features/push';
import { useAction } from '../features/use-action';
import './notification-bell.css';

const REFRESH_MS = 10_000;

interface Notice {
  id: string;
  title: string;
  body: string;
  createdAt: string;
}

const time = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

export const NotificationBell = ({ channel, onOpen }: { channel: Channel; onOpen: () => void }) => {
  const seenKey = `seenNotifications:${channel}`;
  const [notices, setNotices] = useState<Notice[]>([]);
  const [seen, setSeen] = useState(() => localStorage.getItem(seenKey) ?? '');
  const [open, setOpen] = useState(false);
  const { pending, run } = useAction();
  const [pushOn, setPushOn] = useState(false);
  const unread = notices.filter(({ createdAt }) => createdAt > seen).length;
  const newest = notices[0]?.createdAt ?? '';

  useEffect(() => {
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
    enablePush(channel).then(
      () => setPushOn(true),
      () => undefined,
    );
  }, [channel]);

  useEffect(() => {
    const load = () =>
      request<{ notifications: Notice[] }>('query ($channel: String!) { notifications(channel: $channel) { id title body createdAt } }', {
        channel,
      }).then(
        ({ notifications }) => setNotices(notifications),
        () => undefined,
      );
    void load();
    const timer = setInterval(load, REFRESH_MS);
    window.addEventListener('pointerdown', unlockSound);
    return () => {
      clearInterval(timer);
      window.removeEventListener('pointerdown', unlockSound);
    };
  }, [channel]);

  useEffect(() => {
    if (newest > (localStorage.getItem(seenKey) ?? '')) playChime();
  }, [newest, seenKey]);

  const toggle = () => {
    if (open && newest) {
      localStorage.setItem(seenKey, newest);
      setSeen(newest);
    }
    setOpen(!open);
  };

  return (
    <div className="bell">
      <button type="button" className="bell-button" aria-label={`Notificações: ${unread} novas`} aria-expanded={open} onClick={toggle}>
        <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10 21a2 2 0 0 0 4 0" />
        </svg>
        {unread > 0 && <span className="bell-count">{unread}</span>}
      </button>
      {open && (
        <div className="bell-panel">
          {typeof Notification !== 'undefined' && !pushOn && (
            <button type="button" className="link" disabled={pending} onClick={() => void run(() => enablePush(channel).then(() => setPushOn(true)), 'Avisos ativados.')}>
              Receber avisos com o app fechado
            </button>
          )}
          {notices.length === 0 && <p className="muted">Nenhum aviso ainda.</p>}
          {notices.map(({ id, title, body, createdAt }) => (
            <button
              key={id}
              type="button"
              className={createdAt > seen ? 'bell-notice unread' : 'bell-notice'}
              onClick={() => {
                toggle();
                onOpen();
              }}
            >
              <strong>{title}</strong>
              <span>{body}</span>
              <small>{time.format(new Date(createdAt))}</small>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
