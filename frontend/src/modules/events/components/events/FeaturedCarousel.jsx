import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, Calendar, MapPin, Sparkles, ArrowRight } from 'lucide-react';
import { formatCurrency } from '../../utils/currency';
import { useReducedMotion } from '../../hooks/useReducedMotion';

export function FeaturedCarousel({ events = [] }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const prefersReduced = useReducedMotion();
  const timerRef = useRef(null);

  const total = events.length;

  useEffect(() => {
    if (total <= 1 || isPaused || prefersReduced) {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }

    timerRef.current = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % total);
    }, 6000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [total, isPaused, prefersReduced]);

  if (!events || events.length === 0) return null;

  const current = events[currentIndex] || events[0];

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev - 1 + total) % total);
  };

  const handleNext = () => {
    setCurrentIndex((prev) => (prev + 1) % total);
  };

  return (
    <div
      className="relative w-full rounded-3xl overflow-hidden shadow-card border border-border/80 bg-gray-900 text-white my-6 group"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      <div className="relative aspect-[16/9] sm:aspect-[21/9] lg:aspect-[24/9] w-full min-h-[360px] sm:min-h-[420px] overflow-hidden">
        <AnimatePresence mode="wait">
          <motion.div
            key={current.id}
            initial={{ opacity: 0, scale: 1.05 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
            className="absolute inset-0"
          >
            {/* Background Parallax Banner Image */}
            <img
              src={current.bannerUrl || current.posterUrl}
              alt={current.title}
              className="w-full h-full object-cover object-center filter brightness-[0.65]"
            />

            {/* Gradient Vignette Overlays */}
            <div className="absolute inset-0 bg-gradient-to-t from-gray-950 via-gray-950/40 to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-r from-gray-950/80 via-transparent to-transparent hidden sm:block" />

            {/* Foreground Content */}
            <div className="absolute inset-0 p-6 sm:p-10 lg:p-14 flex flex-col justify-end max-w-3xl">
              <div className="flex items-center gap-2 mb-3">
                <span className="px-3 py-1 rounded-full bg-primary text-white text-xs font-bold uppercase tracking-wider flex items-center gap-1 shadow-md">
                  <Sparkles className="w-3.5 h-3.5" />
                  Featured Event
                </span>
                <span className="px-3 py-1 rounded-full bg-white/20 backdrop-blur-md text-white text-xs font-semibold">
                  {current.category.name}
                </span>
              </div>

              <h2 className="text-2xl sm:text-4xl lg:text-5xl font-black text-white leading-tight tracking-tight drop-shadow-md">
                {current.title}
              </h2>

              <p className="mt-2 text-xs sm:text-sm text-gray-300 line-clamp-2 max-w-2xl leading-relaxed">
                {current.description}
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-4 text-xs sm:text-sm text-gray-200">
                <div className="flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-primary" />
                  <span>{current.dateTime}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-primary" />
                  <span>{current.venue}, {current.city}</span>
                </div>
              </div>

              <div className="mt-6 flex items-center gap-4">
                <Link
                  to={`/events/${current.slug}`}
                  className="px-6 py-3 rounded-2xl bg-primary text-white font-bold text-sm hover:bg-primary-hover shadow-lg shadow-primary/30 hover:shadow-primary/50 transition-all flex items-center gap-2"
                >
                  <span>View Details</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>

                <div className="flex flex-col">
                  <span className="text-[10px] text-gray-400 uppercase tracking-wider font-semibold">
                    Starting from
                  </span>
                  <span className="text-base sm:text-lg font-extrabold text-white">
                    {formatCurrency(current.startingPrice)}
                  </span>
                </div>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Carousel Previous & Next Arrow Buttons */}
        {total > 1 && (
          <>
            <button
              type="button"
              onClick={handlePrev}
              className="absolute left-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-black/40 backdrop-blur-md text-white border border-white/10 hover:bg-black/70 flex items-center justify-center transition-colors shadow-md z-20 focus:outline-none"
              aria-label="Previous slide"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              className="absolute right-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-black/40 backdrop-blur-md text-white border border-white/10 hover:bg-black/70 flex items-center justify-center transition-colors shadow-md z-20 focus:outline-none"
              aria-label="Next slide"
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          </>
        )}

        {/* Indicator dots */}
        {total > 1 && (
          <div className="absolute bottom-4 right-6 sm:bottom-8 sm:right-10 flex items-center gap-2 z-20">
            {events.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setCurrentIndex(idx)}
                className={`h-2 rounded-full transition-all duration-300 focus:outline-none ${
                  idx === currentIndex
                    ? 'w-8 bg-primary shadow-sm'
                    : 'w-2 bg-white/40 hover:bg-white/70'
                }`}
                aria-label={`Go to slide ${idx + 1}`}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
