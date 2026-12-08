import React, { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { PageShell, Panel, StatusPill } from '../components/ui/PageShell';
import { FormMessage } from '../components/auth/AuthShell';
import { ActiveCell, ResourceTab } from '../components/admin/ResourceTab';
import { useAuth } from '../store/useAuth';
import {
  GroupBookingItem, adminGet, apiGet, configureInterval, deactivateCoupon, setIntervalEnabled,
  staffCheckInMovie, updateGroupStatus,
} from '../services/api';
import { useEffect } from 'react';

const TABS = [
  'Dashboard', 'Movies', 'Theatres', 'Auditoriums', 'Shows', 'Coupons',
  'Bookings', 'Users', 'Group requests', 'Intervals', 'Check-in',
] as const;
type Tab = (typeof TABS)[number];

const fmtDate = (v?: string) => (v ? new Date(v).toLocaleString() : '—');
const money = (n: any) => `₹${Number(n ?? 0).toLocaleString('en-IN')}`;
const input = 'rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-rose-500 focus:outline-none';

function Dashboard() {
  const [data, setData] = useState<Record<string, number> | null>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    adminGet('dashboard').then(setData).catch((e) => setErr(e.message));
  }, []);
  if (err) return <FormMessage type="error">{err}</FormMessage>;
  if (!data) return <p className="text-sm text-slate-400">Loading…</p>;
  const label = (k: string) => k.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase());
  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
      {Object.entries(data).map(([k, v]) => (
        <Panel key={k}>
          <p className="text-xs text-slate-400">{label(k)}</p>
          <p className="mt-1 text-3xl font-extrabold text-white">{typeof v === 'number' ? v.toLocaleString('en-IN') : String(v)}</p>
        </Panel>
      ))}
    </div>
  );
}

function GroupRequests() {
  const [ref, setRef] = useState('');
  const [item, setItem] = useState<GroupBookingItem | null>(null);
  const [msg, setMsg] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  const find = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    try {
      setItem(await apiGet<GroupBookingItem>(`/api/group-bookings/${encodeURIComponent(ref.trim())}`));
    } catch (err: any) {
      setItem(null);
      setMsg({ type: 'error', text: err.message });
    }
  };
  const set = async (status: 'APPROVED' | 'REJECTED' | 'CANCELLED') => {
    if (!item) return;
    try {
      setItem(await updateGroupStatus(item.requestReference, status));
      setMsg({ type: 'success', text: `Request ${status.toLowerCase()}.` });
    } catch (err: any) {
      setMsg({ type: 'error', text: err.message });
    }
  };
  return (
    <div className="max-w-xl space-y-4">
      <form onSubmit={find} className="flex gap-2">
        <input className={`${input} flex-1`} placeholder="Request reference (e.g. GRP-…)" value={ref} onChange={(e) => setRef(e.target.value)} required />
        <button className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-bold text-white">Find</button>
      </form>
      {msg && <FormMessage type={msg.type}>{msg.text}</FormMessage>}
      {item && (
        <Panel>
          <div className="flex items-center justify-between">
            <span className="font-mono text-sm text-white">{item.requestReference}</span>
            <StatusPill status={item.status} />
          </div>
          <p className="mt-2 text-sm text-slate-300">{item.groupSize} people · Show #{item.showId} · {item.customerMobile}</p>
          {item.specialRequirements && <p className="mt-1 text-xs text-slate-400">“{item.specialRequirements}”</p>}
          <div className="mt-4 flex gap-2">
            <button onClick={() => set('APPROVED')} className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white">Approve</button>
            <button onClick={() => set('REJECTED')} className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white">Reject</button>
            <button onClick={() => set('CANCELLED')} className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-bold text-slate-200">Cancel</button>
          </div>
        </Panel>
      )}
    </div>
  );
}

function CheckIn() {
  const [bookingRef, setBookingRef] = useState('');
  const [msg, setMsg] = useState<{ type: 'error' | 'success'; text: string } | null>(null);
  const run = async (fn: () => Promise<any>, ok: string) => {
    setMsg(null);
    try {
      await fn();
      setMsg({ type: 'success', text: ok });
    } catch (e: any) {
      setMsg({ type: 'error', text: e.message });
    }
  };
  return (
    <div className="grid max-w-xl gap-4">
      <Panel>
        <h3 className="mb-3 font-bold text-white">Movie ticket</h3>
        <input className={`${input} w-full`} placeholder="Booking reference" value={bookingRef} onChange={(e) => setBookingRef(e.target.value)} />
        <button onClick={() => run(() => staffCheckInMovie(bookingRef.trim()), `Booking ${bookingRef.trim()} checked in.`)} disabled={!bookingRef.trim()}
          className="mt-3 w-full rounded-xl bg-rose-600 py-2.5 text-sm font-bold text-white disabled:opacity-50">Check in</button>
      </Panel>
      {msg && <div><FormMessage type={msg.type}>{msg.text}</FormMessage></div>}
    </div>
  );
}

export default function AdminPage() {
  const user = useAuth((s) => s.user);
  const [tab, setTab] = useState<Tab>('Dashboard');
  if (user?.role !== 'ADMIN') return <Navigate to="/home" replace />;

  const body = () => {
    switch (tab) {
      case 'Dashboard':
        return <Dashboard />;
      case 'Movies':
        return (
          <ResourceTab noun="Movie" listUrl="movies" createUrl="/api/admin/movies"
            updateUrl={(r) => `/api/admin/movies/${r.id}`} deleteUrl={(r) => `/api/admin/movies/${r.id}`}
            columns={[
              { label: 'ID', render: (r) => r.id }, { label: 'Title', render: (r) => <strong>{r.title}</strong> },
              { label: 'Genre', render: (r) => r.genre }, { label: 'Language', render: (r) => r.language },
              { label: 'Minutes', render: (r) => r.durationMinutes }, { label: 'Status', render: (r) => <ActiveCell row={r} /> },
            ]}
            fields={[
              { key: 'title', label: 'Title', required: true }, { key: 'description', label: 'Description', type: 'textarea' },
              { key: 'genre', label: 'Genre' }, { key: 'language', label: 'Language' },
              { key: 'durationMinutes', label: 'Duration (minutes)', type: 'number' },
              { key: 'releaseDate', label: 'Release date', type: 'date' },
              { key: 'certificate', label: 'Certificate (U, UA, A)' }, { key: 'posterUrl', label: 'Poster URL' },
            ]} />
        );
      case 'Theatres':
        return (
          <ResourceTab noun="Theatre" listUrl="theatres" createUrl="/api/admin/theatres"
            updateUrl={(r) => `/api/admin/theatres/${r.id}`} deleteUrl={(r) => `/api/admin/theatres/${r.id}`}
            columns={[
              { label: 'ID', render: (r) => r.id }, { label: 'Name', render: (r) => <strong>{r.name}</strong> },
              { label: 'City', render: (r) => r.city }, { label: 'Area', render: (r) => r.area },
              { label: 'Phone', render: (r) => r.contactNumber }, { label: 'Status', render: (r) => <ActiveCell row={r} /> },
            ]}
            fields={[
              { key: 'name', label: 'Name', required: true }, { key: 'city', label: 'City', required: true },
              { key: 'area', label: 'Area' }, { key: 'address', label: 'Address' },
              { key: 'postalCode', label: 'Postal code' }, { key: 'contactNumber', label: 'Contact number' },
            ]} />
        );
      case 'Auditoriums':
        return (
          <ResourceTab noun="Auditorium" listUrl="auditoriums" createUrl="/api/admin/auditoriums"
            updateUrl={(r) => `/api/admin/auditoriums/${r.id}`} deleteUrl={(r) => `/api/admin/auditoriums/${r.id}`}
            toForm={(r) => ({ theatreId: r.theatre?.id ?? r.theatreId, name: r.name, totalSeats: r.totalSeats })}
            columns={[
              { label: 'ID', render: (r) => r.id }, { label: 'Name', render: (r) => <strong>{r.name}</strong> },
              { label: 'Theatre', render: (r) => r.theatre?.name ?? r.theatreName ?? r.theatreId },
              { label: 'Seats', render: (r) => r.totalSeats }, { label: 'Status', render: (r) => <ActiveCell row={r} /> },
            ]}
            fields={[
              { key: 'theatreId', label: 'Theatre ID', type: 'number', required: true },
              { key: 'name', label: 'Name (e.g. Screen 1)', required: true },
              { key: 'totalSeats', label: 'Total seats', type: 'number', required: true },
            ]} />
        );
      case 'Shows':
        return (
          <ResourceTab noun="Show" listUrl="shows" createUrl="/api/admin/shows"
            updateUrl={(r) => `/api/admin/shows/${r.id}`} deleteUrl={(r) => `/api/admin/shows/${r.id}`}
            toForm={(r) => ({
              movieId: r.movie?.id ?? r.movieId, auditoriumId: r.auditorium?.id ?? r.auditoriumId,
              showDate: r.showDate, startTime: String(r.startTime || '').slice(0, 5),
              endTime: String(r.endTime || '').slice(0, 5), ticketPrice: r.ticketPrice,
            })}
            columns={[
              { label: 'ID', render: (r) => r.id },
              { label: 'Movie', render: (r) => r.movie?.title ?? r.movieTitle ?? r.movieId },
              { label: 'Screen', render: (r) => r.auditorium?.name ?? r.auditoriumName ?? r.auditoriumId },
              { label: 'Date', render: (r) => r.showDate }, { label: 'Time', render: (r) => String(r.startTime || '').slice(0, 5) },
              { label: 'Price', render: (r) => money(r.ticketPrice) }, { label: 'Status', render: (r) => <ActiveCell row={r} /> },
            ]}
            fields={[
              { key: 'movieId', label: 'Movie ID', type: 'number', required: true },
              { key: 'auditoriumId', label: 'Auditorium ID', type: 'number', required: true },
              { key: 'showDate', label: 'Date', type: 'date', required: true },
              { key: 'startTime', label: 'Start time', type: 'time', required: true },
              { key: 'endTime', label: 'End time', type: 'time', required: true },
              { key: 'ticketPrice', label: 'Ticket price (₹)', type: 'number', step: '0.01', required: true },
            ]} />
        );
      case 'Coupons':
        return (
          <ResourceTab noun="Coupon" listUrl="/api/coupons" createUrl="/api/coupons"
            columns={[
              { label: 'Code', render: (r) => <strong className="font-mono">{r.code}</strong> },
              { label: 'Description', render: (r) => r.description }, { label: 'Off', render: (r) => `${r.discountPercent}%` },
              { label: 'Min', render: (r) => money(r.minimumAmount) }, { label: 'Valid until', render: (r) => fmtDate(r.validUntil) },
              { label: 'Used', render: (r) => `${r.usageCount ?? 0}/${r.usageLimit}` }, { label: 'Status', render: (r) => <ActiveCell row={r} /> },
            ]}
            extraActions={(r, reload, setMsg) =>
              r.active !== false ? (
                <button
                  onClick={async () => {
                    try {
                      await deactivateCoupon(r.id);
                      setMsg({ type: 'success', text: `${r.code} deactivated.` });
                      reload();
                    } catch (e: any) {
                      setMsg({ type: 'error', text: e.message });
                    }
                  }}
                  className="rounded-lg border border-slate-700 px-2.5 py-1 text-xs font-semibold text-slate-200 hover:text-rose-300"
                >
                  Deactivate
                </button>
              ) : null
            }
            fields={[
              { key: 'code', label: 'Code', required: true }, { key: 'description', label: 'Description', required: true },
              { key: 'discountPercent', label: 'Discount %', type: 'number', step: '0.01', required: true },
              { key: 'minimumAmount', label: 'Minimum amount (₹)', type: 'number', step: '0.01', required: true },
              { key: 'validFrom', label: 'Valid from', type: 'datetime-local', required: true },
              { key: 'validUntil', label: 'Valid until', type: 'datetime-local', required: true },
              { key: 'usageLimit', label: 'Usage limit', type: 'number', required: true },
            ]} />
        );
      case 'Bookings':
        return (
          <ResourceTab noun="Booking" listUrl="bookings"
            columns={[
              { label: 'Reference', render: (r) => <span className="font-mono text-xs">{r.bookingReference}</span> },
              { label: 'Mobile', render: (r) => r.mobileNumber }, { label: 'Movie', render: (r) => r.movieTitle },
              { label: 'Theatre', render: (r) => r.theatreName }, { label: 'Show', render: (r) => `${r.showDate} ${String(r.startTime || '').slice(0, 5)}` },
              { label: 'Seats', render: (r) => r.totalSeats }, { label: 'Amount', render: (r) => money(r.totalAmount) },
              { label: 'Status', render: (r) => <StatusPill status={r.status} /> },
            ]} />
        );
      case 'Users':
        return (
          <ResourceTab noun="User" listUrl="users"
            columns={[
              { label: 'ID', render: (r) => r.id }, { label: 'Name', render: (r) => <strong>{r.fullName}</strong> },
              { label: 'Mobile', render: (r) => r.mobileNumber }, { label: 'Role', render: (r) => r.role },
              { label: 'Joined', render: (r) => fmtDate(r.createdAt) },
            ]} />
        );
      case 'Group requests':
        return <GroupRequests />;
      case 'Intervals':
        return (
          <ResourceTab noun="Interval" listUrl="/api/interval-schedules" createUrl="/api/interval-schedules"
            columns={[
              { label: 'Show ID', render: (r) => r.showId }, { label: 'Starts after', render: (r) => `${r.intervalStartMinute} min` },
              { label: 'Length', render: (r) => `${r.intervalDurationMinutes} min` },
              { label: 'Status', render: (r) => <StatusPill status={r.enabled ? 'ACTIVE' : 'INACTIVE'} /> },
            ]}
            extraActions={(r, reload, setMsg) => (
              <button
                onClick={async () => {
                  try {
                    await setIntervalEnabled(r.showId, !r.enabled);
                    reload();
                  } catch (e: any) {
                    setMsg({ type: 'error', text: e.message });
                  }
                }}
                className="rounded-lg border border-slate-700 px-2.5 py-1 text-xs font-semibold text-slate-200"
              >
                {r.enabled ? 'Disable' : 'Enable'}
              </button>
            )}
            fields={[
              { key: 'showId', label: 'Show ID', type: 'number', required: true },
              { key: 'intervalStartMinute', label: 'Interval starts after (minutes)', type: 'number', required: true },
              { key: 'intervalDurationMinutes', label: 'Interval length (minutes)', type: 'number', required: true },
            ]} />
        );
      case 'Check-in':
        return <CheckIn />;
    }
  };

  // keep configureInterval referenced for tree-shaking-safe typing of the Intervals form
  void configureInterval;

  return (
    <PageShell wide eyebrow="ADMIN" title="Admin panel" subtitle="Manage movies, theatres, shows, coupons and requests.">
      <div className="mb-6 flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={`rounded-xl border px-3.5 py-2 text-xs font-bold ${tab === t ? 'border-rose-500/50 bg-rose-600/20 text-rose-200' : 'border-slate-800 text-slate-400 hover:text-white'}`}>
            {t}
          </button>
        ))}
      </div>
      <div key={tab}>{body()}</div>
    </PageShell>
  );
}
