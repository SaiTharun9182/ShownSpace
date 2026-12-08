import React from 'react';
import { Show } from '../../types';

interface ShowtimePillProps {
  show: Show;
  onSelect: (show: Show) => void;
  onCompanionOpen: (show: Show) => void;
}

export const ShowtimePill: React.FC<ShowtimePillProps> = ({
  show,
  onSelect,
}) => {
  // Format show time (e.g. 19:30:00 -> 07:30 PM)
  const formattedTime = React.useMemo(() => {
    try {
      const parts = show.showTime.split(':');
      let hour = parseInt(parts[0], 10);
      const minute = parts[1];
      const ampm = hour >= 12 ? 'PM' : 'AM';
      hour = hour % 12 || 12;
      return `${hour}:${minute} ${ampm}`;
    } catch {
      return show.showTime;
    }
  }, [show.showTime]);

  const statusConfig = {
    AVAILABLE: {
      border: 'border-emerald-600/40 hover:border-emerald-500',
      dot: 'bg-emerald-400',
      text: 'text-emerald-400',
      label: 'Available',
    },
    FILLING_FAST: {
      border: 'border-amber-500/50 hover:border-amber-400',
      dot: 'bg-amber-400',
      text: 'text-amber-400',
      label: 'Filling Fast',
    },
    ALMOST_FULL: {
      border: 'border-rose-600/60 hover:border-rose-500',
      dot: 'bg-rose-500',
      text: 'text-rose-400',
      label: 'Almost Full',
    },
  }[show.statusCategory] || {
    border: 'border-slate-700',
    dot: 'bg-slate-400',
    text: 'text-slate-400',
    label: 'Available',
  };

  return (
    <div className="group relative">
      <button
        onClick={() => onSelect(show)}
        className={`flex flex-col items-center justify-center min-w-[104px] px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border ${statusConfig.border} transition-all duration-200 shadow-md group-hover:scale-[1.03] text-center`}
      >
        <span className="text-sm font-bold text-slate-100 group-hover:text-white leading-tight">
          {formattedTime}
        </span>
        <span className="text-[10px] font-semibold text-rose-400 uppercase tracking-wider mt-0.5">
          {show.format}
        </span>
        <div className="flex items-center gap-1 mt-1 text-[10px] text-slate-400 font-medium">
          <span className={`w-1.5 h-1.5 rounded-full ${statusConfig.dot}`} />
          <span>₹{Math.round(show.basePrice)}</span>
        </div>
      </button>

      {/* Hover Tooltip displaying screen and status */}
      <div className="absolute -top-9 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity duration-200 z-20 whitespace-nowrap bg-slate-950 text-slate-200 text-[11px] font-medium py-1 px-2.5 rounded-lg border border-slate-700 shadow-xl">
        <span>{show.screenName} • {statusConfig.label} ({show.availableSeats} left)</span>
      </div>
    </div>
  );
};
