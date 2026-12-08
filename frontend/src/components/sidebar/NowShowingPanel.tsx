import React, { useMemo } from 'react';
import { Flame, CalendarClock } from 'lucide-react';
import { Movie } from '../../types';
import { PosterImage } from '../ui/PosterImage';

interface Props {
  movies: Movie[];
  onSelect: (movie: Movie) => void;
}

/** "Trending now" and "Releasing soon" lists, driven by the real movie catalogue. */
export const NowShowingPanel: React.FC<Props> = ({ movies, onSelect }) => {
  const { trending, soon } = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    const released = movies.filter((m) => !m.releaseDate || m.releaseDate <= today);
    const upcoming = movies.filter((m) => m.releaseDate && m.releaseDate > today);
    released.sort((a, b) => String(b.releaseDate).localeCompare(String(a.releaseDate)));
    upcoming.sort((a, b) => String(a.releaseDate).localeCompare(String(b.releaseDate)));
    return { trending: released.slice(0, 4), soon: upcoming.slice(0, 3) };
  }, [movies]);

  if (movies.length === 0) return null;

  const row = (m: Movie, extra?: string) => (
    <button
      key={m.id}
      onClick={() => onSelect(m)}
      className="w-full flex items-center gap-3 rounded-xl p-1.5 text-left hover:bg-slate-800/70 transition-colors"
    >
      <PosterImage src={m.posterUrl} title={m.title} className="w-10 h-14 rounded-md object-cover flex-shrink-0 bg-slate-800 [&_span]:!text-[8px] [&_span]:!px-1" />
      <div className="min-w-0">
        <p className="text-xs font-bold text-white truncate">{m.title}</p>
        <p className="text-[10px] text-slate-400 truncate">
          {m.language} · {m.genre}
        </p>
        {extra && <p className="text-[10px] font-semibold text-amber-300 mt-0.5">{extra}</p>}
      </div>
    </button>
  );

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 space-y-4">
      {trending.length > 0 && (
        <div>
          <h3 className="flex items-center gap-2 text-sm font-extrabold text-white mb-2">
            <Flame className="w-4 h-4 text-orange-400" />
            Trending now
          </h3>
          <div className="space-y-0.5">{trending.map((m) => row(m))}</div>
        </div>
      )}
      {soon.length > 0 && (
        <div>
          <h3 className="flex items-center gap-2 text-sm font-extrabold text-white mb-2">
            <CalendarClock className="w-4 h-4 text-sky-400" />
            Releasing soon
          </h3>
          <div className="space-y-0.5">
            {soon.map((m) =>
              row(
                m,
                `Opens ${new Date(m.releaseDate + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}`
              )
            )}
          </div>
        </div>
      )}
    </section>
  );
};
