import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowDown, ArrowLeft, ArrowRight, Calendar, Music2, PartyPopper, Waves } from 'lucide-react';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { MOTION_TOKENS } from '../../utils/motionTokens';

const SLIDES = [
  {
    id: 'pub-culture',
    chip: 'pubs',
    eyebrow: 'Good company. Great sound.',
    title: 'Pub',
    accent: 'Culture',
    description: 'Find welcoming local spots, live sets, and a table that feels like yours.',
    action: 'Explore pubs',
    image: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1800&q=85',
    tint: 'from-[#26102f]/95 via-[#25122b]/75 to-[#101427]/75'
  },
  {
    id: 'live-dj',
    chip: 'dj-nights',
    eyebrow: 'Find your next favorite set.',
    title: 'Live DJ',
    accent: 'Nights',
    description: 'Browse dance floors, lineups, and upcoming sets across your city.',
    action: 'Find DJ nights',
    image: 'https://images.unsplash.com/photo-1571266028243-d220c9c3b4a1?auto=format&fit=crop&w=1800&q=85',
    tint: 'from-[#160d3b]/95 via-[#25145a]/75 to-[#101427]/75'
  },
  {
    id: 'rooftop',
    chip: 'rooftop-venues',
    eyebrow: 'City lights, open skies.',
    title: 'Rooftop',
    accent: 'Vibes',
    description: 'Discover open-air views, sunset sessions, and late-night city sounds.',
    action: 'See rooftop venues',
    image: 'https://images.unsplash.com/photo-1514933651103-005eec06c04b?auto=format&fit=crop&w=1800&q=85',
    tint: 'from-[#102b38]/95 via-[#1a314e]/70 to-[#13142a]/80'
  },
  {
    id: 'themed',
    chip: 'themed-parties',
    eyebrow: 'A little more color tonight.',
    title: 'Themed',
    accent: 'Parties',
    description: 'From dress-up nights to karaoke, find an event worth getting ready for.',
    action: 'Browse themed parties',
    image: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1800&q=85',
    tint: 'from-[#391129]/95 via-[#4b173c]/75 to-[#17132b]/80'
  },
  {
    id: 'celebrations',
    chip: 'special-celebrations',
    eyebrow: 'Make the night yours.',
    title: 'Big Night',
    accent: 'Energy',
    description: 'Plan birthdays, group get-togethers, and special nights out together.',
    action: 'Plan a celebration',
    image: 'https://images.unsplash.com/photo-1506157786151-b8491531f063?auto=format&fit=crop&w=1800&q=85',
    tint: 'from-[#3c1b10]/95 via-[#432338]/75 to-[#12162a]/80'
  }
];

const EQUALIZER_BARS = Array.from({ length: 24 }, (_, index) => index);
const WAVEFORM_BARS = Array.from({ length: 64 }, (_, index) => ({
  index,
  height: `${18 + Math.round(Math.abs(Math.sin((index + 1) * 1.17)) * 72)}px`
}));
const STRING_LIGHTS = Array.from({ length: 18 }, (_, index) => index);
const FLOATING_NOTES = Array.from({ length: 5 }, (_, index) => index);

export function NightlifeHeroCarousel({
  city,
  featuredHref,
  featuredTitle,
  partyModeOn = true,
  onExplore
}) {
  const prefersReducedMotion = useReducedMotion();
  const motionReduced = prefersReducedMotion || !partyModeOn;
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [waveMotionOn, setWaveMotionOn] = useState(true);
  const [pageVisible, setPageVisible] = useState(() => (
    typeof document === 'undefined' || document.visibilityState === 'visible'
  ));
  const [spotlight, setSpotlight] = useState({ x: 70, y: 42 });
  const touchStartX = useRef(null);
  const slide = SLIDES[activeIndex];

  useEffect(() => {
    const handleVisibility = () => setPageVisible(document.visibilityState === 'visible');
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, []);

  useEffect(() => {
    if (!partyModeOn || prefersReducedMotion || isPaused || !pageVisible) return undefined;
    const timer = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % SLIDES.length);
    }, MOTION_TOKENS.heroAutoplayMilliseconds);
    return () => window.clearInterval(timer);
  }, [isPaused, pageVisible, partyModeOn, prefersReducedMotion]);

  const changeSlide = (direction) => {
    setActiveIndex((current) => (current + direction + SLIDES.length) % SLIDES.length);
  };

  const handlePointerMove = (event) => {
    if (!partyModeOn || prefersReducedMotion || event.pointerType !== 'mouse') return;
    const bounds = event.currentTarget.getBoundingClientRect();
    setSpotlight({
      x: Math.round(((event.clientX - bounds.left) / bounds.width) * 100),
      y: Math.round(((event.clientY - bounds.top) / bounds.height) * 100)
    });
  };

  return (
    <section
      className={`nightlife-hero relative isolate min-h-[330px] overflow-hidden rounded-3xl border border-white/15 bg-[#111124] text-white shadow-2xl sm:min-h-[390px] ${prefersReducedMotion ? 'is-reduced-motion' : ''} ${partyModeOn ? 'is-party-mode' : 'is-calm-mode'}${waveMotionOn ? '' : ' is-wave-paused'}`}
      aria-label="Nightlife highlights"
      aria-roledescription="carousel"
      tabIndex={0}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setIsPaused(false);
      }}
      onPointerMove={handlePointerMove}
      onTouchStart={(event) => { touchStartX.current = event.touches[0]?.clientX ?? null; }}
      onTouchEnd={(event) => {
        if (touchStartX.current === null) return;
        const distance = event.changedTouches[0]?.clientX - touchStartX.current;
        if (Math.abs(distance) > 48) changeSlide(distance < 0 ? 1 : -1);
        touchStartX.current = null;
      }}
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
      style={{
        '--spot-x': `${spotlight.x}%`,
        '--spot-y': `${spotlight.y}%`,
        '--party-ball-sway-duration': `${MOTION_TOKENS.durations.ballSway}s`,
        '--party-neon-duration': `${MOTION_TOKENS.durations.neonFlicker}s`,
        '--party-light-duration': `${MOTION_TOKENS.durations.stringLight}s`,
        '--party-equalizer-duration': `${MOTION_TOKENS.durations.equalizer}s`,
        '--party-badge-duration': `${MOTION_TOKENS.durations.badgeShine}s`
      }}
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={slide.id}
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: `url("${slide.image}")` }}
          initial={motionReduced ? { opacity: 0 } : { opacity: 0, scale: 1.025 }}
          animate={{
            opacity: 1,
            scale: !motionReduced && !isPaused && pageVisible ? [1.035, 1.09] : 1.035
          }}
          exit={{ opacity: 0 }}
          transition={{
            opacity: {
              duration: motionReduced ? 0.15 : MOTION_TOKENS.durations.carousel,
              ease: MOTION_TOKENS.easing.standard
            },
            scale: !motionReduced && !isPaused && pageVisible
              ? { duration: MOTION_TOKENS.durations.posterDrift, ease: 'easeInOut', repeat: Infinity, repeatType: 'reverse' }
              : { duration: motionReduced ? 0.15 : MOTION_TOKENS.durations.transition, ease: MOTION_TOKENS.easing.standard }
          }}
          aria-hidden="true"
        />
      </AnimatePresence>
      <div className={`absolute inset-0 bg-gradient-to-r ${slide.tint}`} aria-hidden="true" />
      <div className="nightlife-hero-spotlight absolute inset-0" aria-hidden="true" />

      <div className="nightlife-floating-notes absolute inset-0" aria-hidden="true">
        {FLOATING_NOTES.map((note) => (
          <Music2
            key={note}
            className="nightlife-floating-note"
            style={{
              left: `${38 + note * 8}%`,
              '--party-notes-duration': `${MOTION_TOKENS.durations.heroNotes}s`,
              animationDelay: `${-note * MOTION_TOKENS.durations.heroNoteStaggerSeconds}s`
            }}
          />
        ))}
      </div>

      <div className="nightlife-string-lights absolute inset-x-7 top-4 flex justify-between sm:inset-x-12" aria-hidden="true">
        {STRING_LIGHTS.map((light) => <span key={light} style={{ '--light-index': light }} />)}
      </div>

      <div className="absolute right-8 top-12 hidden items-end gap-1 opacity-70 sm:flex" aria-hidden="true">
        {EQUALIZER_BARS.map((bar) => (
          <span key={bar} className="nightlife-equalizer-bar" style={{ '--bar-index': bar }} />
        ))}
      </div>

      <div className={`nightlife-waveform${waveMotionOn ? '' : ' is-wave-paused'}`} aria-hidden="true">
        {WAVEFORM_BARS.map(({ index, height }) => (
          <span
            key={index}
            className="nightlife-equalizer-bar nightlife-waveform-bar"
            style={{
              height,
              animationDelay: `${-(index % 16) * MOTION_TOKENS.durations.waveformStaggerSeconds}s`
            }}
          />
        ))}
      </div>

      <button
        type="button"
        onClick={() => setWaveMotionOn((enabled) => !enabled)}
        aria-label={waveMotionOn ? 'Pause poster waveform animation' : 'Play poster waveform animation'}
        aria-pressed={waveMotionOn}
        className="absolute right-6 top-24 z-20 inline-flex min-h-11 items-center gap-2 rounded-full border border-white/25 bg-black/35 px-3 text-[11px] font-bold text-white shadow-lg backdrop-blur-md transition hover:bg-fuchsia-500/75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
      >
        <Waves className="h-4 w-4 text-cyan-200" />
        <span className="hidden sm:inline">{waveMotionOn ? 'Waves live' : 'Waves paused'}</span>
      </button>

      <div className="relative z-10 flex min-h-[330px] flex-col justify-between p-6 pt-16 sm:min-h-[390px] sm:p-10 sm:pt-20">
        <div className="max-w-3xl">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={`${slide.id}-copy`}
              initial={{ opacity: 0, y: motionReduced ? 0 : 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: motionReduced ? 0 : -6 }}
              transition={{ duration: motionReduced ? 0.12 : MOTION_TOKENS.durations.transition, ease: MOTION_TOKENS.easing.standard }}
              aria-live={isPaused ? 'polite' : 'off'}
            >
              <span className="mb-3 inline-flex items-center gap-2 rounded-full border border-fuchsia-200/30 bg-black/35 px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-[0.18em] text-fuchsia-100 backdrop-blur-md sm:text-xs">
                <PartyPopper className="h-3.5 w-3.5 text-pink-300" />
                {slide.eyebrow}
              </span>
              <h1 className="nightlife-neon-headline text-4xl font-black leading-[0.98] tracking-tight sm:text-6xl">
                {slide.title}<br />
                <span>{slide.accent}</span>
              </h1>
              <p className="mt-4 max-w-xl text-sm leading-relaxed text-white/90 sm:text-base">
                {slide.description} <span className="font-semibold text-white">{city}</span>
              </p>
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="mt-8 flex flex-wrap items-end justify-between gap-5">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onExplore(slide.chip)}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-xs font-extrabold text-white shadow-lg shadow-primary/25 transition hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <ArrowDown className="h-4 w-4" />
              {slide.action}
            </button>
            <a
              href={featuredHref || '#nightlife-results'}
              onClick={!featuredHref ? (event) => { event.preventDefault(); onExplore('all'); } : undefined}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/25 bg-black/30 px-4 py-2.5 text-xs font-bold text-white backdrop-blur-md transition hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              {featuredHref ? <Calendar className="h-4 w-4 text-amber-300" /> : <Music2 className="h-4 w-4 text-amber-300" />}
              <span className="max-w-[200px] truncate">{featuredTitle || 'Explore featured venues'}</span>
            </a>
          </div>

          <div className="flex items-center gap-1.5" aria-label={`Slide ${activeIndex + 1} of ${SLIDES.length}`}>
            <button
              type="button"
              onClick={() => changeSlide(-1)}
              aria-label="Previous nightlife highlight"
              className="grid h-11 w-11 place-items-center rounded-full border border-white/20 bg-black/30 text-white backdrop-blur-md transition hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <div className="flex items-center">
              {SLIDES.map((item, index) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveIndex(index)}
                  aria-label={`Show ${item.title} ${item.accent} slide`}
                  aria-current={index === activeIndex ? 'true' : undefined}
                  className="grid h-11 w-8 place-items-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  <span className={`h-2 rounded-full transition-all ${index === activeIndex ? 'w-5 bg-white' : 'w-2 bg-white/50'}`} />
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => changeSlide(1)}
              aria-label="Next nightlife highlight"
              className="grid h-11 w-11 place-items-center rounded-full border border-white/20 bg-black/30 text-white backdrop-blur-md transition hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
