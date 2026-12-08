export type NotificationModule = 'movies' | 'events' | 'sports';
export type ModuleFilter = 'all' | NotificationModule;

export const MODULE_FILTERS: { key: ModuleFilter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'movies', label: 'Movies' },
  { key: 'events', label: 'Events' },
  { key: 'sports', label: 'Sports' },
];

/** Events and Sports notifications carry an EVENTS_ / SPORTS_ type prefix; everything else is Movies. */
export function moduleOf(type?: string): NotificationModule {
  const t = (type || '').toUpperCase();
  if (t.startsWith('EVENTS_')) return 'events';
  if (t.startsWith('SPORTS_')) return 'sports';
  return 'movies';
}

export const MODULE_INFO: Record<NotificationModule, { label: string; to: string; badge: string }> = {
  movies: { label: 'Movies', to: '/bookings', badge: 'bg-rose-500/15 text-rose-300 border-rose-500/30' },
  events: { label: 'Events', to: '/events/my-events', badge: 'bg-amber-500/15 text-amber-300 border-amber-500/30' },
  sports: { label: 'Sports', to: '/sports', badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' },
};
