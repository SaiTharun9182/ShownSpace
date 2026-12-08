import React, { useEffect, useState } from 'react';
import { Bell, BellOff, Heart } from 'lucide-react';
import { useAuth } from '../../store/useAuth';
import {
  addToWatchlist, fetchAlerts, fetchWatchlist, removeFromWatchlist, subscribeAlert, unsubscribeAlert,
} from '../../services/api';

/** "Add to watchlist" and "Notify me" toggles for one movie. */
export const WatchActions: React.FC<{ movieId: number }> = ({ movieId }) => {
  const mobile = useAuth((s) => s.user?.mobileNumber);
  const [saved, setSaved] = useState(false);
  const [alerted, setAlerted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!mobile) return;
    let alive = true;
    fetchWatchlist(mobile).then((w) => alive && setSaved(w.some((x) => x.movieId === movieId))).catch(() => {});
    fetchAlerts(mobile).then((a) => alive && setAlerted(a.some((x) => x.movieId === movieId && x.active))).catch(() => {});
    return () => {
      alive = false;
    };
  }, [mobile, movieId]);

  if (!mobile) return null;

  const run = async (fn: () => Promise<unknown>, done: () => void, ok: string) => {
    setBusy(true);
    setMsg(null);
    try {
      await fn();
      done();
      setMsg(ok);
    } catch (e: any) {
      setMsg(e.message);
    } finally {
      setBusy(false);
    }
  };

  const btn = 'inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold transition-colors disabled:opacity-50';
  return (
    <div className="mt-3">
      <div className="flex flex-wrap gap-2">
        <button
          disabled={busy}
          onClick={() =>
            saved
              ? run(() => removeFromWatchlist(mobile, movieId), () => setSaved(false), 'Removed from your watchlist.')
              : run(() => addToWatchlist(mobile, movieId), () => setSaved(true), 'Saved to your watchlist.')
          }
          className={`${btn} ${saved ? 'bg-rose-600/20 border-rose-500/50 text-rose-300' : 'border-slate-700 text-slate-300 hover:border-rose-500/50'}`}
        >
          <Heart className={`w-3.5 h-3.5 ${saved ? 'fill-rose-400' : ''}`} /> {saved ? 'In watchlist' : 'Add to watchlist'}
        </button>
        <button
          disabled={busy}
          onClick={() =>
            alerted
              ? run(() => unsubscribeAlert(mobile, movieId), () => setAlerted(false), 'Alert removed.')
              : run(() => subscribeAlert(mobile, movieId), () => setAlerted(true), 'We will notify you when booking opens.')
          }
          className={`${btn} ${alerted ? 'bg-amber-500/15 border-amber-500/50 text-amber-300' : 'border-slate-700 text-slate-300 hover:border-amber-500/50'}`}
        >
          {alerted ? <BellOff className="w-3.5 h-3.5" /> : <Bell className="w-3.5 h-3.5" />} {alerted ? 'Alert on · turn off' : 'Notify me'}
        </button>
      </div>
      {msg && <p className="mt-2 text-xs text-slate-400">{msg}</p>}
    </div>
  );
};
