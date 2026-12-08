import React from 'react';
import { Movie } from '../../types';
import { Star, ShieldCheck, Ticket } from 'lucide-react';
import { Badge } from '../ui/Badge';
import { PosterImage } from '../ui/PosterImage';

interface MovieCardProps {
  movie: Movie;
  isSelected?: boolean;
  onSelect: (movie: Movie) => void;
  onQuickView: (movie: Movie) => void;
}

export const MovieCard: React.FC<MovieCardProps> = ({
  movie,
  isSelected = false,
  onSelect,
  onQuickView,
}) => {
  return (
    <div
      className={`group relative flex flex-col bg-[#120d13]/85 rounded-[20px] overflow-hidden border transition-all duration-300 hover:-translate-y-1.5 ${
        isSelected
          ? 'border-[#f4c86d] shadow-[0_0_25px_rgba(244,200,109,0.22)] ring-1 ring-[#f4c86d]'
          : 'border-[#f4c86d]/25 hover:border-[#f4c86d]/50 shadow-[0_8px_20px_rgba(0,0,0,0.2)]'
      }`}
    >
      <div className="relative aspect-[2/3] w-full overflow-hidden bg-slate-950 cursor-pointer" onClick={() => onSelect(movie)}>
        <PosterImage
          src={movie.posterUrl}
          title={movie.title}
          className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
        />

        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#120d13] via-[#120d13]/70 to-transparent" />

        <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between z-10">
          <div className="flex items-center gap-1.5 px-2 py-0.5 bg-[#1a0d0d]/85 backdrop-blur-md rounded-lg text-[#f7d98a] text-xs font-bold border border-[#f4c86d]/25">
            <Star className="w-3.5 h-3.5 fill-[#f7d98a] text-[#f7d98a]" />
            <span>{movie.rating.toFixed(1)}/10</span>
            <span className="text-[10px] text-[#d7c9a5] font-normal">
              ({(movie.votesCount / 1000).toFixed(0)}k)
            </span>
          </div>

          <Badge variant="secondary" size="sm" className="bg-[#1a0d0d]/80 backdrop-blur-md border-[#f4c86d]/25 text-[#f5ead9]">
            {movie.certification}
          </Badge>
        </div>
      </div>

      <div className="flex flex-col flex-1 p-3.5 justify-between">
        <div>
          <h3
            onClick={() => onSelect(movie)}
            className="font-bold text-base text-white group-hover:text-[#f7d98a] transition-colors line-clamp-1 cursor-pointer"
            title={movie.title}
          >
            {movie.title}
          </h3>
          <p className="text-xs text-[#d7c9a5] line-clamp-1 mt-0.5">{movie.genre}</p>
          <div className="flex items-center gap-1.5 mt-2 flex-wrap">
            <span className="text-[11px] font-semibold text-[#f7d98a] bg-[#1a0d0d]/70 border border-[#f4c86d]/30 px-1.5 py-0.5 rounded">
              {movie.language}
            </span>
            <span className="text-[11px] text-[#d7c9a5] truncate">
              {movie.formats.split(',')[0]}
            </span>
          </div>
        </div>

        <button
          onClick={() => onSelect(movie)}
          className={`mt-3.5 w-full py-2 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all duration-200 ${
            isSelected
              ? 'bg-[#f4c86d] text-[#1a0d0d] shadow-md shadow-[#f4c86d]/25'
              : 'bg-[#1b1010] hover:bg-[#f4c86d] text-[#f5ead9] hover:text-[#1a0d0d] border border-[#f4c86d]/25 hover:border-transparent'
          }`}
        >
          <Ticket className="w-3.5 h-3.5" />
          <span>{isSelected ? 'Selected' : 'View Showtimes'}</span>
        </button>
      </div>
    </div>
  );
};
