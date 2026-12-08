import React, { useEffect, useRef, useState } from 'react';
import { Movie } from '../../types';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { PosterImage } from '../ui/PosterImage';
import { ChevronLeft, ChevronRight, Star, Clock, ShieldCheck, Play, Ticket, Sparkles } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';

interface MovieHeroBannerProps {
  movies: Movie[];
  onBookClick: (movie: Movie) => void;
  onTrailerClick: (movie: Movie) => void;
}

export const MovieHeroBanner: React.FC<MovieHeroBannerProps> = ({
  movies,
  onBookClick,
  onTrailerClick,
}) => {
  const reduceMotion = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const swipeStart = useRef<{ x: number; y: number } | null>(null);
  const didSwipe = useRef(false);
  const total = movies.length;
  const movie = movies[activeIndex];

  useEffect(() => {
    setActiveIndex(0);
  }, [movies]);

  useEffect(() => {
    if (total < 2 || isPaused || reduceMotion) return undefined;
    const timer = window.setInterval(() => {
      setActiveIndex((index) => (index + 1) % total);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [isPaused, reduceMotion, total]);

  const changeSlide = (direction: number) => {
    setActiveIndex((index) => (index + direction + total) % total);
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (total < 2 || event.button !== 0) return;
    if (event.target instanceof Element && event.target.closest('button, a')) return;
    swipeStart.current = { x: event.clientX, y: event.clientY };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!swipeStart.current) return;
    const deltaX = event.clientX - swipeStart.current.x;
    const deltaY = event.clientY - swipeStart.current.y;
    swipeStart.current = null;
    if (Math.abs(deltaX) < 55 || Math.abs(deltaX) < Math.abs(deltaY)) return;
    didSwipe.current = true;
    changeSlide(deltaX < 0 ? 1 : -1);
    window.setTimeout(() => {
      didSwipe.current = false;
    }, 0);
  };

  const handleClickCapture = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!didSwipe.current) return;
    event.preventDefault();
    event.stopPropagation();
    didSwipe.current = false;
  };

  if (!movie) return null;

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.5, ease: 'easeOut' }}
      className="relative my-6 w-full overflow-hidden rounded-3xl border border-[#D6A34A]/25 bg-[#101F35] shadow-2xl"
      role="region"
      aria-label="Featured movies"
      aria-roledescription="carousel"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={(event) => {
        if (!event.currentTarget.contains(document.activeElement)) setIsPaused(false);
      }}
      onFocus={() => setIsPaused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setIsPaused(false);
      }}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerCancel={() => { swipeStart.current = null; }}
      onClickCapture={handleClickCapture}
      onKeyDown={(event) => {
        if (event.key === 'ArrowRight') {
          event.preventDefault();
          changeSlide(1);
        }
        if (event.key === 'ArrowLeft') {
          event.preventDefault();
          changeSlide(-1);
        }
      }}
      tabIndex={0}
    >
      <div className="relative min-h-[380px] cursor-grab touch-pan-y select-none active:cursor-grabbing sm:min-h-[460px]">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={movie.id}
            initial={reduceMotion ? false : { opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, x: -24 }}
            transition={{ duration: reduceMotion ? 0 : 0.35, ease: 'easeOut' }}
            className="absolute inset-0"
          >
            <div className="absolute inset-0 z-0">
              <PosterImage
                src={movie.backdropUrl}
                title={movie.title}
                variant="backdrop"
                className="h-full w-full scale-105 object-cover object-center brightness-110 contrast-110"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#071326] via-[#071326]/30 to-transparent" />
              <div className="absolute inset-0 bg-gradient-to-r from-[#071326] via-[#071326]/65 to-transparent" />
            </div>

            <div className="relative z-10 flex min-h-[380px] max-w-4xl flex-col justify-end p-6 sm:min-h-[460px] sm:p-10 lg:p-12">
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <Badge variant="primary" className="gap-1 border border-[#f4c86d]/45 bg-[#f4c86d]/15 font-bold text-[#f7d98a]">
                  <Sparkles className="h-3 w-3 text-[#f7d98a]" />
                  Trending Blockbuster
                </Badge>
                <Badge variant="secondary">
                  <ShieldCheck className="mr-1 h-3 w-3 text-emerald-400" />
                  {movie.certification}
                </Badge>
                <Badge variant="outline" className="border-slate-700 text-slate-300">
                  {movie.language}
                </Badge>
                <Badge variant="outline" className="border-slate-700 text-slate-300">
                  <Clock className="mr-1 h-3 w-3 text-slate-400" />
                  {Math.floor(movie.durationMinutes / 60)}h {movie.durationMinutes % 60}m
                </Badge>
              </div>

              <h1 className="mb-3 text-balance text-3xl font-extrabold leading-none tracking-tight text-white sm:text-5xl lg:text-6xl">
                {movie.title}
              </h1>

              <div className="mb-4 flex flex-wrap items-center gap-4 text-sm text-slate-300">
                <div className="flex items-center gap-1.5 rounded-lg border border-[#f4c86d]/30 bg-[#f4c86d]/10 px-3 py-1 font-bold text-[#f7d98a]">
                  <Star className="h-4 w-4 fill-[#f7d98a] text-[#f7d98a]" />
                  <span>{movie.rating.toFixed(1)}/10</span>
                  <span className="text-xs font-normal text-[#f7d98a]/70">
                    ({(movie.votesCount / 1000).toFixed(0)}k votes)
                  </span>
                </div>
                <span className="font-medium text-slate-400">{movie.genre}</span>
                <span className="text-slate-500">•</span>
                <span className="font-semibold text-[#f7d98a]">{movie.formats}</span>
              </div>

              <p className="mb-6 line-clamp-2 max-w-2xl text-sm leading-relaxed text-slate-300 sm:line-clamp-3 sm:text-base">
                {movie.synopsis}
              </p>

              <div className="flex flex-wrap items-center gap-3">
                <Button
                  size="lg"
                  variant="primary"
                  onClick={() => onBookClick(movie)}
                  className="shadow-xl shadow-[#f4c86d]/15"
                >
                  <Ticket className="mr-1 h-5 w-5" />
                  Book Tickets Now
                </Button>

                {movie.trailerUrl && (
                  <Button
                    size="lg"
                    variant="secondary"
                    onClick={() => onTrailerClick(movie)}
                    className="border border-slate-700/80 bg-slate-900/80 backdrop-blur-md hover:bg-slate-800"
                  >
                    <Play className="h-4 w-4 fill-current text-[#f7d98a]" />
                    Watch Trailer
                  </Button>
                )}
              </div>
            </div>
          </motion.div>
        </AnimatePresence>

        {total > 1 && (
          <>
            <button
              type="button"
              onClick={() => changeSlide(-1)}
              className="absolute left-3 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-black/45 text-white backdrop-blur-sm transition hover:bg-black/70 sm:left-4 sm:h-11 sm:w-11"
              aria-label="Previous featured movie"
            >
              <ChevronLeft className="h-6 w-6" />
            </button>
            <button
              type="button"
              onClick={() => changeSlide(1)}
              className="absolute right-3 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-black/45 text-white backdrop-blur-sm transition hover:bg-black/70 sm:right-4 sm:h-11 sm:w-11"
              aria-label="Next featured movie"
            >
              <ChevronRight className="h-6 w-6" />
            </button>
            <div className="absolute bottom-4 right-5 z-20 flex items-center gap-2 sm:bottom-6 sm:right-8">
              {movies.map((featured, index) => (
                <button
                  key={featured.id}
                  type="button"
                  onClick={() => setActiveIndex(index)}
                  className={`h-2 rounded-full transition-all ${
                    index === activeIndex ? 'w-7 bg-[#f4c86d]' : 'w-2 bg-white/50 hover:bg-white/80'
                  }`}
                  aria-label={`Show ${featured.title}`}
                  aria-current={index === activeIndex ? 'true' : undefined}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </motion.div>
  );
};
