import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bell,
  CalendarDays,
  Clapperboard,
  Compass,
  Sparkles,
  Ticket,
  Trophy,
} from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';
import { PosterImage } from '../components/ui/PosterImage';
import { fetchMovies, fetchMyBookings, MyBooking } from '../services/api';
import { Movie } from '../types';

const experiences = [
  {
    to: '/movies',
    title: 'MOVIES',
    subtitle: 'Latest releases & blockbusters',
    image: 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=1200&q=85',
    icon: Clapperboard,
    action: 'Explore Movies',
  },
  {
    to: '/events',
    title: 'EVENTS',
    subtitle: 'Concerts, shows & live experiences',
    image: 'https://images.unsplash.com/photo-1506157786151-b8491531f063?auto=format&fit=crop&w=1200&q=85',
    icon: CalendarDays,
    action: 'Explore Events',
  },
  {
    to: '/sports',
    title: 'SPORTS',
    subtitle: 'Turf, courts & stadium tickets',
    image: 'https://images.unsplash.com/photo-1522778119026-d647f0596c20?auto=format&fit=crop&w=1200&q=85',
    icon: Trophy,
    action: 'Explore Sports',
  },
];

const reveal = {
  hidden: { opacity: 0, y: 22 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.55, ease: 'easeOut' as const } },
};

export default function HubPage() {
  const reduceMotion = useReducedMotion();
  const [movies, setMovies] = useState<Movie[]>([]);
  const [bookings, setBookings] = useState<MyBooking[]>([]);
  const [moviesError, setMoviesError] = useState<string | null>(null);
  const [bookingsError, setBookingsError] = useState<string | null>(null);
  const [loadingMovies, setLoadingMovies] = useState(true);
  const [loadingBookings, setLoadingBookings] = useState(true);
  const recentBooking = bookings[0];

  useEffect(() => {
    let active = true;
    fetchMovies()
      .then((data) => {
        if (active) setMovies(data);
      })
      .catch((error: unknown) => {
        if (active) setMoviesError(error instanceof Error ? error.message : 'Could not load movies right now.');
      })
      .finally(() => {
        if (active) setLoadingMovies(false);
      });

    fetchMyBookings()
      .then((data) => {
        if (active) {
          setBookings(
            data
              .filter((booking) => booking.status !== 'PENDING')
              .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))),
          );
        }
      })
      .catch((error: unknown) => {
        if (active) setBookingsError(error instanceof Error ? error.message : 'Could not load your bookings right now.');
      })
      .finally(() => {
        if (active) setLoadingBookings(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="min-h-screen bg-background text-brandText">
      <main className="mx-auto w-full max-w-[1500px] px-3 pb-12 pt-3 sm:px-5 lg:px-7">
        <motion.section
          initial={reduceMotion ? false : 'hidden'}
          animate="visible"
          variants={reveal}
          aria-labelledby="welcome-heading"
          className="relative isolate flex min-h-[760px] flex-col overflow-hidden rounded-[26px] border border-[#D6A34A]/55 bg-[#071326] shadow-[0_26px_80px_rgba(0,0,0,0.55)] sm:min-h-[calc(100svh-7.75rem)] lg:min-h-[calc(100svh-7.75rem)]"
        >
          <div
            aria-hidden="true"
            className="absolute inset-0 -z-10 bg-cover bg-center max-sm:inset-x-0 max-sm:bottom-auto max-sm:h-[360px] max-sm:bg-cover max-sm:bg-left-top sm:max-lg:bg-[25%_center]"
            style={{ backgroundImage: "url('/images/zinewood-home-theatre.png')" }}
          />
          <div className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgba(7,19,38,.16)_0%,rgba(7,19,38,.10)_28%,rgba(7,19,38,.50)_100%)] max-md:bg-[linear-gradient(180deg,rgba(7,19,38,.32)_0%,rgba(7,19,38,.52)_46%,rgba(7,19,38,.94)_100%)]" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-b from-black/10 via-transparent to-black/30" />

          <div className="relative z-10 flex flex-1 items-center px-5 pb-8 pt-12 max-sm:items-start max-sm:pb-6 max-sm:pt-[380px] sm:px-10 md:pl-[34%] md:pr-8 lg:pl-[31%] lg:pr-12 lg:pt-8">
            <div className="mx-auto w-full max-w-2xl text-center md:mx-0 md:text-left">
              <span className="inline-flex items-center gap-2 rounded-full border border-[#D6A34A]/35 bg-[#1D1512]/65 px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.24em] text-[#F2B45C] backdrop-blur-sm">
                <Sparkles className="h-3.5 w-3.5" /> Your entertainment destination
              </span>
              <p className="mt-5 text-sm font-semibold tracking-[0.26em] text-[#F5E9D5]/90 sm:text-base">WELCOME TO</p>
              <h1
                id="welcome-heading"
                className="mt-1 font-serif text-5xl font-bold leading-[0.98] tracking-wide text-[#F5E9D5] drop-shadow-[0_4px_18px_rgba(0,0,0,.7)] sm:text-6xl lg:text-7xl"
                style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
              >
                Show & Space
              </h1>
              <p className="mt-4 text-sm font-semibold tracking-[0.12em] text-[#F2B45C] sm:text-base">Movies <span className="text-[#D6A34A]">•</span> Events <span className="text-[#D6A34A]">•</span> Sports</p>
              <p className="mt-1.5 text-sm text-[#F5E9D5]/85 sm:text-base">Book, Watch, Play – All in One Place.</p>
              {moviesError && (
                <p role="status" className="mt-4 text-xs text-[#F2B45C]">
                  Movie highlights are temporarily unavailable. You can still explore the catalogue.
                </p>
              )}
            </div>
          </div>
          <section id="experiences" className="relative z-10 grid gap-3 p-4 pt-0 sm:grid-cols-3 sm:gap-4 sm:px-6 sm:pb-6 lg:gap-5 lg:px-8 lg:pb-8" aria-label="Explore Movies, Events and Sports">
            {experiences.map(({ to, title, subtitle, image, icon: Icon, action }, index) => (
              <motion.div
                key={to}
                initial={reduceMotion ? false : { opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: reduceMotion ? 0 : 0.45, delay: reduceMotion ? 0 : index * 0.1 }}
              >
                <Link
                  to={to}
                  className="hub-module-card group relative isolate flex min-h-[190px] items-end overflow-hidden rounded-2xl border border-[#D6A34A]/55 bg-[#101F35] p-5 shadow-[0_12px_30px_rgba(0,0,0,.3)] transition duration-300 hover:-translate-y-1 hover:border-[#F2B45C] hover:shadow-[0_14px_38px_rgba(214,163,74,.28)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F2B45C] sm:min-h-[210px] sm:p-6"
                >
                  <span className="hub-module-card__border-light" aria-hidden="true" />
                  <img
                    src={image}
                    alt=""
                    aria-hidden="true"
                    loading="lazy"
                    decoding="async"
                    onError={(event) => {
                      event.currentTarget.onerror = null;
                      event.currentTarget.src = '/images/zinewood-home-theatre.png';
                    }}
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#071326]/95 via-[#071326]/55 to-[#071326]/10 transition-colors group-hover:from-[#071326]/90" />
                  <div className="relative z-10 w-full">
                    <div className="mb-2.5 flex items-center gap-2.5 text-[#F2B45C]">
                      <Icon className="h-6 w-6 drop-shadow-[0_0_8px_rgba(242,180,92,.65)]" />
                      <span className="text-xs font-extrabold tracking-[0.2em]">{title}</span>
                    </div>
                    <h2 className="text-base font-bold leading-snug text-white sm:text-lg">{subtitle}</h2>
                    <span className="mt-3.5 inline-flex min-h-8 items-center gap-1.5 text-sm font-bold text-[#F2B45C]">
                      {action} <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                    </span>
                  </div>
                </Link>
              </motion.div>
            ))}
          </section>
        </motion.section>

        <section className="mt-10 grid gap-5 lg:grid-cols-[1.15fr_0.85fr]">
          <motion.div
            initial={reduceMotion ? false : 'hidden'}
            whileInView="visible"
            viewport={{ once: true, amount: 0.15 }}
            variants={reveal}
            className="rounded-3xl border border-[#D6A34A]/20 bg-[#101F35]/85 p-5 sm:p-6"
          >
            <div className="mb-5 flex items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#d9b866]">On the big screen</p>
                <h2 className="mt-1 text-xl font-black text-white">Now showing</h2>
              </div>
              <Link to="/movies" className="inline-flex items-center gap-1 text-xs font-bold text-[#f7d98a] hover:text-white">
                All movies <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {loadingMovies ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4" aria-label="Loading movies">
                {[0, 1, 2, 3].map((item) => (
                  <div key={item} className={`aspect-[2/3] rounded-2xl bg-white/5 ${reduceMotion ? '' : 'animate-pulse'}`} />
                ))}
              </div>
            ) : movies.length ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {movies.slice(0, 4).map((movie) => (
                  <Link key={movie.id} to="/movies" className="group overflow-hidden rounded-2xl border border-white/5 bg-black/20 transition hover:-translate-y-1 hover:border-[#f4c86d]/40">
                    <div className="relative aspect-[2/3] overflow-hidden">
                      <PosterImage
                        src={movie.posterUrl}
                        title={movie.title}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
                      <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-full bg-black/50 px-2 py-1 text-[10px] font-bold text-[#f7d98a] backdrop-blur">
                        ★ {movie.rating.toFixed(1)}
                      </span>
                    </div>
                    <div className="p-2.5">
                      <h3 className="truncate text-xs font-bold text-white">{movie.title}</h3>
                      <p className="mt-1 truncate text-[10px] text-white/50">{movie.language} · {movie.certification}</p>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-white/5 bg-black/20 p-5 text-sm text-white/60">
                {moviesError || 'No movies are available right now.'}
                <Link to="/movies" className="ml-2 font-bold text-[#f7d98a]">Browse movies</Link>
              </div>
            )}
          </motion.div>

          <motion.div
            initial={reduceMotion ? false : 'hidden'}
            whileInView="visible"
            viewport={{ once: true, amount: 0.15 }}
            variants={reveal}
            className="relative overflow-hidden rounded-3xl border border-[#D6A34A]/20 bg-gradient-to-br from-[#152842] via-[#101F35] to-[#071326] p-5 sm:p-6"
          >
            <div className="pointer-events-none absolute -right-14 -top-14 h-48 w-48 rounded-full bg-[#f4c86d]/10 blur-3xl" />
            <div className="relative">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#d9b866]">Your plans</p>
                  <h2 className="mt-1 text-xl font-black text-white">A little something to look forward to</h2>
                </div>
                <Ticket className="h-6 w-6 shrink-0 text-[#f7d98a]" />
              </div>
              {loadingBookings ? (
                <div className={`mt-5 h-28 rounded-2xl bg-white/5 ${reduceMotion ? '' : 'animate-pulse'}`} />
              ) : bookingsError ? (
                <p role="status" className="mt-5 rounded-2xl border border-white/10 bg-black/20 p-4 text-sm text-white/60">
                  {bookingsError}
                </p>
              ) : recentBooking ? (
                <div className="mt-5 rounded-2xl border border-[#f4c86d]/15 bg-black/25 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="truncate text-lg font-extrabold text-white">{recentBooking.movieTitle}</h3>
                      <p className="mt-1 text-xs text-white/55">{recentBooking.theatreName || 'Cinema'} · {recentBooking.theatreCity || 'Your city'}</p>
                    </div>
                    <span className="shrink-0 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-wider text-emerald-300">
                      {recentBooking.status}
                    </span>
                  </div>
                  <p className="mt-4 text-sm font-semibold text-[#f1dcae]">
                    {recentBooking.showDate} · {String(recentBooking.startTime).slice(0, 5)}
                  </p>
                  <p className="mt-1 text-xs text-white/50">Booking {recentBooking.bookingReference}</p>
                  <Link to="/bookings" className="mt-4 inline-flex items-center gap-2 text-xs font-extrabold text-[#f7d98a] hover:text-white">
                    View ticket and trip details <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              ) : (
                <div className="mt-5 rounded-2xl border border-[#f4c86d]/15 bg-black/20 p-4">
                  <p className="text-sm font-bold text-white">Your next plan could be a great one.</p>
                  <p className="mt-1 text-xs leading-relaxed text-white/55">Book a movie, event or game and your tickets will be easy to find here.</p>
                  <Link to="/movies" className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#f4c86d] px-4 py-2.5 text-xs font-extrabold text-[#1a0d0d] transition hover:bg-[#f7d98a]">
                    Find something fun <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              )}
              <div className="mt-4 grid grid-cols-2 gap-3">
                <Link to="/bookings" className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] p-3 text-xs font-bold text-white/75 transition hover:border-[#f4c86d]/35 hover:text-white">
                  <Ticket className="h-4 w-4 text-[#f7d98a]" /> My bookings
                </Link>
                <Link to="/notifications" className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] p-3 text-xs font-bold text-white/75 transition hover:border-[#f4c86d]/35 hover:text-white">
                  <Bell className="h-4 w-4 text-[#f7d98a]" /> Notifications
                </Link>
              </div>
              <Link to="/account" className="mt-4 inline-flex items-center gap-2 text-[11px] font-semibold text-white/45 transition hover:text-[#f7d98a]">
                <Compass className="h-3.5 w-3.5" /> Manage your account and preferences
              </Link>
            </div>
          </motion.div>
        </section>
      </main>
    </div>
  );
}
