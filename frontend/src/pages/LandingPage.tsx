import React from 'react';
import { Link, Navigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, CalendarDays, Clapperboard, Heart, Sparkles, Trophy } from 'lucide-react';
import { useAuth } from '../store/useAuth';

const experiences = [
  {
    to: '/movies',
    icon: Clapperboard,
    title: 'Movie nights',
    text: 'Find the film, pick your seats and make the evening yours.',
    image: 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=1000&q=85',
  },
  {
    to: '/events',
    icon: CalendarDays,
    title: 'Live events',
    text: 'Make memories at the shows and gatherings you love.',
    image: 'https://images.unsplash.com/photo-1506157786151-b8491531f063?auto=format&fit=crop&w=1000&q=85',
  },
  {
    to: '/sports',
    icon: Trophy,
    title: 'Game day',
    text: 'Bring your people together for a little friendly competition.',
    image: 'https://images.unsplash.com/photo-1522778119026-d647f0596c20?auto=format&fit=crop&w=1000&q=85',
  },
];

export default function LandingPage() {
  const { user } = useAuth();
  const reduceMotion = useReducedMotion();
  if (user) return <Navigate to="/home" replace />;

  return (
    <div className="relative min-h-screen overflow-hidden bg-background text-brandText">
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute -top-56 left-1/2 h-[34rem] w-[64rem] -translate-x-1/2 rounded-full bg-[#f4c86d]/10 blur-[120px]"
        animate={reduceMotion ? undefined : { opacity: [0.45, 0.8, 0.45], scale: [0.98, 1.04, 0.98] }}
        transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.035]"
        style={{
          backgroundImage: 'linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)',
          backgroundSize: '56px 56px',
        }}
      />

      <main className="relative z-10 mx-auto max-w-7xl px-4 pb-14 pt-5 sm:px-6 sm:pt-10 lg:px-8">
        <section className="relative isolate grid min-h-[520px] items-center overflow-hidden rounded-[32px] border border-[#D6A34A]/25 bg-[#101F35] shadow-[0_30px_90px_rgba(0,0,0,0.42)] lg:min-h-[590px] lg:grid-cols-[1.05fr_0.95fr]">
          <div className="absolute inset-0 -z-10">
            <picture className="absolute inset-y-0 right-0 w-full lg:w-[57%]">
              <source
                media="(min-width: 1024px)"
                srcSet="https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=1800&q=90"
              />
              <img
                src="https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=1200&q=85"
                alt="A warmly lit cinema ready for movie night"
                decoding="async"
                className="h-full w-full object-cover object-center opacity-40 lg:opacity-100"
              />
            </picture>
            <div className="absolute inset-0 bg-gradient-to-r from-[#101F35] via-[#101F35]/70 to-[#101F35]/15 lg:from-[#101F35] lg:via-[#101F35]/55 lg:to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#071326]/70 via-transparent to-black/20" />
          </div>

          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.65, ease: 'easeOut' }}
            className="px-6 py-12 sm:px-10 lg:px-14 lg:py-16"
          >
            <span className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#f4c86d]/30 bg-black/25 px-3.5 py-2 text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#f7d98a] backdrop-blur-md">
              <Sparkles className="h-3.5 w-3.5" /> Your good-time planner
            </span>
            <h1 className="max-w-2xl text-5xl font-black leading-[0.98] tracking-tight text-white sm:text-6xl lg:text-7xl">
              Make plans.
              <br />
              <span className="bg-gradient-to-r from-[#fff0c1] via-[#f4c86d] to-[#d69f48] bg-clip-text text-transparent">
                Make memories.
              </span>
            </h1>
            <p className="mt-6 max-w-xl text-sm leading-7 text-white/65 sm:text-base">
              A little anticipation can make an ordinary day feel special. Find the movie, event or game that gives you something to look forward to.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to="/register"
                className="group inline-flex items-center gap-2 rounded-xl bg-[#f4c86d] px-6 py-3.5 text-sm font-extrabold text-[#1a0d0d] shadow-xl shadow-black/25 transition hover:-translate-y-0.5 hover:bg-[#f7d98a] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f7d98a]"
              >
                Start planning
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center rounded-xl border border-white/15 bg-white/[0.04] px-6 py-3.5 text-sm font-bold text-white/85 transition hover:border-[#f4c86d]/40 hover:bg-white/[0.08] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#f7d98a]"
              >
                I already have an account
              </Link>
            </div>
            <div className="mt-8 flex items-center gap-2 text-xs text-white/50">
              <Heart className="h-4 w-4 fill-[#f4c86d]/20 text-[#f4c86d]" />
              Thoughtful plans, easy booking, happier days.
            </div>
          </motion.div>

          <motion.div
            aria-hidden="true"
            initial={reduceMotion ? false : { opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.8, delay: reduceMotion ? 0 : 0.15, ease: 'easeOut' }}
            className="pointer-events-none absolute bottom-8 right-8 hidden rounded-2xl border border-white/15 bg-black/35 px-4 py-3 shadow-2xl backdrop-blur-xl lg:block"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#f4c86d]/15 text-[#f7d98a]">
                <Sparkles className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs font-bold text-white">Tonight, made memorable</p>
                <p className="mt-0.5 text-[10px] text-white/55">A good plan is closer than you think</p>
              </div>
            </div>
          </motion.div>
        </section>

        <section className="mt-12 sm:mt-16" aria-labelledby="moments-title">
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: reduceMotion ? 0 : 0.5 }}
            className="mb-5 flex flex-wrap items-end justify-between gap-3"
          >
            <div>
              <p className="text-[10px] font-extrabold uppercase tracking-[0.22em] text-[#d9b866]">Pick a feeling</p>
              <h2 id="moments-title" className="mt-1 text-2xl font-black text-white sm:text-3xl">Find your kind of good time</h2>
            </div>
            <p className="max-w-sm text-xs leading-relaxed text-white/45">Little plans have a way of becoming your favorite stories.</p>
          </motion.div>

          <div className="grid gap-4 md:grid-cols-3">
            {experiences.map(({ to, icon: Icon, title, text, image }, index) => (
              <motion.div
                key={title}
                initial={reduceMotion ? false : { opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: reduceMotion ? 0 : 0.45, delay: reduceMotion ? 0 : index * 0.1 }}
              >
                <Link
                  to={to}
                  className="group relative flex min-h-[260px] items-end overflow-hidden rounded-3xl border border-[#D6A34A]/20 bg-[#101F35] p-5 transition duration-300 hover:-translate-y-1 hover:border-[#D6A34A]/55 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F2B45C]"
                >
                  <img
                    src={image}
                    alt=""
                    aria-hidden="true"
                    loading="lazy"
                    decoding="async"
                    className="absolute inset-0 h-full w-full object-cover opacity-65 transition duration-700 group-hover:scale-105 group-hover:opacity-80"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#071326] via-[#071326]/45 to-transparent" />
                  <div className="relative w-full">
                    <span className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl border border-[#f4c86d]/30 bg-black/35 text-[#f7d98a] backdrop-blur">
                      <Icon className="h-5 w-5" />
                    </span>
                    <h3 className="text-lg font-extrabold text-white">{title}</h3>
                    <p className="mt-1 flex items-center justify-between gap-2 text-xs text-white/65">
                      {text}
                      <ArrowRight className="h-4 w-4 shrink-0 text-[#f7d98a] transition-transform group-hover:translate-x-1" />
                    </p>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        </section>

      </main>
    </div>
  );
}
