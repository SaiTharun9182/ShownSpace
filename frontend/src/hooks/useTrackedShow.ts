import { useEffect } from 'react';
import { useStore } from '../store/useStore';
import { useAuth } from '../store/useAuth';
import { fetchMovies, fetchMyBookings } from '../services/api';
import { TrackedShow } from '../types';
import { buildTimeline, isDismissed } from '../utils/auditoriumClock';

const HIDE_AFTER_END_MS = 60 * 60 * 1000; // stop showing the panel an hour after the movie ends

/**
 * Keeps the side-panel time bar in sync with the logged-in user:
 *  - drops a tracked show that belongs to another account, was cancelled, or ended long ago
 *  - if nothing is tracked (new browser, cleared storage) picks up the user's next confirmed booking
 */
export function useTrackedShow(): TrackedShow | null {
  const { trackedShow, setTrackedShow } = useStore();
  const user = useAuth((s) => s.user);

  // 1) validate what we already have
  useEffect(() => {
    if (!trackedShow) return;
    const foreign = trackedShow.owner && user && trackedShow.owner !== user.mobileNumber;
    const expired = Date.now() > buildTimeline(trackedShow).end.getTime() + HIDE_AFTER_END_MS;
    if (!user || foreign || expired) setTrackedShow(null);
  }, [trackedShow, user, setTrackedShow]);

  // 2) restore from the server when nothing is tracked
  useEffect(() => {
    if (trackedShow || !user) return;
    let alive = true;
    (async () => {
      try {
        const [bookings, movies] = await Promise.all([fetchMyBookings(), fetchMovies().catch(() => [])]);
        const candidates = bookings
          .filter((b) => b.status === 'CONFIRMED' && b.showDate && b.startTime && !isDismissed(b.bookingReference))
          .map((b) => {
            const movie = movies.find((m) => m.title === b.movieTitle);
            const duration = b.durationMinutes || movie?.durationMinutes || 150;
            const seats = Array.isArray(b.seats) ? b.seats.join(', ') : b.seats || `${b.totalSeats} seat(s)`;
            const t: TrackedShow = {
              bookingCode: b.bookingReference,
              showId: b.showId ?? 0,
              movieTitle: b.movieTitle,
              theatreName: b.theatreName || 'Your cinema',
              screenName: b.screenName || 'Audi 1',
              showDate: String(b.showDate).slice(0, 10),
              showTime: String(b.startTime).slice(0, 5),
              durationMinutes: duration,
              intervalStartMinute: Math.max(1, Math.round(duration / 2)),
              intervalDurationMinutes: 15,
              seats,
              owner: user.mobileNumber,
            };
            return t;
          })
          .filter((t) => Date.now() <= buildTimeline(t).end.getTime())
          .sort((a, b) => buildTimeline(a).start.getTime() - buildTimeline(b).start.getTime());
        if (alive && candidates.length > 0) setTrackedShow(candidates[0]);
      } catch {
        /* the panel is optional; ignore network errors */
      }
    })();
    return () => {
      alive = false;
    };
  }, [trackedShow, user, setTrackedShow]);

  return trackedShow;
}
