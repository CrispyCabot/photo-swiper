import { LocalNotifications } from '@capacitor/local-notifications';
import type { ReminderFrequency, Settings } from '@ps/shared';
import { isAndroidApp } from '../native.js';

const REMINDER_ID = 1001;
const DAY = 24 * 60 * 60 * 1000;
const INTERVAL_DAYS: Record<ReminderFrequency, number | null> = { off: null, daily: 1, weekly: 7, monthly: 30 };

export function isBatchDue(settings: Settings, lastBatchAt: string | null, now = Date.now()): boolean {
  const days = INTERVAL_DAYS[settings.reminderFrequency];
  if (days === null) return false;
  if (lastBatchAt === null) return true;
  return now - Date.parse(lastBatchAt) >= days * DAY - 2 * 60 * 60 * 1000;
}

export async function scheduleReminder(settings: Settings): Promise<'scheduled' | 'off' | 'denied' | 'unsupported'> {
  if (!isAndroidApp) return 'unsupported';
  await LocalNotifications.cancel({ notifications: [{ id: REMINDER_ID }] });
  if (settings.reminderFrequency === 'off') return 'off';
  let permission = await LocalNotifications.checkPermissions();
  if (permission.display === 'prompt' || permission.display === 'prompt-with-rationale') {
    permission = await LocalNotifications.requestPermissions();
  }
  if (permission.display !== 'granted') return 'denied';
  const today = new Date();
  const on =
    settings.reminderFrequency === 'daily'
      ? { hour: settings.reminderHour, minute: 0 }
      : settings.reminderFrequency === 'weekly'
        ? { weekday: today.getDay() + 1, hour: settings.reminderHour, minute: 0 }
        : { day: Math.min(today.getDate(), 28), hour: settings.reminderHour, minute: 0 };
  await LocalNotifications.schedule({
    notifications: [
      {
        id: REMINDER_ID,
        title: 'Time for a Photo Swiper batch',
        body: 'A few minutes of swiping keeps your library tidy.',
        schedule: { on, allowWhileIdle: true },
        isExactNotification: false,
        extra: { route: '/batch' },
      },
    ],
  });
  return 'scheduled';
}

export function onReminderOpened(open: (route: string) => void): () => void {
  if (!isAndroidApp) return () => undefined;
  const handle = LocalNotifications.addListener('localNotificationActionPerformed', (action) => {
    const route = (action.notification.extra as { route?: unknown } | undefined)?.route;
    open(typeof route === 'string' ? route : '/batch');
  });
  return () => void handle.then((h) => h.remove());
}
