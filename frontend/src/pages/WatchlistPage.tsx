import React, { useCallback, useEffect, useState } from 'react';
import { PosterImage } from '../components/ui/PosterImage';
import { Link } from 'react-router-dom';
import { Bell, Heart, Trash2 } from 'lucide-react';
import { PageShell, EmptyState, Panel, StatusPill } from '../components/ui/PageShell';
import { FormMessage } from '../components/auth/AuthShell';
import { useAuth } from '../store/useAuth';
import {
  AlertItem, WatchItem, fetchAlerts, fetchMovies, fetchWatchlist, removeFromWatchlist, unsubscribeAlert,
} from '../services/api';
import { Movie } from '../types';

export default function WatchlistPage() {
  const mobile = useAuth((s) => s.user?.mobileNumber) || '';
  const [tab, setTab] = useState<'watch' | 'alerts'>('watch');
  const [movies, setMovies] = useState<Movie[]>([]);
  const [watch, setWatch] = useState<WatchItem[]>([]);
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [m, w, a] = await Promise.all([fetchMovies(), fetchWatchlist(mobile), fetchAlerts(mobile)]);
      setMovies(m);
      setWatch(w);
      setAlerts(a);
      setError(null);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [mobile]);

  useEffect(() => {
    load();
  }, [load]);

  const movieOf = (id: number) => movies.find((m) => m.id === id);
  const act = async (fn: () => Promise<unknown>) => {
    try {
      await fn();
      await load();
    } catch (e: any) {
      setError(e.message);
    }
  };

  const tabCls = (on: boolean) =>
    `px-4 py-2 rounded-xl text-sm font-bold border ${on ? 'bg-[#f4c86d]/15 border-[#f4c86d]/60 text-[#f8d98b]' : 'border-[#f4c86d]/25 text-[#d7c9a5] hover:border-[#f4c86d]/50 hover:text-white'}`;

  return (
    <PageShell eyebrow="YOUR LIST" title="Watchlist & alerts" subtitle="Movies you saved, and movies you asked us to tell you about when booking opens.">
      <div className="flex gap-2 mb-6">
        <button className={tabCls(tab === 'watch')} onClick={() => setTab('watch')}>
          <Heart className="inline w-4 h-4 mr-1.5" />Watchlist ({watch.length})
        </button>
        <button className={tabCls(tab === 'alerts')} onClick={() => setTab('alerts')}>
          <Bell className="inline w-4 h-4 mr-1.5" />Booking alerts ({alerts.length})
        </button>
      </div>
      {error && <div className="mb-4"><FormMessage type="error">{error}</FormMessage></div>}
      {loading ? (
        <p className="text-sm text-[#d7c9a5]">Loading…</p>
      ) : tab === 'watch' ? (
        watch.length === 0 ? (
          <EmptyState text="Your watchlist is empty. Open a movie and tap “Add to watchlist”.">
            <Link to="/movies" className="text-[#f7d98a] font-semibold text-sm">Browse movies →</Link>
          </EmptyState>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {watch.map((w) => {
              const m = movieOf(w.movieId);
              return (
                <Panel key={w.id} className="flex gap-4">
                  {m ? (
                    <PosterImage src={m.posterUrl} title={m.title} className="w-20 h-28 object-cover rounded-lg bg-slate-800 flex-shrink-0 [&_span]:!text-xs" />
                  ) : (
                    <div className="w-20 h-28 rounded-lg bg-slate-800" />
                  )}
                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold text-white truncate">{m?.title || `Movie #${w.movieId}`}</h3>
                    <p className="text-xs text-[#d7c9a5] mt-1">{[m?.genre, m?.language].filter(Boolean).join(' · ')}</p>
                    <div className="mt-3 flex gap-2">
                      <Link to="/movies" className="px-3 py-1.5 rounded-lg bg-[#f4c86d] hover:bg-[#f7d98a] text-xs font-bold text-[#1a0d0d]">Book</Link>
                      <button
                        onClick={() => act(() => removeFromWatchlist(mobile, w.movieId))}
                        className="px-2.5 py-1.5 rounded-lg border border-[#f4c86d]/35 text-[#f5ead9] hover:text-white"
                        aria-label="Remove from watchlist"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </Panel>
              );
            })}
          </div>
        )
      ) : alerts.length === 0 ? (
        <EmptyState text="No booking alerts yet. Open a movie and tap “Notify me”." />
      ) : (
        <div className="space-y-3">
          {alerts.map((a) => (
            <Panel key={a.id} className="flex items-center justify-between gap-4">
              <div>
                <h3 className="font-bold text-white">{movieOf(a.movieId)?.title || `Movie #${a.movieId}`}</h3>
                <p className="text-xs text-[#d7c9a5] mt-1">
                  Created {new Date(a.createdAt).toLocaleDateString()}
                  {a.notifiedAt ? ` · notified ${new Date(a.notifiedAt).toLocaleDateString()}` : ''}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <StatusPill status={a.notifiedAt ? 'NOTIFIED' : a.active ? 'ACTIVE' : 'INACTIVE'} />
                <button
                  onClick={() => act(() => unsubscribeAlert(mobile, a.movieId))}
                  className="px-2.5 py-1.5 rounded-lg border border-[#f4c86d]/35 text-[#f5ead9] hover:text-white"
                  aria-label="Remove alert"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </Panel>
          ))}
        </div>
      )}
    </PageShell>
  );
}
