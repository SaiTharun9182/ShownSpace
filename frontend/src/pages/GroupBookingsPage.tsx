import React, { useCallback, useEffect, useState } from 'react';
import { Users } from 'lucide-react';
import { PageShell, EmptyState, Panel, StatusPill } from '../components/ui/PageShell';
import { FormMessage } from '../components/auth/AuthShell';
import { useAuth } from '../store/useAuth';
import {
  GroupBookingItem, createGroupBooking, fetchMovies, fetchMyGroupBookings, fetchTheatresAndShows,
} from '../services/api';
import { Movie, Show } from '../types';

const field = 'w-full rounded-xl border border-slate-800 bg-slate-950 px-4 py-2.5 text-sm text-slate-100 focus:border-rose-500 focus:outline-none focus:ring-1 focus:ring-rose-500/30';
const today = () => new Date().toISOString().slice(0, 10);

export default function GroupBookingsPage() {
  const mobile = useAuth((s) => s.user?.mobileNumber) || '';
  const [movies, setMovies] = useState<Movie[]>([]);
  const [movieId, setMovieId] = useState<number | ''>('');
  const [date, setDate] = useState(today());
  const [shows, setShows] = useState<Show[]>([]);
  const [showId, setShowId] = useState<number | ''>('');
  const [size, setSize] = useState(10);
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ type: 'error' | 'success'; text: string } | null>(null);
  const [mine, setMine] = useState<GroupBookingItem[]>([]);

  const loadMine = useCallback(() => {
    fetchMyGroupBookings(mobile)
      .then((d) => setMine([...d].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))))
      .catch((e) => setMsg({ type: 'error', text: e.message }));
  }, [mobile]);

  useEffect(() => {
    fetchMovies().then(setMovies).catch((e) => setMsg({ type: 'error', text: e.message }));
    loadMine();
  }, [loadMine]);

  useEffect(() => {
    setShows([]);
    setShowId('');
    if (movieId === '') return;
    fetchTheatresAndShows(movieId, date)
      .then((theatres) => setShows(theatres.flatMap((t) => t.shows)))
      .catch((e) => setMsg({ type: 'error', text: e.message }));
  }, [movieId, date]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (showId === '') return;
    setBusy(true);
    setMsg(null);
    try {
      const r = await createGroupBooking({ showId, customerMobile: mobile, groupSize: size, specialRequirements: notes.trim() || undefined });
      setMsg({ type: 'success', text: `Request ${r.requestReference} sent. We will confirm it shortly.` });
      setNotes('');
      loadMine();
    } catch (err: any) {
      setMsg({ type: 'error', text: err.message });
    } finally {
      setBusy(false);
    }
  };

  const label = (s: Show) => `${s.theatreName} · ${s.showTime.slice(0, 5)} · ${s.screenName}`;

  return (
    <PageShell eyebrow="GROUPS" title="Group booking" subtitle="Planning a trip for a team, class or family? Request a block of seats for any show. The theatre approves or declines the request.">
      <div className="grid gap-6 lg:grid-cols-5">
        <Panel className="lg:col-span-2">
          <h2 className="mb-4 flex items-center gap-2 font-bold text-white"><Users className="h-4 w-4 text-rose-400" />New request</h2>
          <form onSubmit={submit} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-400">Movie</label>
              <select className={field} value={movieId} onChange={(e) => setMovieId(e.target.value ? Number(e.target.value) : '')} required>
                <option value="">Select a movie</option>
                {movies.map((m) => <option key={m.id} value={m.id}>{m.title}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-400">Date</label>
              <input className={field} type="date" min={today()} value={date} onChange={(e) => setDate(e.target.value)} required />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-400">Show</label>
              <select className={field} value={showId} onChange={(e) => setShowId(e.target.value ? Number(e.target.value) : '')} required disabled={shows.length === 0}>
                <option value="">{movieId === '' ? 'Pick a movie first' : shows.length === 0 ? 'No shows on this date' : 'Select a show'}</option>
                {shows.map((s) => <option key={s.id} value={s.id}>{label(s)}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-400">Group size (minimum 2)</label>
              <input className={field} type="number" min={2} max={200} value={size} onChange={(e) => setSize(Math.max(2, Number(e.target.value) || 2))} required />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-400">Special requirements (optional)</label>
              <textarea className={field} rows={3} maxLength={500} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Wheelchair seats, seating together, birthday surprise…" />
            </div>
            {msg && <FormMessage type={msg.type}>{msg.text}</FormMessage>}
            <button disabled={busy || showId === ''} className="w-full rounded-xl bg-gradient-to-r from-rose-600 to-rose-500 py-3 text-sm font-bold text-white disabled:opacity-50">
              {busy ? 'Sending…' : 'Send group request'}
            </button>
          </form>
        </Panel>

        <div className="lg:col-span-3">
          <h2 className="mb-3 font-bold text-white">My requests</h2>
          {mine.length === 0 ? (
            <EmptyState text="No group requests yet." />
          ) : (
            <div className="space-y-3">
              {mine.map((g) => (
                <Panel key={g.id}>
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-mono text-xs text-white">{g.requestReference}</span>
                    <StatusPill status={g.status} />
                  </div>
                  <p className="mt-2 text-sm text-slate-300">{g.groupSize} people · Show #{g.showId}</p>
                  {g.specialRequirements && <p className="mt-1 text-xs text-slate-400">“{g.specialRequirements}”</p>}
                  <p className="mt-2 text-[11px] text-slate-500">{new Date(g.createdAt).toLocaleString()}</p>
                </Panel>
              ))}
            </div>
          )}
        </div>
      </div>
    </PageShell>
  );
}
