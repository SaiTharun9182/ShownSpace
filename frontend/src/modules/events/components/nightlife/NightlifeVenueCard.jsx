import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  MapPin,
  Star,
  Calendar,
  Clock,
  Music2,
  Flame,
  Award,
  BadgeCheck,
  Navigation,
  Ticket,
  UtensilsCrossed,
  Heart,
  Share2,
  Sparkles,
  Eye,
  Users
} from 'lucide-react';
import { formatCurrency } from '../../utils/currency';
import { useAppStore } from '../../store/appStore';
import { MOTION_TOKENS } from '../../utils/motionTokens';

const VENUE_TYPE_LABELS = {
  PUB: 'Pub',
  LOUNGE: 'Lounge',
  NIGHTCLUB: 'Nightclub',
  BREWERY: 'Brewery',
  SPORTS_BAR: 'Sports Bar',
  PRIVATE_EVENT_VENUE: 'Private Event Venue'
};

const SETTING_LABELS = {
  INDOOR: 'Indoor',
  OUTDOOR: 'Outdoor',
  OPEN_AIR: 'Open-Air',
  ROOFTOP: 'Rooftop',
  TERRACE: 'Terrace',
  GARDEN: 'Garden',
  POOLSIDE: 'Poolside',
  WATERFRONT: 'Waterfront',
  INDOOR_OUTDOOR: 'Indoor & Outdoor'
};

export function NightlifeVenueCard({ item, viewMode = 'grid', onSaveToggle, onPreview, onPlanSquad, animationIndex = 0 }) {
  const { wishlist, toggleWishlist, addToast } = useAppStore();
  const shouldReduceMotion = useReducedMotion();
  const [showPreviewOverlay, setShowPreviewOverlay] = useState(false);
  const [hoverTimer, setHoverTimer] = useState(null);
  const [saveBurst, setSaveBurst] = useState(false);
  const isSaved = wishlist.includes(item.id);
  const nextEvent = item.nextEvent;
  const headliner = nextEvent?.performances?.find((p) => p.headliner) || nextEvent?.performances?.[0];

  const handleSave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    toggleWishlist(item.id, item.name);
    onSaveToggle?.(item.id, !isSaved);
    setSaveBurst(false);
    window.requestAnimationFrame(() => setSaveBurst(true));
  };

  useEffect(() => {
    if (!saveBurst) return undefined;
    const timer = window.setTimeout(() => setSaveBurst(false), MOTION_TOKENS.durations.carousel * 1000);
    return () => window.clearTimeout(timer);
  }, [saveBurst]);

  const handleShare = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const url = `${window.location.origin}/events/venues/${item.slug}`;
    if (navigator.share) {
      navigator.share({ title: item.name, url }).catch(() => {});
    } else if (navigator.clipboard) {
      navigator.clipboard.writeText(url);
      addToast({ title: 'Link Copied', message: `${item.name} link copied to clipboard.`, type: 'info' });
    }
  };

  const formatTimeShort = (isoStr) => {
    if (!isoStr) return '';
    const part = String(isoStr).includes('T') ? String(isoStr).split('T')[1] : String(isoStr);
    return part.slice(0, 5);
  };

  const isList = viewMode === 'list';

  return (
    <motion.div
      layout={!shouldReduceMotion}
      initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={shouldReduceMotion ? undefined : { y: -4 }}
      whileTap={shouldReduceMotion ? undefined : { scale: 0.985 }}
      transition={{
        duration: MOTION_TOKENS.durations.transition,
        delay: shouldReduceMotion ? 0 : Math.min(animationIndex, 5) * MOTION_TOKENS.staggerSeconds,
        ease: MOTION_TOKENS.easing.standard
      }}
      onMouseEnter={() => {
        if (isList) return;
        const t = setTimeout(() => setShowPreviewOverlay(true), 300);
        setHoverTimer(t);
      }}
      onPointerMove={(event) => {
        if (isList || shouldReduceMotion || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
        if (!event.currentTarget.closest('.nightlife-party-active')) return;
        const bounds = event.currentTarget.getBoundingClientRect();
        const x = (event.clientX - bounds.left) / bounds.width - 0.5;
        const y = (event.clientY - bounds.top) / bounds.height - 0.5;
        const tiltLayer = event.currentTarget.querySelector('.nightlife-card-tilt-layer');
        tiltLayer?.style.setProperty('--card-tilt-x', `${(-y * MOTION_TOKENS.cardTiltDegrees).toFixed(2)}deg`);
        tiltLayer?.style.setProperty('--card-tilt-y', `${(x * MOTION_TOKENS.cardTiltDegrees).toFixed(2)}deg`);
        tiltLayer?.style.setProperty('--card-gloss-x', `${((x + 0.5) * 100).toFixed(1)}%`);
        tiltLayer?.style.setProperty('--card-gloss-y', `${((y + 0.5) * 100).toFixed(1)}%`);
      }}
      onMouseLeave={() => {
        setShowPreviewOverlay(false);
        if (hoverTimer) clearTimeout(hoverTimer);
      }}
      onPointerLeave={(event) => {
        const tiltLayer = event.currentTarget.querySelector('.nightlife-card-tilt-layer');
        tiltLayer?.style.setProperty('--card-tilt-x', '0deg');
        tiltLayer?.style.setProperty('--card-tilt-y', '0deg');
      }}
      className="nightlife-venue-card group h-full"
    >
      <div className={`nightlife-card-tilt-layer flex h-full w-full overflow-hidden rounded-2xl border border-border/80 bg-white/90 shadow-card backdrop-blur-xl transition-shadow duration-300 hover:shadow-card-hover ${
        isList ? 'flex-col sm:flex-row' : 'flex-col'
      }`}>
      {/* Image */}
      <div
        className={`relative overflow-hidden bg-gray-100 flex-shrink-0 ${
          isList ? 'w-full sm:w-64 h-48 sm:h-auto' : 'aspect-[16/10] w-full'
        }`}
      >
        <Link to={`/events/venues/${item.slug}`} className="block w-full h-full">
          <img
            src={item.coverImageUrl || item.bannerImageUrl}
            alt={item.name}
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
          {showPreviewOverlay && !isList && (
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent flex flex-col justify-end p-3.5 pb-14 text-white">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-rose-300">
                Pub Preview • {item.ageEligibility || '21+'}
              </span>
              <p className="text-[11px] line-clamp-2 text-gray-200 mt-0.5 leading-snug">
                {item.description || `${item.venueType} in ${item.locality} • ${item.openTime}–${item.closeTime}`}
              </p>
            </div>
          )}
        </Link>

        {/* Top-left dynamic backend-qualified badges */}
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5 pointer-events-none">
          {item.trendingQualified && (
            <span             className="nightlife-badge-shine px-2.5 py-1 rounded-lg bg-gradient-to-r from-rose-600 to-primary text-white text-[10px] font-extrabold shadow-md flex items-center gap-1">
              <Flame className="w-3 h-3" />
              Trending
            </span>
          )}
          {item.topRatedQualified && (
            <span             className="nightlife-badge-shine px-2.5 py-1 rounded-lg bg-amber-500 text-white text-[10px] font-extrabold shadow-md flex items-center gap-1">
              <Award className="w-3 h-3" />
              Top Rated
            </span>
          )}
          {item.featured && !item.trendingQualified && (
            <span className="px-2 py-0.5 rounded-lg bg-gray-900/80 text-white text-[10px] font-bold flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-amber-300" />
              Featured
            </span>
          )}
          {item.sponsored && (
            <span className="px-2 py-0.5 rounded-md bg-black/70 text-white text-[9px] font-bold uppercase tracking-wider">
              Sponsored · Demo ad
            </span>
          )}
        </div>

        {/* Top-right save & share (accessible touch targets) */}
        <div className="absolute top-3 right-3 flex items-center gap-1.5">
          <motion.button
            type="button"
            onClick={handleSave}
            aria-label={isSaved ? `Remove ${item.name} from saved` : `Save ${item.name}`}
            whileTap={shouldReduceMotion ? undefined : { scale: 0.88 }}
            transition={MOTION_TOKENS.spring.press}
            className={`relative w-11 h-11 rounded-full flex items-center justify-center backdrop-blur-md shadow-sm transition-colors ${
              isSaved ? 'bg-primary text-white' : 'bg-white/95 text-brandText hover:text-primary'
            }`}
          >
            <Heart className={`w-4 h-4 ${isSaved ? 'fill-white' : ''}`} />
            {saveBurst && Array.from({ length: 5 }, (_, index) => (
              <motion.span
                key={`${item.id}-heart-burst-${index}`}
                className="pointer-events-none absolute left-1/2 top-1/2 h-1.5 w-1.5 rounded-full bg-pink-400"
                initial={{ x: 0, y: 0, opacity: 0, scale: 0.5 }}
                animate={{
                  x: Math.cos((index / 5) * Math.PI * 2) * 19,
                  y: Math.sin((index / 5) * Math.PI * 2) * 19,
                  opacity: [0, 1, 0],
                  scale: [0.5, 1, 0]
                }}
                transition={{ duration: MOTION_TOKENS.durations.carousel, ease: MOTION_TOKENS.easing.standard }}
                aria-hidden="true"
              />
            ))}
          </motion.button>
          <button
            type="button"
            onClick={handleShare}
            aria-label={`Share ${item.name}`}
            className="w-10 h-10 rounded-full bg-white/95 text-brandText hover:text-primary flex items-center justify-center backdrop-blur-md shadow-sm transition-colors"
          >
            <Share2 className="w-4 h-4" />
          </button>
        </div>

        {/* Bottom-left Quick Preview & Plan Squad Hover Actions (like Events cards) */}
        <div className="absolute bottom-3 left-3 flex items-center gap-1.5 z-10 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity duration-200">
          {onPreview && (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onPreview(item);
              }}
              className="px-2.5 py-1.5 rounded-xl bg-white/95 backdrop-blur-md text-brandText hover:text-primary text-[11px] font-bold shadow-md flex items-center gap-1"
            >
              <Eye className="w-3.5 h-3.5 text-primary" />
              <span>Preview</span>
            </button>
          )}
          {onPlanSquad && nextEvent && (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onPlanSquad(item);
              }}
              className="px-2.5 py-1.5 rounded-xl bg-primary/95 backdrop-blur-md text-white hover:bg-primary text-[11px] font-bold shadow-md flex items-center gap-1"
            >
              <Users className="w-3.5 h-3.5" />
              <span>Plan Squad</span>
            </button>
          )}
        </div>

        {/* Bottom-right entry price pill */}
        <div className="absolute bottom-3 right-3 px-2.5 py-1 rounded-xl bg-white/95 backdrop-blur-md text-brandText font-extrabold text-xs shadow-sm border border-border/60">
          {item.startingPrice > 0 ? `${formatCurrency(item.startingPrice)}+` : 'Free Entry'}
        </div>
      </div>
      {/* Body */}
      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div className="space-y-2">
          {/* Category, Setting & Rating */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-primary-50 text-primary border border-primary/20">
                {VENUE_TYPE_LABELS[item.venueType] || item.venueType}
              </span>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-gray-100 text-brandText-secondary">
                {SETTING_LABELS[item.setting] || item.setting}
              </span>
            </div>

            {item.reviewCount > 0 ? (
              <div className="flex items-center gap-1 text-xs font-bold text-brandText flex-shrink-0">
                <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                <span>{item.averageRating?.toFixed(1)}</span>
                <span className="text-[11px] font-normal text-brandText-muted">({item.reviewCount})</span>
              </div>
            ) : (
              <span className="text-[10px] font-medium text-brandText-muted">New</span>
            )}
          </div>

          {/* Venue Name + Verified */}
          <Link
            to={`/events/venues/${item.slug}`}
            className="flex items-center gap-1.5 text-base font-extrabold text-brandText hover:text-primary transition-colors"
          >
            <span className="truncate">{item.name}</span>
            {item.verified && <BadgeCheck className="w-4 h-4 text-sky-500 flex-shrink-0" />}
          </Link>

          {/* Locality, Distance & Map Indicator */}
          <div className="flex items-center justify-between gap-2 text-xs text-brandText-secondary">
            <div className="flex items-center gap-1 truncate">
              <MapPin className="w-3.5 h-3.5 text-primary flex-shrink-0" />
              <span className="truncate">{item.locality}, {item.city}</span>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0 text-[11px]">
              {item.distanceKm !== null && item.distanceKm !== undefined && (
                <span className="font-semibold text-brandText" title={item.distanceOriginLabel || 'Distance'}>
                  {item.distanceKm} km {item.distanceOriginLabel ? `(${item.distanceOriginLabel.replace('from ', '')})` : ''}
                </span>
              )}
              <Link
                to={`/events/venues/${item.slug}#companion-map`}
                className="inline-flex items-center gap-0.5 text-primary font-semibold hover:underline"
                title="View on interactive map"
              >
                <Navigation className="w-3 h-3" />
                <span>Map</span>
              </Link>
            </div>
          </div>

          {/* Facilities & Vibe Tags */}
          <div className="flex flex-wrap gap-1 pt-0.5">
            {(item.vibeTags || []).slice(0, 3).map((tag, idx) => (
              <span
                key={idx}
                className="px-2 py-0.5 rounded-md bg-gray-50 border border-border/60 text-[10px] font-medium text-brandText-secondary"
              >
                {tag}
              </span>
            ))}
            {(item.facilities || []).slice(0, 1).map((fac, idx) => (
              <span
                key={`fac-${idx}`}
                className="px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200/60 text-[10px] font-medium text-emerald-800"
              >
                {fac}
              </span>
            ))}
          </div>
        </div>

        {/* Next / Current Event Box */}
        {nextEvent ? (
          <div className="p-3 rounded-xl bg-gray-50 border border-border/70 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[10px] font-bold text-primary uppercase">
                  <Calendar className="w-3 h-3" />
                  <span>{nextEvent.eventDate}</span>
                  <span>•</span>
                  <Clock className="w-3 h-3" />
                  <span>Doors {nextEvent.doorsOpenTime?.slice(0, 5)}</span>
                </div>
                <p className="text-xs font-bold text-brandText truncate mt-0.5">{nextEvent.title}</p>
                {headliner && (
                  <p className="text-[11px] text-brandText-secondary flex items-center gap-1 truncate mt-0.5">
                    <Music2 className="w-3 h-3 text-primary flex-shrink-0" />
                    <span className="truncate">
                      {headliner.artistName} ({formatTimeShort(headliner.setStartTime)}–{formatTimeShort(headliner.setEndTime)})
                    </span>
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-1 border-t border-border/60 text-[11px]">
              <div className="flex items-center gap-2 text-brandText-secondary">
                <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                  <Ticket className="w-3 h-3" />
                  {item.availableTickets} passes
                </span>
                {item.minTableReservationFee !== null && item.minTableReservationFee !== undefined && (
                  <span className="inline-flex items-center gap-1 font-semibold text-amber-700">
                    <UtensilsCrossed className="w-3 h-3" />
                    {item.availableTables} tables
                  </span>
                )}
              </div>

              <Link
                to={`/events/nightlife/${nextEvent.slug}/book`}
                className="px-3 py-1.5 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-hover transition-colors shadow-xs flex-shrink-0"
              >
                Book Now
              </Link>
            </div>
          </div>
        ) : (
          <div className="pt-2 border-t border-border/60 flex items-center justify-between">
            <span className="text-[11px] text-brandText-muted">Open {item.openTime} – {item.closeTime}</span>
            <Link
              to={`/events/venues/${item.slug}`}
              className="px-3.5 py-1.5 rounded-xl bg-gray-900 text-white text-xs font-bold hover:bg-black transition-colors"
            >
              View Venue
            </Link>
          </div>
        )}
      </div>
      </div>
    </motion.div>
  );
}

