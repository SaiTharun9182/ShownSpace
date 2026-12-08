import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Film, MapPinned, Ticket, X } from 'lucide-react';
import { CompanionDrawer } from '../components/companion/CompanionDrawer';
import { OriginInputModal } from '../components/companion/OriginInputModal';
import { InAppRideModal } from '../components/companion/InAppRideModal';
import { FormMessage } from '../components/auth/AuthShell';
import { MyBooking, TicketData, cancelMyBooking, fetchMyBookings, fetchTicket, resolveTheatre } from '../services/api';
import { Show } from '../types';
import { useStore } from '../store/useStore';

const EventsBookingsSection = React.lazy(() =>
  import('../modules/events/components/booking/EventsBookingsSection').then((module) => ({
    default: module.EventsBookingsSection,
  }))
);

const statusStyle: Record<string, string> = {
  CONFIRMED: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  CANCELLED: 'bg-slate-700/40 text-slate-400 border-slate-600/40',
};

export default function BookingsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') === 'events' ? 'events' : 'movies';
  const [bookings, setBookings] = useState<MyBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busyRef, setBusyRef] = useState<string | null>(null);
  const [ticket, setTicket] = useState<TicketData | null>(null);
  const { trackedShow, setTrackedShow, setSelectedTheatre, setCompanionContext, setCompanionDrawerOpen } = useStore();

  const load = useCallback(async () => {
    try {
      const data = await fetchMyBookings();
      setBookings([...data].filter((b) => b.status !== 'PENDING').sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))));
      setError(null);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleCancel = async (ref: string) => {
    if (!window.confirm('Cancel this booking? This cannot be undone.')) return;
    setBusyRef(ref);
    setNotice(null);
    setError(null);
    try {
      const result = await cancelMyBooking(ref);
      if (trackedShow?.bookingCode === ref) setTrackedShow(null); // stop following a cancelled show
      setNotice([result.message, result.refundMessage].filter(Boolean).join(' '));
      await load();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusyRef(null);
    }
  };

  const handleTicket = async (ref: string) => {
    setBusyRef(ref);
    setError(null);
    try {
      setTicket(await fetchTicket(ref));
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusyRef(null);
    }
  };

  // Open the Travel & Weather Hub for a ticket (from here, any time after booking)
  const handleHub = async (b: MyBooking) => {
    setBusyRef(b.bookingReference);
    setError(null);
    try {
      const theatre = await resolveTheatre({ id: b.theatreId, name: b.theatreName });
      const show: Show = {
        id: b.showId ?? 0,
        movieId: 0,
        movieTitle: b.movieTitle,
        theatreId: theatre.id,
        theatreName: theatre.name,
        theatreAddress: theatre.address,
        theatreLatitude: theatre.latitude,
        theatreLongitude: theatre.longitude,
        showDate: b.showDate,
        showTime: String(b.startTime).slice(0, 5),
        screenName: b.screenName ?? '',
        format: '2D',
        basePrice: 0,
        totalSeats: 0,
        availableSeats: 0,
        statusCategory: 'AVAILABLE',
      };
      setSelectedTheatre(theatre);
      setCompanionContext({ show, fromBooking: true });
      setCompanionDrawerOpen(true);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusyRef(null);
    }
  };

  const seatsText = (b: MyBooking) => (Array.isArray(b.seats) ? b.seats.join(', ') : b.seats || `${b.totalSeats} seat(s)`);
  const selectTab = (tab: 'movies' | 'events') => {
    setSearchParams(tab === 'events' ? { tab: 'events' } : {}, { replace: true });
  };

  return (
    <div className="min-h-screen bg-background text-brandText">
      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
        <h1 className="text-2xl font-extrabold text-white mb-1">My Bookings</h1>
        <p className="text-xs text-slate-400 mb-6">View and manage your movie and event tickets.</p>

        <div role="tablist" aria-label="Ticket type" className="mb-6 flex w-fit gap-2 rounded-xl border border-slate-800 bg-slate-900/70 p-1">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'movies'}
            onClick={() => selectTab('movies')}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-bold transition ${
              activeTab === 'movies' ? 'bg-[#f4c86d] text-slate-950' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Film className="h-4 w-4" />
            Movie Tickets
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'events'}
            onClick={() => selectTab('events')}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-bold transition ${
              activeTab === 'events' ? 'bg-[#f4c86d] text-slate-950' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Ticket className="h-4 w-4" />
            Event Tickets
          </button>
        </div>

        {activeTab === 'movies' ? (
          <>
            <div className="space-y-3 mb-4">
              {error && <FormMessage type="error">{error}</FormMessage>}
              {notice && <FormMessage type="success">{notice}</FormMessage>}
            </div>

            {loading && <p className="text-sm text-slate-500">Loading movie bookings...</p>}

            {!loading && !error && bookings.length === 0 && (
              <div className="text-center py-16 bg-slate-900/40 rounded-3xl border border-slate-800/80">
                <Film className="w-12 h-12 text-slate-600 mx-auto mb-3" />
                <h3 className="text-lg font-bold text-slate-300">No movie bookings yet</h3>
                <p className="text-xs text-slate-500 mt-1">Your movie tickets will appear here after booking.</p>
              </div>
            )}

            <div className="space-y-4">
              {bookings.map((b) => (
            <article key={b.bookingReference} className="p-5 bg-slate-900/80 border border-slate-800 rounded-2xl">
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <div>
                  <h2 className="text-lg font-extrabold text-white">{b.movieTitle}</h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {b.showDate} at {String(b.startTime).slice(0, 5)} · Seats: {seatsText(b)}
                  </p>
                </div>
                <span
                  className={`text-[10px] px-2.5 py-1 rounded-full font-bold uppercase tracking-wider border ${
                    statusStyle[b.status] || 'bg-slate-800 text-slate-300 border-slate-700'
                  }`}
                >
                  {b.status}
                </span>
              </div>

              <div className="flex items-center justify-between gap-3 flex-wrap mt-4">
                <div className="text-xs text-slate-400">
                  <span className="font-mono text-slate-300">{b.bookingReference}</span>
                  <span className="mx-2">·</span>
                  <span className="font-bold text-white">₹{Number(b.totalAmount).toFixed(2)}</span>
                </div>
                <div className="flex items-center gap-2">
                  {b.status === 'CONFIRMED' && (
                    <button
                      onClick={() => handleTicket(b.bookingReference)}
                      disabled={busyRef === b.bookingReference}
                      className="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-100 disabled:opacity-60"
                    >
                      View ticket
                    </button>
                  )}
                  {b.status === 'CONFIRMED' && (
                    <button
                      onClick={() => handleHub(b)}
                      disabled={busyRef === b.bookingReference}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-cyan-950/50 hover:bg-cyan-900/60 border border-cyan-800/60 text-xs font-bold text-cyan-300 disabled:opacity-60"
                    >
                      <MapPinned className="w-3.5 h-3.5" />
                      Travel &amp; Weather Hub
                    </button>
                  )}
                  {b.cancellationAllowed && b.status === 'CONFIRMED' && (
                    <button
                      onClick={() => handleCancel(b.bookingReference)}
                      disabled={busyRef === b.bookingReference}
                      className="px-3.5 py-1.5 rounded-lg bg-rose-950/50 hover:bg-rose-900/60 border border-rose-800/60 text-xs font-bold text-rose-300 disabled:opacity-60"
                    >
                      Cancel booking
                    </button>
                  )}
                </div>
              </div>
            </article>
              ))}
            </div>
          </>
        ) : (
          <React.Suspense fallback={<p className="py-12 text-center text-sm text-slate-400">Loading event bookings...</p>}>
            <EventsBookingsSection />
          </React.Suspense>
        )}
      </main>

      <CompanionDrawer />
      <OriginInputModal />
      <InAppRideModal />

      {ticket && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
          <div className="relative w-full max-w-sm bg-slate-900 border border-slate-800 rounded-3xl p-6 text-center">
            <button
              onClick={() => setTicket(null)}
              className="absolute top-4 right-4 p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800"
              aria-label="Close ticket"
            >
              <X className="w-5 h-5" />
            </button>
            <h2 className="text-lg font-extrabold text-white">{ticket.movieTitle}</h2>
            <p className="text-xs text-slate-400 mb-4">
              {ticket.showDate} at {String(ticket.startTime).slice(0, 5)}
            </p>
            {ticket.qrCodeBase64 ? (
              <img
                src={`data:image/png;base64,${ticket.qrCodeBase64}`}
                alt="Ticket QR code"
                className="w-52 h-52 mx-auto bg-white p-2 rounded-xl"
              />
            ) : (
              <p className="text-xs text-slate-500">No QR code available for this ticket.</p>
            )}
            <p className="font-mono text-xs text-slate-300 mt-4">{ticket.bookingReference}</p>
            <p className="text-[11px] text-slate-500 mt-1">Show this QR code at the cinema entrance.</p>
          </div>
        </div>
      )}
    </div>
  );
}
