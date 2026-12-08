import React, { useEffect, useState } from 'react';
import { Coffee } from 'lucide-react';
import { IntervalInfo, fetchInterval } from '../../services/api';

/** Shows "Interval after ~N min (15 min break)" when the backend has a schedule for the show. */
export const IntervalBadge: React.FC<{ showId: number; showTime?: string }> = ({ showId, showTime }) => {
  const [info, setInfo] = useState<IntervalInfo | null>(null);
  useEffect(() => {
    let alive = true;
    fetchInterval(showId).then((i) => alive && setInfo(i));
    return () => {
      alive = false;
    };
  }, [showId]);
  if (!info || !info.enabled) return null;

  let clock = '';
  if (showTime && /^\d{1,2}:\d{2}/.test(showTime)) {
    const [h, m] = showTime.split(':').map(Number);
    const t = new Date();
    t.setHours(h, m + info.intervalStartMinute, 0, 0);
    clock = ` (around ${t.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })})`;
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-[11px] font-semibold text-amber-300">
      <Coffee className="h-3 w-3" />
      Interval after {info.intervalStartMinute} min{clock} · {info.intervalDurationMinutes} min break
    </span>
  );
};
