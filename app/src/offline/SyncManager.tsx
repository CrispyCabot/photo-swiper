import { useEffect } from 'react';
import { useNavigate } from 'react-router';
import { useAuth } from '../auth/AuthProvider.js';
import { onReminderOpened } from '../reminders/reminders.js';
import { flushOutbox } from './flush.js';
import { useNetwork } from './network.js';
import { subscribeOutbox } from './outbox.js';

export function SyncManager() {
  const { accessToken } = useAuth();
  const { usable } = useNetwork();
  const navigate = useNavigate();

  useEffect(() => {
    if (!usable) return;
    const flush = () => void flushOutbox(accessToken);
    flush();
    const timer = setInterval(flush, 60_000);
    const unsubscribe = subscribeOutbox(flush);
    return () => {
      clearInterval(timer);
      unsubscribe();
    };
  }, [accessToken, usable]);

  useEffect(() => onReminderOpened((route) => void navigate(route)), [navigate]);
  return null;
}
