import { BookingResponse, Show, TrackedShow } from '../types';
import { fetchInterval } from '../services/api';
import { useAuth } from '../store/useAuth';

/**
 * Auditorium timeline used by the "Auditorium Status" time bar.
 *
 *   start ---- first half ---- intervalStart [break] intervalEnd ---- second half ---- end
 *
 * total span = movie runtime + interval break (same as the design: 10:00 am -> 1:04 pm for a
 * 169 min film with a 15 min break). Everything is computed locally from the booking.
 */

export type CinemaPhase = 'upcoming' | 'soon' | 'playing' | 'interval' | 'resuming' | 'resumed' | 'ended';

export interface Timeline {
  start: Date;
  intervalStart: Date;
  intervalEnd: Date;
  end: Date;
  totalMs: number;
}

export const SOON_WINDOW_MIN = 10;
export const RESUMING_WINDOW_MIN = 2;

export function parseShowStart(showDate: string, showTime: string): Date {
  const [y, mo, d] = showDate.slice(0, 10).split('-').map(Number);
  const [h, mi] = showTime.slice(0, 5).split(':').map(Number);
  return new Date(y, (mo || 1) - 1, d || 1, h || 0, mi || 0, 0, 0);
}

export function buildTimeline(t: TrackedShow): Timeline {
  const start = parseShowStart(t.showDate, t.showTime);
  const min = 60 * 1000;
  const intervalStart = new Date(start.getTime() + t.intervalStartMinute * min);
  const intervalEnd = new Date(intervalStart.getTime() + t.intervalDurationMinutes * min);
  const end = new Date(start.getTime() + (t.durationMinutes + t.intervalDurationMinutes) * min);
  return { start, intervalStart, intervalEnd, end, totalMs: end.getTime() - start.getTime() };
}

export function getPhase(now: number, tl: Timeline): CinemaPhase {
  const min = 60 * 1000;
  if (now < tl.start.getTime() - SOON_WINDOW_MIN * min) return 'upcoming';
  if (now < tl.start.getTime()) return 'soon';
  if (now < tl.intervalStart.getTime()) return 'playing';
  if (now < tl.intervalEnd.getTime() - RESUMING_WINDOW_MIN * min) return 'interval';
  if (now < tl.intervalEnd.getTime()) return 'resuming';
  if (now < tl.end.getTime()) return 'resumed';
  return 'ended';
}

export function percentComplete(now: number, tl: Timeline): number {
  if (tl.totalMs <= 0) return 0;
  return Math.min(100, Math.max(0, ((now - tl.start.getTime()) / tl.totalMs) * 100));
}

export function formatClock(ms: number, withSeconds = false): string {
  return new Date(ms)
    .toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', second: withSeconds ? '2-digit' : undefined, hour12: true })
    .toLowerCase();
}

export function formatCountdown(ms: number): string {
  const total = Math.max(0, Math.round(ms / 1000));
  const d = Math.floor(total / 86400);
  const h = Math.floor((total % 86400) / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${String(s).padStart(2, '0')}s`;
  return `${s}s`;
}

// ------------------------------------------------------------------ demo states

export type DemoStateKey = 'before10' | 'playing' | 'interval' | 'resume2' | 'resumed' | 'ended';

export interface DemoState {
  key: DemoStateKey;
  label: string;
  /** Simulated "auditorium clock" for this state. */
  at: (tl: Timeline) => number;
}

const MIN = 60 * 1000;

/** The "Test Cinema States" buttons: jump the auditorium clock to a moment in the show. */
export const DEMO_STATES: DemoState[] = [
  { key: 'before10', label: '10m Before', at: (tl) => tl.start.getTime() - 10 * MIN + 5000 },
  { key: 'playing', label: 'Movie Playing', at: (tl) => tl.start.getTime() + (tl.intervalStart.getTime() - tl.start.getTime()) / 2 },
  { key: 'interval', label: 'Interval', at: (tl) => tl.intervalStart.getTime() + 2 * MIN },
  { key: 'resume2', label: '2m to Resume', at: (tl) => tl.intervalEnd.getTime() - 2 * MIN + 5000 },
  { key: 'resumed', label: 'Resumed', at: (tl) => Math.max(tl.intervalEnd.getTime() + MIN, tl.start.getTime() + tl.totalMs * 0.75) },
  { key: 'ended', label: 'Movie Ended', at: (tl) => tl.end.getTime() + MIN },
];

// ------------------------------------------------------------------ building a tracked show

const DEFAULT_BREAK_MIN = 15;

/** Called right after a successful payment. Falls back to sensible defaults when the backend has no interval. */
export async function buildTrackedShow(
  booking: BookingResponse,
  show: Show | null,
  durationMinutes: number | undefined
): Promise<TrackedShow> {
  const duration = durationMinutes && durationMinutes > 0 ? durationMinutes : 150;
  let intervalStartMinute = Math.max(1, Math.round(duration / 2));
  let intervalDurationMinutes = DEFAULT_BREAK_MIN;

  const showId = show?.id ?? booking.showId;
  try {
    const info = await fetchInterval(showId);
    if (info && info.enabled) {
      intervalStartMinute = info.intervalStartMinute;
      intervalDurationMinutes = info.intervalDurationMinutes;
    }
  } catch {
    /* keep defaults */
  }

  return {
    bookingCode: booking.bookingCode,
    showId,
    movieTitle: booking.movieTitle,
    theatreName: booking.theatreName,
    screenName: booking.screenName || show?.screenName || 'Audi 1',
    showDate: booking.showDate,
    showTime: String(booking.showTime).slice(0, 5),
    durationMinutes: duration,
    intervalStartMinute,
    intervalDurationMinutes,
    seats: booking.seatNumbers,
    owner: useAuth.getState().user?.mobileNumber,
  };
}

// ------------------------------------------------------------------ persistence (per browser)

const STORAGE_KEY = 'zinewood.trackedShow';

export function loadTrackedShow(): TrackedShow | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as TrackedShow) : null;
  } catch {
    return null;
  }
}

export function saveTrackedShow(t: TrackedShow | null): void {
  try {
    if (t) localStorage.setItem(STORAGE_KEY, JSON.stringify(t));
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* storage can be unavailable (private window); the panel still works for this visit */
  }
}

// ------------------------------------------------------------------ "hide" memory

const DISMISSED_KEY = 'zinewood.dismissedShows';

function readDismissed(): string[] {
  try {
    const raw = localStorage.getItem(DISMISSED_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

/** Remember that the user hid the panel for this booking so it is not restored from the server. */
export function rememberDismissed(bookingCode: string): void {
  try {
    const list = readDismissed().filter((c) => c !== bookingCode);
    list.push(bookingCode);
    localStorage.setItem(DISMISSED_KEY, JSON.stringify(list.slice(-30)));
  } catch {
    /* ignore */
  }
}

export function isDismissed(bookingCode: string): boolean {
  return readDismissed().includes(bookingCode);
}
