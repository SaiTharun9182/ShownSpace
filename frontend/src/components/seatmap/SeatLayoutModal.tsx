import React, { useEffect, useMemo, useState } from 'react';
import { useStore } from '../../store/useStore';
import { fetchSeatLayout } from '../../services/api';
import { Seat, SeatLayout } from '../../types';
import { SeatLegend } from './SeatLegend';
import {
  Armchair,
  DoorOpen,
  ArrowLeft,
  ArrowRight,
  Check,
  Clock3,
  Compass,
  Footprints,
  MapPin,
  Monitor,
  ShieldCheck,
  Ticket,
} from 'lucide-react';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { IntervalBadge } from '../showtimes/IntervalBadge';
import { Skeleton } from '../ui/Skeleton';

const BOOKING_STEPS = ['Movie', 'Theatre & Show', 'Seats', 'Payment', 'Ticket'];
type AuditoriumState =
  | 'STARTING_SOON'
  | 'PLAYING'
  | 'INTERVAL'
  | 'RESUMING_SOON'
  | 'PLAYING_AFTER_INTERVAL'
  | 'COMPLETED';

const SIMULATED_STATES: { state: AuditoriumState; label: string }[] = [
  { state: 'STARTING_SOON', label: '🎬 10m Before' },
  { state: 'PLAYING', label: '🎥 Movie Playing' },
  { state: 'INTERVAL', label: '⏸️ Interval' },
  { state: 'RESUMING_SOON', label: '⏰ 2m to Resume' },
  { state: 'PLAYING_AFTER_INTERVAL', label: '▶️ Resumed' },
  { state: 'COMPLETED', label: '🏁 Movie Ended' },
];

const ExitRouteLane: React.FC<{ side: 'left' | 'right' }> = ({ side }) => (
  <aside
    aria-label={`${side === 'left' ? 'Left' : 'Right'} emergency exit route to washroom`}
    className="relative min-h-[440px] self-stretch"
  >
    <svg
      aria-hidden="true"
      viewBox="0 0 64 100"
      preserveAspectRatio="none"
      className="absolute inset-0 h-full w-full overflow-visible"
    >
      <path
        d="M32 76 V13"
        fill="none"
        stroke="#f4c86d"
        strokeWidth="2"
        strokeDasharray="3 2"
        vectorEffect="non-scaling-stroke"
      />
      <path d="m28 18 4-5 4 5" fill="none" stroke="#f4c86d" strokeWidth="2" vectorEffect="non-scaling-stroke" />
    </svg>

    <div className="absolute left-1/2 top-0 z-10 flex -translate-x-1/2 flex-col items-center gap-1 rounded-lg border border-[#f4c86d]/35 bg-[#0f1117] px-1.5 py-2 text-center shadow-lg">
      <span className="flex h-7 w-7 items-center justify-center rounded-full border border-[#f4c86d]/50 bg-[#1a1d24] text-[10px] font-black text-[#f7d98a]">WC</span>
      <span className="text-[8px] font-extrabold uppercase leading-tight tracking-wide text-[#f7d98a]">Washroom</span>
    </div>

    <div className="absolute left-1/2 top-[68%] z-10 flex -translate-x-1/2 flex-col items-center gap-1 rounded-lg border border-[#f4c86d]/35 bg-[#0f1117] px-1.5 py-2 text-center shadow-lg">
      <DoorOpen className="h-5 w-5 text-[#f7d98a]" />
      <span className="text-[9px] font-black uppercase leading-tight tracking-wide text-[#f7d98a]">Exit</span>
      <span className="text-[7px] font-bold uppercase leading-tight tracking-wide text-[#d9c09d]">Emergency</span>
    </div>

    <Footprints
      aria-hidden="true"
      className={`absolute top-[43%] z-10 h-3.5 w-3.5 rounded-full bg-slate-900 text-[#f7d98a] ${
        side === 'left' ? 'right-0' : 'left-0'
      }`}
    />
  </aside>
);

const formatShowDate = (date: string) =>
  new Date(`${date}T00:00:00`).toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

const formatClockTime = (date: Date) =>
  date.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });

const formatShowTime = (time: string) => {
  const [hours, minutes] = time.split(':').map(Number);
  if (Number.isNaN(hours) || Number.isNaN(minutes)) return time;
  return new Date(2000, 0, 1, hours, minutes).toLocaleTimeString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
};

const getSchedule = (showDate: string, showTime: string, runtimeMinutes: number) => {
  const [hours, minutes] = showTime.split(':').map(Number);
  const start = new Date(`${showDate}T00:00:00`);
  start.setHours(hours, minutes, 0, 0);
  const breakStart = new Date(start.getTime() + runtimeMinutes * 30_000);
  const breakEnd = new Date(breakStart.getTime() + 15 * 60_000);
  const end = new Date(breakEnd.getTime() + runtimeMinutes * 30_000);
  return { start, breakStart, breakEnd, end };
};

const getLiveAuditoriumStatus = (
  now: Date,
  schedule: ReturnType<typeof getSchedule>,
): AuditoriumState => {
  if (now < schedule.start) return 'STARTING_SOON';
  if (now < schedule.breakStart) return 'PLAYING';
  if (now < schedule.breakEnd) return 'INTERVAL';
  if (now < schedule.end) return 'PLAYING_AFTER_INTERVAL';
  return 'COMPLETED';
};

const getStatusPresentation = (state: AuditoriumState) => {
  switch (state) {
    case 'PLAYING':
    case 'PLAYING_AFTER_INTERVAL':
      return { icon: '🎥', label: 'Now Playing', color: 'emerald' as const, running: true };
    case 'INTERVAL':
      return { icon: '⏸️', label: 'Interval / Break', color: 'amber' as const, running: false };
    case 'RESUMING_SOON':
      return { icon: '⏰', label: 'Resuming in 2 Mins', color: 'amber' as const, running: false };
    case 'COMPLETED':
      return { icon: '🏁', label: 'Movie Ended', color: 'slate' as const, running: false };
    default:
      return { icon: '🎬', label: 'Movie Starting Soon', color: 'cyan' as const, running: false };
  }
};

const AuditoriumStatus: React.FC<{
  movieTitle: string;
  showDate: string;
  showTime: string;
  runtimeMinutes: number;
}> = ({ movieTitle, showDate, showTime, runtimeMinutes }) => {
  const schedule = useMemo(
    () => getSchedule(showDate, showTime, runtimeMinutes),
    [showDate, showTime, runtimeMinutes],
  );
  const [now, setNow] = useState(() => new Date());
  const [simulatedState, setSimulatedState] = useState<AuditoriumState | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const liveState = getLiveAuditoriumStatus(now, schedule);
  const state = simulatedState ?? liveState;
  const presentation = getStatusPresentation(state);
  const duration = schedule.end.getTime() - schedule.start.getTime();
  const breakLeft = ((schedule.breakStart.getTime() - schedule.start.getTime()) / duration) * 100;
  const breakWidth = ((schedule.breakEnd.getTime() - schedule.breakStart.getTime()) / duration) * 100;

  let progress = 0;
  let remainingText: string;
  const stateProgress: Record<AuditoriumState, number> = {
    STARTING_SOON: 0,
    PLAYING: 35,
    INTERVAL: 50,
    RESUMING_SOON: 52,
    PLAYING_AFTER_INTERVAL: 75,
    COMPLETED: 100,
  };
  if (simulatedState) {
    progress = stateProgress[simulatedState];
    remainingText = {
      STARTING_SOON: 'Show starts in 10 minutes',
      PLAYING: '65% remaining',
      INTERVAL: 'Break underway · 10m remaining',
      RESUMING_SOON: 'Break ends in 2 minutes',
      PLAYING_AFTER_INTERVAL: '25% remaining',
      COMPLETED: 'Hope you enjoyed the movie! 🍿🎬',
    }[simulatedState];
  } else if (state === 'STARTING_SOON') {
    remainingText = `Show starts in ${Math.max(0, Math.ceil((schedule.start.getTime() - now.getTime()) / 60_000))} minutes`;
  } else if (state === 'INTERVAL') {
    remainingText = `Break underway · ${Math.max(0, Math.ceil((schedule.breakEnd.getTime() - now.getTime()) / 60_000))}m remaining`;
    progress = 50;
  } else if (state === 'COMPLETED') {
    remainingText = 'Hope you enjoyed the movie! 🍿🎬';
    progress = 100;
  } else {
    progress = stateProgress[state];
    remainingText = `${Math.max(0, 100 - progress)}% remaining`;
  }

  return (
    <section className="cb-auditorium-card mb-6">
      <div className="cb-projector-header">
        <div className="cb-projector-status-unit">
          <div className={`cb-projector-machine${presentation.running ? ' running' : ''}`} aria-label={presentation.running ? 'Projector running' : 'Projector stopped'}>
            <div className="cb-film-reel cb-top-reel">
              <span className="cb-reel-spoke" />
              <span className="cb-reel-spoke" />
              <span className="cb-reel-spoke" />
              <span className="cb-reel-center" />
            </div>
            <div className="cb-projector-body">
              <div className="cb-projector-lens" />
              <div className="cb-projector-light-beam" />
            </div>
            <div className="cb-film-reel cb-bottom-reel">
              <span className="cb-reel-spoke" />
              <span className="cb-reel-spoke" />
              <span className="cb-reel-spoke" />
              <span className="cb-reel-center" />
            </div>
          </div>
          <div>
            <span className="cb-auditorium-eyebrow">AUDITORIUM STATUS</span>
            <div className={`cb-auditorium-status ${presentation.color}`}>
              <span>{presentation.icon}</span>
              <span>{presentation.label}</span>
            </div>
            <p className="mt-2 text-xs text-slate-400">{movieTitle} · {runtimeMinutes} min</p>
          </div>
        </div>
        <div className="cb-auditorium-clock">
          <span>Auditorium Clock</span>
          <strong>{formatClockTime(now)}</strong>
        </div>
      </div>

      <div className="cb-movie-timeline">
        <div className="cb-timeline-labels">
          {[
            ['Movie Start', schedule.start],
            ['Interval Start', schedule.breakStart],
            ['Interval End', schedule.breakEnd],
            ['Movie End', schedule.end],
          ].map(([label, time]) => (
            <div key={label as string}><span>{label as string}</span><strong>{formatShowTime((time as Date).toTimeString().slice(0, 5))}</strong></div>
          ))}
        </div>
        <div className="cb-timeline">
          <div className="cb-timeline-track">
            <div className="cb-timeline-progress" style={{ width: `${progress}%` }} />
            <div className="cb-break-zone" style={{ left: `${breakLeft}%`, width: `${breakWidth}%` }}>
              <span>INTERVAL</span>
            </div>
            <div className="cb-timeline-marker" style={{ left: `${progress}%` }} />
          </div>
        </div>
        <div className="cb-timeline-events">
          <span>🎬 START</span><span>⏸️ INTERVAL</span><span>▶️ RESUME</span><span>🏁 END</span>
        </div>
        <div className="cb-timeline-details">
          <strong>{progress}%</strong><span>completed</span><span>{remainingText}</span>
        </div>
      </div>

      <div className="cb-cinema-simulation">
        <span className="cb-simulation-label">⚡ Test Cinema States:</span>
        <div className="cb-simulation-buttons">
          {SIMULATED_STATES.map(({ state: nextState, label }) => (
            <button
              key={nextState}
              type="button"
              aria-pressed={simulatedState === nextState}
              onClick={() => setSimulatedState(nextState)}
              className={`cb-sim-button${simulatedState === nextState ? ' active' : ''}`}
            >
              {label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setSimulatedState(null)}
            className="cb-sim-button reset"
          >
            ⏱️ Live Clock
          </button>
        </div>
      </div>
    </section>
  );
};

export const SeatLayoutModal: React.FC = () => {
  const {
    selectedShow,
    setSelectedShow,
    selectedMovie,
    seatLayout,
    setSeatLayout,
    selectedSeats,
    toggleSeatSelection,
    clearSeatSelection,
    setIsCheckoutOpen,
    setCompanionDrawerOpen,
  } = useStore();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!selectedShow) return;

    let isMounted = true;
    setLoading(true);
    setError(null);
    clearSeatSelection();

    fetchSeatLayout(selectedShow.id)
      .then((layout) => {
        if (isMounted) {
          setSeatLayout(layout);
          setLoading(false);
        }
      })
      .catch((err: Error) => {
        if (isMounted) {
          setError(err.message || 'Failed to load cinema layout');
          setLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [selectedShow, clearSeatSelection, setSeatLayout]);

  const rowsMap = useMemo(() => {
    const map: Record<string, Seat[]> = {};
    seatLayout?.seats.forEach((seat) => {
      if (!map[seat.rowName]) map[seat.rowName] = [];
      map[seat.rowName].push(seat);
    });
    Object.values(map).forEach((seats) => seats.sort((a, b) => a.seatIndex - b.seatIndex));
    return map;
  }, [seatLayout]);

  const selectedTotal = useMemo(() => {
    if (!seatLayout) return 0;
    return selectedSeats.reduce((total, seatNumber) => {
      const seat = seatLayout.seats.find((item) => item.seatNumber === seatNumber);
      return total + (seat?.price ?? 0);
    }, 0);
  }, [selectedSeats, seatLayout]);

  const availableSeatCount = seatLayout?.seats.filter((seat) => seat.status !== 'SOLD').length ?? 0;
  const runtimeMinutes = selectedMovie?.durationMinutes ?? 150;

  const rowTierTitle = (row: string, seats: Seat[]) => {
    const tier = seats[0]?.tier;
    const title =
      tier === 'RECLINER'
        ? 'Recliner'
        : tier === 'PRIME'
        ? 'Prime'
        : 'Classic';
    const price = seats[0]?.price;
    return `${title} · ₹${price ?? 0}`;
  };

  const rowsByTier = useMemo(() => {
    const groups: { tier: string; label: string; rows: string[] }[] = [];
    Object.keys(rowsMap).forEach((row) => {
      const tier = rowsMap[row][0]?.tier ?? 'CLASSIC';
      const lastGroup = groups[groups.length - 1];
      if (lastGroup?.tier === tier) {
        lastGroup.rows.push(row);
      } else {
        groups.push({
          tier,
          label: rowTierTitle(row, rowsMap[row]),
          rows: [row],
        });
      }
    });
    return groups;
  }, [rowsMap]);

  const selectedSeatHint = useMemo(() => {
    if (selectedSeats.length === 0) return 'Choose a seat to see its row and aisle position.';
    const chosen = selectedSeats
      .map((seatNumber) => seatLayout?.seats.find((seat) => seat.seatNumber === seatNumber))
      .filter((seat): seat is Seat => Boolean(seat));
    if (chosen.length === 0) return 'Your selected seats will appear here.';

    const rows = [...new Set(chosen.map((seat) => seat.rowName))].join(', ');
    const aisleSide = chosen.map((seat) => `${seat.seatNumber} (${seat.seatIndex <= 5 ? 'left' : 'right'} block)`);
    return `Row ${rows} · ${aisleSide.join(', ')}`;
  }, [selectedSeats, seatLayout]);

  const retrySeatLayout = async () => {
    if (!selectedShow) return;
    setLoading(true);
    setError(null);
    try {
      setSeatLayout(await fetchSeatLayout(selectedShow.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load cinema layout');
    } finally {
      setLoading(false);
    }
  };

  if (!selectedShow) return null;

  const movieTitle = seatLayout?.movieTitle || selectedMovie?.title || selectedShow.movieTitle;
  const showTime = formatShowTime(selectedShow.showTime);
  const showDate = formatShowDate(selectedShow.showDate);

  return (
    <div className="fixed inset-0 z-40 overflow-y-auto bg-[#090b11] text-slate-100">
      <header className="sticky top-0 z-20 border-b border-[#f4c86d]/20 bg-[#120d13]/95 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
          <button
            onClick={() => setSelectedShow(null)}
            className="inline-flex w-fit items-center gap-2 rounded-xl border border-[#f4c86d]/25 bg-[#171a22] px-4 py-2.5 text-xs font-bold text-[#f5ead9] transition hover:border-[#f4c86d]/50 hover:bg-[#201d1d]"
          >
            <ArrowLeft className="h-4 w-4 text-[#f7d98a]" />
            Change Showtime / Theatre
          </button>

          <div className="min-w-0 flex-1 lg:px-8">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-extrabold text-white sm:text-2xl">{movieTitle}</h1>
              <Badge variant="primary" size="sm">{selectedShow.format}</Badge>
              <Badge variant="outline" size="sm" className="text-[#f5ead9] border-[#f4c86d]/25">
                {selectedShow.screenName}
              </Badge>
            </div>
            <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3 text-[#f7d98a]" />{selectedShow.theatreName}</span>
              <span className="hidden sm:inline">•</span>
              <span>{showDate}</span>
              <span className="hidden sm:inline">•</span>
              <span>{showTime}</span>
            </p>
            <div className="mt-2"><IntervalBadge showId={selectedShow.id} showTime={selectedShow.showTime} /></div>
          </div>

          <button
            onClick={() => setCompanionDrawerOpen(true)}
            className="inline-flex w-fit items-center gap-2 rounded-xl border border-[#f4c86d]/25 bg-[#f4c86d]/10 px-3.5 py-2.5 text-xs font-bold text-[#f7d98a] transition hover:bg-[#f4c86d]/20"
          >
            <Compass className="h-4 w-4 text-[#f7d98a]" />
            Travel Companion
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 pb-28 pt-6 sm:px-6 lg:px-8 lg:pb-12">
        <nav aria-label="Booking progress" className="mb-6 overflow-x-auto rounded-2xl border border-[#f4c86d]/20 bg-[#13161d]/90 px-4 py-4">
          <ol className="mx-auto flex min-w-[540px] max-w-4xl items-center justify-between">
            {BOOKING_STEPS.map((step, index) => {
              const isComplete = index < 2;
              const isCurrent = index === 2;
              return (
                <React.Fragment key={step}>
                  <li className="flex items-center gap-2">
                    <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-xs font-extrabold ${
                      isComplete
                        ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300'
                        : isCurrent
                        ? 'border-[#f4c86d] bg-[#f4c86d] text-[#1a0d0d] shadow-lg shadow-[#f4c86d]/20'
                        : 'border-[#f4c86d]/20 bg-[#0f1117] text-slate-500'
                    }`}>
                      {isComplete ? <Check className="h-4 w-4" /> : index + 1}
                    </span>
                    <span className={`whitespace-nowrap text-xs font-bold ${isCurrent ? 'text-[#f7d98a]' : isComplete ? 'text-slate-300' : 'text-slate-500'}`}>
                      {step}
                    </span>
                  </li>
                  {index < BOOKING_STEPS.length - 1 && (
                    <li aria-hidden="true" className={`mx-3 h-px min-w-5 flex-1 ${index < 2 ? 'bg-emerald-700' : 'bg-[#f4c86d]/20'}`} />
                  )}
                </React.Fragment>
              );
            })}
          </ol>
        </nav>

        <AuditoriumStatus
          movieTitle={movieTitle}
          showDate={selectedShow.showDate}
          showTime={selectedShow.showTime}
          runtimeMinutes={runtimeMinutes}
        />

        <div className="mb-5 grid gap-3 sm:grid-cols-3">
          <div className="flex items-center gap-3 rounded-2xl border border-[#f4c86d]/20 bg-[#12161d]/80 p-4">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#f4c86d]/10 text-[#f7d98a]"><Ticket className="h-5 w-5" /></span>
            <div><p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Selected show</p><p className="mt-1 text-xs font-bold text-slate-100">{showTime} · {selectedShow.format}</p></div>
          </div>
          <div className="flex items-center gap-3 rounded-2xl border border-[#f4c86d]/20 bg-[#12161d]/80 p-4">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#7ad8ff]/10 text-[#7ad8ff]"><Monitor className="h-5 w-5" /></span>
            <div><p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Auditorium</p><p className="mt-1 text-xs font-bold text-slate-100">{selectedShow.screenName}</p></div>
          </div>
          <div className="flex items-center gap-3 rounded-2xl border border-[#f4c86d]/20 bg-[#12161d]/80 p-4">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-950/70 text-emerald-300"><Clock3 className="h-5 w-5" /></span>
            <div><p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Seats available</p><p className="mt-1 text-xs font-bold text-slate-100">{loading ? 'Loading…' : availableSeatCount}</p></div>
          </div>
        </div>

        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_330px]">
          <section className="min-w-0 rounded-3xl border border-[#f4c86d]/20 bg-[#111620]/80 p-4 shadow-2xl sm:p-6">
            <div className="mb-5 flex flex-col gap-4 border-b border-[#f4c86d]/20 pb-5 xl:flex-row xl:items-end xl:justify-between">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#f7d98a]">Seat selection</span>
                <h2 className="mt-1 text-xl font-extrabold text-white sm:text-2xl">Choose your seats</h2>
                <p className="mt-1 text-xs text-slate-400">Select up to 10 seats. Prices depend on the seating tier.</p>
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] text-slate-400">
                <SeatLegend />
              </div>
            </div>

            {loading && (
              <div className="space-y-4 py-8">
                <Skeleton className="mx-auto h-8 w-3/4 rounded-full" />
                <Skeleton className="mx-auto h-64 w-full max-w-2xl rounded-2xl" />
              </div>
            )}

            {error && (
              <div role="alert" className="rounded-2xl border border-rose-800/60 bg-rose-950/30 p-6 text-center">
                <p className="text-sm font-semibold text-rose-200">{error}</p>
                <Button className="mt-4" size="sm" onClick={retrySeatLayout}>Retry loading seats</Button>
              </div>
            )}

            {!loading && !error && seatLayout && (
              <>
                <div className="mb-9 mt-3 text-center">
                  <div className="relative mx-auto h-8 max-w-2xl">
                    <div className="absolute inset-x-[8%] top-1 h-1 rounded-full bg-gradient-to-r from-transparent via-[#f4c86d] to-transparent shadow-[0_0_28px_rgba(244,200,109,0.45)]" />
                    <div className="absolute inset-x-[12%] top-2 h-6 bg-gradient-to-b from-[#f4c86d]/20 to-transparent blur-md" />
                  </div>
                  <span className="inline-flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[0.25em] text-[#f7d98a]">
                    <Monitor className="h-3.5 w-3.5" /> Screen this way
                  </span>
                </div>

                <div className="mx-auto max-w-5xl overflow-x-auto pb-2">
                  <div className="grid min-w-[640px] grid-cols-[64px_minmax(0,1fr)_64px] items-stretch gap-2 sm:grid-cols-[76px_minmax(0,1fr)_76px]">
                    <ExitRouteLane side="left" />
                    <div className="space-y-5">
                      {rowsByTier.map((group, groupIndex) => (
                        <React.Fragment key={group.tier}>
                          {groupIndex > 0 && (
                            <div className="flex items-center gap-3 py-1">
                              <div className="h-px flex-1 bg-[#f4c86d]/20" />
                              <span className="rounded border border-dashed border-[#f4c86d]/25 bg-[#0f1117] px-3 py-1 text-[9px] font-extrabold uppercase tracking-widest text-[#d7c6a6]">Auditorium aisle</span>
                              <div className="h-px flex-1 bg-[#f4c86d]/20" />
                            </div>
                          )}
                          <div className="space-y-3">
                            <div className="flex items-center justify-center gap-2 border-b border-[#f4c86d]/20 pb-2">
                              <Armchair className="h-3.5 w-3.5 text-[#f7d98a]" />
                              <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#d7c6a6]">{group.label}</span>
                            </div>
                            {group.rows.map((rowName) => {
                              const seats = rowsMap[rowName];
                              const aisleIndex = Math.ceil(seats.length / 2);
                              return (
                                <div key={rowName} className="flex items-center justify-center gap-2 sm:gap-3">
                                  <span className="w-5 text-center text-[10px] font-extrabold text-slate-500">{rowName}</span>
                                  <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
                                    {seats.map((seat, seatIndex) => {
                                      const isSold = seat.status === 'SOLD';
                                      const isSelected = selectedSeats.includes(seat.seatNumber);
                                      return (
                                        <React.Fragment key={seat.seatNumber}>
                                          {seatIndex === aisleIndex && <span aria-hidden="true" className="mx-1 w-3 sm:mx-2 sm:w-5" />}
                                          <button
                                            type="button"
                                            disabled={isSold}
                                            aria-pressed={isSelected}
                                            aria-label={`${seat.seatNumber}, ${seat.tier}, ₹${seat.price}, ${isSold ? 'sold' : isSelected ? 'selected' : 'available'}`}
                                            onClick={() => toggleSeatSelection(seat.seatNumber)}
                                            className={`flex h-8 w-8 items-center justify-center rounded-md border text-[10px] font-bold transition-all duration-150 sm:h-9 sm:w-9 ${
                                              isSold
                                                ? 'cursor-not-allowed border-[#f4c86d]/10 bg-[#1a1d24] text-slate-700 opacity-50'
                                                : isSelected
                                                ? 'z-10 scale-110 border-[#f7d98a] bg-[#f4c86d] text-[#1a0d0d] shadow-[0_0_14px_rgba(244,200,109,0.45)]'
                                                : 'border-[#f4c86d]/20 bg-[#171d26] text-[#f5ead9] hover:scale-105 hover:border-[#f7d98a] hover:bg-[#f4c86d]/10 hover:text-white'
                                            }`}
                                            title={`${seat.seatNumber} · ${seat.tier} · ₹${seat.price}`}
                                          >
                                            {seat.seatIndex}
                                          </button>
                                        </React.Fragment>
                                      );
                                    })}
                                  </div>
                                  <span className="w-5 text-center text-[10px] font-extrabold text-slate-500">{rowName}</span>
                                </div>
                              );
                            })}
                          </div>
                        </React.Fragment>
                      ))}
                    </div>
                    <ExitRouteLane side="right" />
                  </div>
                </div>

                <div className="mt-7 flex items-start gap-3 rounded-xl border border-[#f4c86d]/20 bg-[#0f1117]/80 p-3 text-xs text-[#f5ead9]">
                  <span className="mt-0.5 text-base">💡</span>
                  <div>
                    <p className="font-bold text-white">Seat wayfinding</p>
                    <p className="mt-1 leading-relaxed text-slate-400">{selectedSeatHint}</p>
                    <p className="mt-1 text-[10px] text-slate-500">Aisle access is between the left and right seat blocks.</p>
                  </div>
                </div>
              </>
            )}
          </section>

          <aside className="space-y-4 lg:sticky lg:top-24">
            <section className="rounded-3xl border border-[#f4c86d]/20 bg-[#111620]/80 p-5 shadow-xl">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#f7d98a]">Your booking</span>
                  <h2 className="mt-1 text-lg font-extrabold text-white">Order summary</h2>
                </div>
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#f4c86d]/10 text-[#f7d98a]"><Ticket className="h-5 w-5" /></span>
              </div>

              <div className="space-y-3 border-b border-dashed border-[#f4c86d]/20 pb-4 text-xs">
                <div><span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-500">Movie</span><strong className="mt-1 block text-sm text-white">{movieTitle}</strong></div>
                <div><span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-500">Cinema</span><strong className="mt-1 block text-slate-200">{selectedShow.theatreName}</strong></div>
                <div className="grid grid-cols-2 gap-3">
                  <div><span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-500">Date</span><strong className="mt-1 block text-slate-200">{showDate}</strong></div>
                  <div><span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-500">Showtime</span><strong className="mt-1 block text-slate-200">{showTime}</strong></div>
                </div>
                <div><span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-500">Format / Screen</span><strong className="mt-1 block text-slate-200">{selectedShow.format} · {selectedShow.screenName}</strong></div>
              </div>

              <div className="space-y-3 py-4 text-xs">
                <div className="flex items-start justify-between gap-3">
                  <span className="font-semibold text-slate-400">Selected seats ({selectedSeats.length})</span>
                  <span className="max-w-[60%] text-right font-bold text-[#f7d98a]">{selectedSeats.length ? selectedSeats.join(', ') : 'None yet'}</span>
                </div>
                <div className="flex items-center justify-between text-slate-400">
                  <span>Ticket price</span><span className="font-semibold text-slate-200">₹{selectedTotal.toFixed(2)}</span>
                </div>
                <div className="flex items-center justify-between text-slate-400">
                  <span>Convenience fee</span><span className="font-semibold text-slate-200">₹{(selectedSeats.length * 32.5).toFixed(2)}</span>
                </div>
              </div>

              <div className="flex items-end justify-between border-t border-[#f4c86d]/20 pt-4">
                <div><span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">Total payable</span><span className="mt-1 block text-2xl font-black text-white">₹{(selectedTotal + selectedSeats.length * 32.5).toFixed(2)}</span></div>
                <Badge variant="outline" className="border-emerald-800/70 text-emerald-300"><ShieldCheck className="mr-1 h-3 w-3" />Secure</Badge>
              </div>

              <Button
                size="lg"
                disabled={loading || Boolean(error) || selectedSeats.length === 0}
                onClick={() => setIsCheckoutOpen(true)}
                className="mt-5 w-full"
              >
                Continue to Payment <ArrowRight className="h-4 w-4" />
              </Button>
              <p className="mt-3 text-center text-[10px] leading-relaxed text-slate-500">Seat selection is confirmed after completing checkout.</p>
            </section>

            <div className="rounded-2xl border border-[#f4c86d]/20 bg-gradient-to-r from-[#1b1b2f]/70 to-[#111620] p-4">
              <div className="flex items-center gap-2 text-xs font-bold text-[#f7d98a]"><Compass className="h-4 w-4 text-[#f7d98a]" /> Plan your trip to the cinema</div>
              <p className="mt-2 text-[11px] leading-relaxed text-slate-400">Check the route, travel time, and showtime weather without leaving the booking flow.</p>
              <button onClick={() => setCompanionDrawerOpen(true)} className="mt-3 text-[11px] font-bold text-[#ffd892] hover:text-[#fff0ca]">Open Travel Companion <ArrowRight className="ml-1 inline h-3 w-3" /></button>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
};
