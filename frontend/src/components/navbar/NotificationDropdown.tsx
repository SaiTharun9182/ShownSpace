import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../../store/useStore';
import { useAuth } from '../../store/useAuth';
import { fetchNotifications, markNotificationRead, ServerNotification } from '../../services/api';
import { Bell, CheckCircle2, Navigation, CloudSun, X } from 'lucide-react';
import { NOTIFICATIONS_CHANGED } from '../../services/notify';
import { MODULE_FILTERS, MODULE_INFO, ModuleFilter, moduleOf } from '../../services/notificationMeta';

const POLL_MS = 60_000;

const isReminder = (type: string) => type.includes('REMINDER');

function formatDate(value: string): string {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
}

export const NotificationDropdown: React.FC<{ variant?: 'dark' | 'light' }> = ({ variant = 'dark' }) => {
  const { selectedTheatre, setCompanionDrawerOpen, setIsolatedTheatreId, confirmedBooking } = useStore();
  const { user } = useAuth();

  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<ServerNotification[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [filter, setFilter] = useState<ModuleFilter>('all');
  const dropdownRef = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    try {
      const data = await fetchNotifications();
      setNotifications([...data].sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
      setLoadError(null);
    } catch (err: any) {
      setLoadError(err.message || 'Could not load notifications');
    }
  }, []);

  // Load (and keep polling) while a user is logged in; clear on logout
  useEffect(() => {
    if (!user) {
      setNotifications([]);
      setLoadError(null);
      return;
    }
    load();
    const timer = window.setInterval(load, POLL_MS);
    return () => window.clearInterval(timer);
  }, [user, load]);

  useEffect(() => {
    if (isOpen && user) load();
  }, [isOpen, user, load]);

  // Events and Sports push their notifications here: refresh as soon as one lands
  useEffect(() => {
    if (!user) return;
    window.addEventListener(NOTIFICATIONS_CHANGED, load);
    return () => window.removeEventListener(NOTIFICATIONS_CHANGED, load);
  }, [user, load]);

  // A new booking creates a confirmation notification on the server: refresh right away
  useEffect(() => {
    if (confirmedBooking && user) load();
  }, [confirmedBooking, user, load]);

  // Click outside to dismiss
  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  const unreadCount = notifications.filter((n) => !n.read).length;
  const visible = notifications.filter((n) => filter === 'all' || moduleOf(n.type) === filter);

  const markAsRead = async (id: number) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    try {
      await markNotificationRead(id);
    } catch {
      load(); // restore the real state if the update failed
    }
  };

  const markAllAsRead = () => {
    notifications.filter((n) => !n.read).forEach((n) => markAsRead(n.id));
  };

  const handleCheckRouteAndWeather = (id: number) => {
    markAsRead(id);
    setIsOpen(false);
    if (selectedTheatre) setIsolatedTheatreId(selectedTheatre.id);
    setCompanionDrawerOpen(true);
  };

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Bell Trigger Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`relative p-2 sm:p-2.5 rounded-xl border transition-all flex items-center justify-center group focus:outline-none focus:ring-1 focus:ring-rose-500 ${
          variant === 'light'
            ? 'bg-white hover:bg-gray-100 border-gray-200 text-gray-600'
            : 'bg-slate-900 hover:bg-slate-800 border-slate-800 hover:border-slate-700 text-slate-300 hover:text-white'
        }`}
        title="Booking confirmations, reminders and updates"
        aria-label="Notifications"
      >
        <Bell className="w-4 h-4 text-slate-300 group-hover:text-rose-400 group-hover:rotate-12 transition-all duration-200" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-500 opacity-75" />
            <span className="relative inline-flex items-center justify-center rounded-full h-4 w-4 bg-rose-600 text-[9px] font-extrabold text-white">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2.5 w-[330px] sm:w-[410px] bg-slate-950/95 backdrop-blur-xl border border-slate-800/90 rounded-2xl shadow-2xl shadow-black/80 z-50 overflow-hidden">
          {/* Header */}
          <div className="p-3.5 sm:p-4 border-b border-slate-800/80 flex items-center justify-between bg-gradient-to-r from-slate-900/90 to-slate-950">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-rose-500/10 border border-rose-500/20 flex items-center justify-center">
                <Bell className="w-3.5 h-3.5 text-rose-400" />
              </div>
              <h3 className="font-bold text-sm text-white">Notifications</h3>
              {unreadCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-rose-500/20 border border-rose-500/30 text-[10px] font-bold text-rose-400">
                  {unreadCount} New
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              {unreadCount > 0 && (
                <button onClick={markAllAsRead} className="text-[11px] text-slate-400 hover:text-slate-200 hover:underline">
                  Mark all read
                </button>
              )}
              <button
                onClick={() => setIsOpen(false)}
                className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-slate-200"
                aria-label="Close notifications"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Module filter */}
          <div className="flex items-center gap-1.5 px-3 pt-2.5 pb-1">
            {MODULE_FILTERS.map((f) => (
              <button
                key={f.key}
                onClick={() => setFilter(f.key)}
                className={`px-2.5 py-1 rounded-full text-[10px] font-bold border transition-colors ${
                  filter === f.key
                    ? 'bg-rose-600/20 border-rose-500/50 text-rose-200'
                    : 'border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                {f.label}
              </button>
            ))}
            <Link to="/notifications" onClick={() => setIsOpen(false)} className="ml-auto text-[10px] text-cyan-400 hover:underline">
              View all
            </Link>
          </div>

          {/* Body */}
          <div className="max-h-[460px] overflow-y-auto p-2 sm:p-2.5 space-y-2">
            {!user && (
              <div className="p-5 text-center text-xs text-slate-400">
                <p className="mb-3">Log in to see your booking confirmations and show reminders.</p>
                <Link
                  to="/login"
                  state={{ from: '/movies' }}
                  className="inline-block px-4 py-2 rounded-lg bg-gradient-to-r from-rose-600 to-rose-700 text-white font-bold"
                >
                  Login
                </Link>
              </div>
            )}

            {user && loadError && (
              <div className="p-3 text-xs text-rose-300 bg-rose-950/40 border border-rose-800/60 rounded-xl">{loadError}</div>
            )}

            {user && !loadError && visible.length === 0 && (
              <p className="p-5 text-center text-xs text-slate-500">
                No notifications yet. Booking confirmations and show reminders will appear here.
              </p>
            )}

            {user &&
              visible.map((n) => {
                const reminder = isReminder(n.type);
                const mod = moduleOf(n.type);
                const info = MODULE_INFO[mod];
                return (
                  <div
                    key={n.id}
                    className={`p-3.5 rounded-xl transition-all border ${
                      reminder && !n.read
                        ? 'bg-gradient-to-br from-rose-950/30 via-slate-900 to-amber-950/20 border-rose-800/40'
                        : n.read
                        ? 'bg-slate-900/40 border-slate-800/40 opacity-75'
                        : 'bg-slate-900/80 border-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-1.5">
                      {reminder ? (
                        <Bell className="w-3.5 h-3.5 text-amber-400" />
                      ) : (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                      )}
                      <span className="font-extrabold text-xs sm:text-sm text-white flex-1">{n.title}</span>
                      <span className={`px-1.5 py-0.5 rounded-full border text-[9px] font-bold ${info.badge}`}>{info.label}</span>
                    </div>

                    <p className="text-xs text-slate-300 leading-relaxed mb-2">{n.message}</p>

                    {reminder && selectedTheatre && (
                      <button
                        onClick={() => handleCheckRouteAndWeather(n.id)}
                        className="w-full flex items-center justify-center gap-1.5 py-1.5 px-3 mb-2 bg-gradient-to-r from-rose-600 to-rose-700 hover:from-rose-500 hover:to-rose-600 text-white rounded-lg text-xs font-bold transition-all"
                      >
                        <Navigation className="w-3.5 h-3.5 text-cyan-300" />
                        <span>Check Route & Weather</span>
                        <CloudSun className="w-3.5 h-3.5 text-amber-300" />
                      </button>
                    )}

                    <div className="flex items-center justify-between text-[10px] text-slate-500">
                      <span>{formatDate(n.createdAt)}</span>
                      {mod !== 'movies' && (
                        <Link to={info.to} onClick={() => { markAsRead(n.id); setIsOpen(false); }} className="text-amber-300 hover:underline">
                          Open {info.label}
                        </Link>
                      )}
                      {!n.read && (
                        <button onClick={() => markAsRead(n.id)} className="text-cyan-400 hover:underline">
                          Mark read
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}
    </div>
  );
};
