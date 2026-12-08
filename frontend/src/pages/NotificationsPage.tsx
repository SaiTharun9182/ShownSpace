import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCheck } from 'lucide-react';
import { NOTIFICATIONS_CHANGED } from '../services/notify';
import { MODULE_FILTERS, MODULE_INFO, ModuleFilter, moduleOf } from '../services/notificationMeta';
import { PageShell, EmptyState, Panel } from '../components/ui/PageShell';
import { FormMessage } from '../components/auth/AuthShell';
import { ServerNotification, fetchNotifications, markNotificationRead } from '../services/api';

export default function NotificationsPage() {
  const [items, setItems] = useState<ServerNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<ModuleFilter>('all');

  const load = useCallback(async () => {
    try {
      const data = await fetchNotifications();
      setItems([...data].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))));
      setError(null);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    window.addEventListener(NOTIFICATIONS_CHANGED, load);
    return () => window.removeEventListener(NOTIFICATIONS_CHANGED, load);
  }, [load]);

  const unread = items.filter((n) => !n.read);
  const shown = items.filter((n) => filter === 'all' || moduleOf(n.type) === filter);
  const readOne = async (n: ServerNotification) => {
    if (n.read) return;
    try {
      await markNotificationRead(n.id);
      setItems((cur) => cur.map((x) => (x.id === n.id ? { ...x, read: true } : x)));
    } catch (e: any) {
      setError(e.message);
    }
  };
  const readAll = async () => {
    try {
      await Promise.all(unread.map((n) => markNotificationRead(n.id)));
      await load();
    } catch (e: any) {
      setError(e.message);
    }
  };

  return (
    <PageShell
      eyebrow="UPDATES"
      title="Notifications"
      subtitle="Movies, Events and Sports: every confirmation, reminder and alert in one place."
      actions={
        unread.length > 0 ? (
          <button onClick={readAll} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#f4c86d]/40 bg-[#f4c86d]/10 text-xs font-bold text-[#f8d98b] hover:border-[#f4c86d]">
            <CheckCheck className="w-4 h-4" /> Mark all {unread.length} as read
          </button>
        ) : undefined
      }
    >
      <div className="flex flex-wrap gap-2 mb-5">
        {MODULE_FILTERS.map((f) => {
          const count = items.filter((n) => !n.read && (f.key === 'all' || moduleOf(n.type) === f.key)).length;
          return (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-colors ${
                filter === f.key ? 'bg-[#f4c86d]/15 border-[#f4c86d]/60 text-[#f8d98b]' : 'border-[#f4c86d]/25 text-[#d7c9a5] hover:border-[#f4c86d]/50 hover:text-white'
              }`}
            >
              {f.label}{count > 0 ? ` (${count})` : ''}
            </button>
          );
        })}
      </div>
      {error && <div className="mb-4"><FormMessage type="error">{error}</FormMessage></div>}
      {loading ? (
        <p className="text-sm text-[#d7c9a5]">Loading…</p>
      ) : shown.length === 0 ? (
        <EmptyState text="You don't have any notifications yet." />
      ) : (
        <div className="space-y-3">
          {shown.map((n) => {
            const info = MODULE_INFO[moduleOf(n.type)];
            return (
              <Panel key={n.id} className={n.read ? 'opacity-70 border-[#f4c86d]/20 bg-[#0f1117]/80' : 'border-[#f4c86d]/45 bg-[#120d13]/80'}>
                <button onClick={() => readOne(n)} className="w-full text-left">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="font-bold text-white">{n.title}</h3>
                    {!n.read && <span className="mt-1 w-2 h-2 rounded-full bg-[#f4c86d] shrink-0" />}
                  </div>
                  <p className="text-sm text-[#d9d1bc] mt-1">{n.message}</p>
                  <p className="text-[11px] text-[#d7c9a5] mt-2 flex items-center gap-2">
                    <span className={`px-1.5 py-0.5 rounded-full border text-[9px] font-bold ${info.badge}`}>{info.label}</span>
                    {n.createdAt ? new Date(n.createdAt).toLocaleString() : ''}
                  </p>
                </button>
                {moduleOf(n.type) !== 'movies' && (
                  <Link to={info.to} className="inline-block mt-2 text-xs font-bold text-[#f7d98a] hover:underline">
                    Open {info.label} →
                  </Link>
                )}
              </Panel>
            );
          })}
        </div>
      )}
    </PageShell>
  );
}
