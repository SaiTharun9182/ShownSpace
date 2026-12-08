import { useAuth } from '../store/useAuth';

export type NotifyModule = 'EVENTS' | 'SPORTS';

/** Fired after a push so the bell and the notifications page refresh at once. */
export const NOTIFICATIONS_CHANGED = 'zinewood:notifications-changed';

/**
 * Puts a notification from the Events or Sports module into the main Tendy & Trendy list.
 * Never throws: a failed push must not break a booking.
 */
export async function pushNotification(
  module: NotifyModule,
  kind: string,
  title: string,
  message: string,
): Promise<void> {
  const { token } = useAuth.getState();
  if (!token) return;
  try {
    const res = await fetch('/api/notifications/push', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ module, kind, title, message }),
    });
    if (res.ok) window.dispatchEvent(new Event(NOTIFICATIONS_CHANGED));
  } catch {
    /* ignore: the booking itself already succeeded */
  }
}
