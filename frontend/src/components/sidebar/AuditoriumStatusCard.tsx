import React, { useEffect, useMemo, useState } from 'react';
import {
  Projector,
  Clapperboard,
  Pause,
  Play,
  Flag,
  Zap,
  AlarmClock,
  Clock,
  Popcorn,
  X,
  MapPin,
  Ticket,
  CalendarClock,
} from 'lucide-react';
import { TrackedShow } from '../../types';
import {
  CinemaPhase,
  DEMO_STATES,
  DemoStateKey,
  buildTimeline,
  formatClock,
  formatCountdown,
  getPhase,
  percentComplete,
} from '../../utils/auditoriumClock';

interface Props {
  show: TrackedShow;
  onDismiss: () => void;
}

const PHASE_UI: Record<CinemaPhase, { label: string; pill: string; dot: string }> = {
  upcoming: { label: 'Booking Confirmed', pill: 'bg-sky-500/10 border-sky-500/40 text-sky-300', dot: 'bg-sky-400' },
  soon: { label: 'Starting Soon', pill: 'bg-amber-500/10 border-amber-500/40 text-amber-300', dot: 'bg-amber-400' },
  playing: { label: 'Now Playing', pill: 'bg-emerald-500/10 border-emerald-500/40 text-emerald-300', dot: 'bg-emerald-400' },
  interval: { label: 'Interval', pill: 'bg-amber-500/10 border-amber-500/40 text-amber-300', dot: 'bg-amber-400' },
  resuming: { label: 'Resuming Soon', pill: 'bg-orange-500/10 border-orange-500/40 text-orange-300', dot: 'bg-orange-400' },
  resumed: { label: 'Movie Resumed', pill: 'bg-emerald-500/10 border-emerald-500/40 text-emerald-300', dot: 'bg-emerald-400' },
  ended: { label: 'Movie Ended', pill: 'bg-slate-500/10 border-slate-500/40 text-slate-300', dot: 'bg-slate-400' },
};

const STATE_ICON: Record<DemoStateKey, React.ReactNode> = {
  before10: <Clapperboard className="w-3 h-3" />,
  playing: <Projector className="w-3 h-3" />,
  interval: <Pause className="w-3 h-3" />,
  resume2: <AlarmClock className="w-3 h-3" />,
  resumed: <Play className="w-3 h-3" />,
  ended: <Flag className="w-3 h-3" />,
};

/**
 * The "Auditorium Status" time bar: shown in the side panel after a successful booking and
 * followed until the movie ends. The "Test Cinema States" buttons move a simulated auditorium
 * clock so every state can be demonstrated without waiting for the real show time.
 */
export const AuditoriumStatusCard: React.FC<Props> = ({ show, onDismiss }) => {
  // null = live clock. Otherwise the simulated clock is Date.now() + offset (it keeps ticking).
  const [offsetMs, setOffsetMs] = useState<number | null>(null);
  const [activeDemo, setActiveDemo] = useState<DemoStateKey | 'live'>('live');
  const [, forceTick] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => forceTick((n) => n + 1), 1000);
    return () => window.clearInterval(id);
  }, []);

  const tl = useMemo(() => buildTimeline(show), [show]);
  const now = Date.now() + (offsetMs ?? 0);
  const phase = getPhase(now, tl);
  const pct = percentComplete(now, tl);
  const ui = PHASE_UI[phase];

  const startPct = 0;
  const intervalStartPct = ((tl.intervalStart.getTime() - tl.start.getTime()) / tl.totalMs) * 100;
  const intervalEndPct = ((tl.intervalEnd.getTime() - tl.start.getTime()) / tl.totalMs) * 100;

  const pickDemo = (key: DemoStateKey) => {
    const demo = DEMO_STATES.find((d) => d.key === key);
    if (!demo) return;
    setOffsetMs(demo.at(tl) - Date.now());
    setActiveDemo(key);
  };
  const goLive = () => {
    setOffsetMs(null);
    setActiveDemo('live');
  };

  const dayLabel = tl.start.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
  const isDemo = offsetMs !== null;

  let detail = '';
  if (phase === 'upcoming') detail = `Starts in ${formatCountdown(tl.start.getTime() - now)}`;
  else if (phase === 'soon') detail = `Doors open, starts in ${formatCountdown(tl.start.getTime() - now)}`;
  else if (phase === 'playing') detail = `Interval in ${formatCountdown(tl.intervalStart.getTime() - now)}`;
  else if (phase === 'interval' || phase === 'resuming') detail = `Resumes in ${formatCountdown(tl.intervalEnd.getTime() - now)}`;
  else if (phase === 'resumed') detail = `Ends in ${formatCountdown(tl.end.getTime() - now)}`;
  else detail = 'Hope you enjoyed the show!';

  return (
    <section
      aria-label="Auditorium status"
      className="relative rounded-2xl border border-slate-800 bg-slate-900/80 p-4 shadow-xl shadow-black/30 overflow-hidden"
    >
      <button
        onClick={onDismiss}
        title="Hide this panel"
        aria-label="Hide auditorium status"
        className="absolute top-2.5 right-2.5 p-1 rounded-lg text-slate-500 hover:text-white hover:bg-slate-800 transition-colors"
      >
        <X className="w-3.5 h-3.5" />
      </button>

      {/* Header: status + auditorium clock */}
      <div className="flex items-start justify-between gap-3 pr-5">
        <div className="min-w-0">
          <p className="text-[10px] font-bold tracking-[0.18em] text-slate-400 uppercase">Auditorium Status</p>
          <span className={`mt-1.5 inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-extrabold ${ui.pill}`}>
            <span className={`w-1.5 h-1.5 rounded-full animate-pulse ${ui.dot}`} />
            {ui.label}
          </span>
          <p className="mt-1.5 text-[11px] text-slate-400 truncate" title={show.movieTitle}>
            {show.movieTitle} · {show.durationMinutes} min
          </p>
        </div>
        <div className="text-right flex-shrink-0">
          <p className="text-[10px] text-slate-400">Auditorium Clock</p>
          <p className="text-lg font-black text-white tabular-nums leading-tight">{formatClock(now, true)}</p>
          {isDemo && <p className="text-[9px] font-bold uppercase tracking-wider text-amber-400">Demo clock</p>}
        </div>
      </div>

      {/* Booking line */}
      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-400">
        <span className="inline-flex items-center gap-1">
          <MapPin className="w-3 h-3 text-rose-400" />
          <span className="truncate max-w-[10.5rem]" title={show.theatreName}>{show.theatreName}</span>
        </span>
        <span>{show.screenName}</span>
        <span className="inline-flex items-center gap-1">
          <Ticket className="w-3 h-3 text-rose-400" />
          {show.seats}
        </span>
        <span className="inline-flex items-center gap-1">
          <CalendarClock className="w-3 h-3 text-rose-400" />
          {dayLabel}
        </span>
      </div>

      <div className="my-3 border-t border-slate-800" />

      {/* Timeline labels */}
      <div className="grid grid-cols-4 text-[10px] leading-tight">
        <div>
          <p className="text-slate-400">Movie Start</p>
          <p className="font-bold text-white text-[11px]">{formatClock(tl.start.getTime())}</p>
        </div>
        <div className="text-center">
          <p className="text-slate-400">Interval Start</p>
          <p className="font-bold text-white text-[11px]">{formatClock(tl.intervalStart.getTime())}</p>
        </div>
        <div className="text-center">
          <p className="text-slate-400">Interval End</p>
          <p className="font-bold text-white text-[11px]">{formatClock(tl.intervalEnd.getTime())}</p>
        </div>
        <div className="text-right">
          <p className="text-slate-400">Movie End</p>
          <p className="font-bold text-white text-[11px]">{formatClock(tl.end.getTime())}</p>
        </div>
      </div>

      {/* Progress bar */}
      <div className="relative mt-3 h-2 rounded-full bg-slate-800">
        <div
          className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-violet-500 via-fuchsia-500 to-rose-500 transition-[width] duration-700"
          style={{ width: `${pct}%` }}
        />
        {/* interval segment */}
        <div
          className="absolute -top-0.5 -bottom-0.5 rounded-sm border border-amber-400/80 bg-amber-500/25 flex items-center justify-center overflow-hidden"
          style={{ left: `${intervalStartPct}%`, width: `${Math.max(intervalEndPct - intervalStartPct, 2)}%` }}
          title="Interval"
        >
        </div>
        {/* progress dot */}
        <div
          className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-white shadow-[0_0_0_3px_rgba(244,63,94,0.35)] transition-[left] duration-700"
          style={{ left: `${pct}%` }}
        />
      </div>

      {/* Milestone captions */}
      <div className="mt-2 grid grid-cols-4 text-[9px] font-semibold tracking-wider text-slate-400">
        <span className="inline-flex items-center gap-1"><Clapperboard className="w-2.5 h-2.5 text-sky-400" /> START</span>
        <span className="inline-flex items-center justify-center gap-1"><Pause className="w-2.5 h-2.5 text-sky-400" /> INTERVAL</span>
        <span className="inline-flex items-center justify-center gap-1"><Play className="w-2.5 h-2.5 text-sky-400" /> RESUME</span>
        <span className="inline-flex items-center justify-end gap-1"><Flag className="w-2.5 h-2.5 text-sky-400" /> END</span>
      </div>

      {/* Percent + countdown */}
      <div className="mt-3 pt-3 border-t border-slate-800 text-[11px]">
        <div className="flex items-center justify-between">
          <span>
            <span className="font-extrabold text-rose-400">{Math.round(pct)}%</span>
            <span className="text-slate-400"> completed</span>
          </span>
          <span className="text-slate-400">{100 - Math.round(pct)}% remaining</span>
        </div>
        <p className="mt-1.5 text-center text-slate-300 font-medium inline-flex w-full items-center justify-center gap-1">
          <Clock className="w-3 h-3 text-slate-500" />
          {detail}
        </p>
      </div>

      {/* Demo state buttons */}
      <div className="mt-3 rounded-xl border border-slate-800 bg-slate-950/60 p-2.5">
        <p className="flex items-center gap-1 text-[10px] font-bold text-violet-300 mb-2">
          <Zap className="w-3 h-3 text-amber-400" />
          Test Cinema States
        </p>
        <div className="flex flex-wrap gap-1.5">
          {DEMO_STATES.map((d) => (
            <button
              key={d.key}
              onClick={() => pickDemo(d.key)}
              className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-semibold transition-colors ${
                activeDemo === d.key
                  ? 'border-rose-500 bg-rose-500/15 text-white'
                  : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-600 hover:text-white'
              }`}
            >
              {STATE_ICON[d.key]}
              {d.label}
            </button>
          ))}
          <button
            onClick={goLive}
            className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-semibold transition-colors ${
              activeDemo === 'live'
                ? 'border-emerald-500 bg-emerald-500/15 text-white'
                : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-600 hover:text-white'
            }`}
          >
            <Popcorn className="w-3 h-3" />
            Live Clock
          </button>
        </div>
      </div>
    </section>
  );
};
