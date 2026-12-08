import React from 'react';
import { Movie } from '../../types';
import { X, Star, Clock, ShieldCheck, Ticket, Play } from 'lucide-react';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { PosterImage } from '../ui/PosterImage';
import { WatchActions } from './WatchActions';

interface MovieDetailModalProps {
  movie: Movie | null;
  onClose: () => void;
  onBookClick: (movie: Movie) => void;
}

export const MovieDetailModal: React.FC<MovieDetailModalProps> = ({
  movie,
  onClose,
  onBookClick,
}) => {
  if (!movie) return null;

  // Convert youtube watch URL to embed URL if needed
  const embedUrl = React.useMemo(() => {
    if (!movie.trailerUrl) return null;
    if (movie.trailerUrl.includes('watch?v=')) {
      return movie.trailerUrl.replace('watch?v=', 'embed/');
    }
    return movie.trailerUrl;
  }, [movie.trailerUrl]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl max-h-[92vh] flex flex-col">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-20 p-2 rounded-xl bg-black/60 text-slate-300 hover:text-white hover:bg-black transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Media Trailer Player or Poster Header */}
        <div className="relative aspect-video w-full bg-black">
          {embedUrl ? (
            <iframe
              src={`${embedUrl}?autoplay=1&mute=1`}
              title={`${movie.title} Trailer`}
              className="w-full h-full border-0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          ) : (
            <PosterImage
              src={movie.backdropUrl}
              title={movie.title}
              variant="backdrop"
              className="w-full h-full object-cover"
            />
          )}
        </div>

        {/* Movie Info */}
        <div className="p-6 overflow-y-auto space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                <Badge variant="primary" size="sm">{movie.certification}</Badge>
                <Badge variant="outline" size="sm" className="text-slate-300">{movie.language}</Badge>
                <Badge variant="outline" size="sm" className="text-slate-300">
                  <Clock className="w-3 h-3 mr-1" />
                  {Math.floor(movie.durationMinutes / 60)}h {movie.durationMinutes % 60}m
                </Badge>
              </div>
              <h2 className="text-2xl font-extrabold text-white leading-tight">
                {movie.title}
              </h2>
              <p className="text-xs text-rose-400 font-semibold mt-0.5">{movie.genre}</p>
            </div>

            <div className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-500/10 border border-amber-500/30 rounded-xl text-amber-400 font-extrabold text-sm flex-shrink-0">
              <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
              <span>{movie.rating.toFixed(1)}/10</span>
            </div>
          </div>

          <div className="border-t border-slate-800 pt-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
              Synopsis
            </h4>
            <p className="text-sm text-slate-300 leading-relaxed">
              {movie.synopsis}
            </p>
          </div>

          <div className="flex items-center justify-between text-xs text-slate-400 border-t border-slate-800 pt-3">
            <span>Available Formats: <strong className="text-slate-200">{movie.formats}</strong></span>
            <span>Release: <strong className="text-slate-200">{movie.releaseDate}</strong></span>
          </div>

          <div className="pt-2">
            <Button
              size="lg"
              variant="primary"
              onClick={() => {
                onClose();
                onBookClick(movie);
              }}
              className="w-full font-bold"
            >
              <Ticket className="w-4 h-4 mr-1.5" />
              <span>Select Showtimes & Theatres</span>
            </Button>
            <WatchActions movieId={movie.id} />
          </div>
        </div>

      </div>
    </div>
  );
};
