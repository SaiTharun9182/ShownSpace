import React from 'react';
import { Link } from 'react-router-dom';
import {
  X, Star, MapPin, Calendar, Clock, Music2, Ticket, UtensilsCrossed,
  ShieldCheck, Sparkles, Users, BadgeCheck, ArrowRight
} from 'lucide-react';
import { formatCurrency } from '../../utils/currency';

/**
 * Quick Preview Modal for Parties & Nightlife pubs/venues.
 * Mirrors Events Quick View without any seat numbers — strictly pass & table availability.
 */
export function NightlifeQuickViewModal({ venue, isOpen, onClose, onPlanSquad }) {
  if (!isOpen || !venue) return null;

  const nextEvent = venue.nextEvent;
  const headliner = nextEvent?.performances?.find((p) => p.headliner) || nextEvent?.performances?.[0];
  const availPasses = venue.availableTickets ?? nextEvent?.availableTickets ?? 0;
  const availTables = venue.availableTables ?? nextEvent?.availableTables ?? 0;

  return (
    <div
      className="fixed inset-0 z-[140] bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Preview ${venue.name}`}
    >
      <div
        className="bg-white rounded-3xl max-w-2xl w-full overflow-hidden shadow-2xl border border-[#ECECEF] my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Hero Image */}
        <div className="relative h-56 sm:h-64 bg-gray-900">
          <img
            src={venue.coverImageUrl || venue.bannerImageUrl}
            alt={venue.name}
            className="w-full h-full object-cover opacity-90"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close preview"
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-black/60 hover:bg-primary text-white flex items-center justify-center transition-colors"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="absolute bottom-4 left-5 right-5 text-white space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-[10px] font-extrabold uppercase tracking-wider">
              <span className="px-2 py-0.5 rounded-full bg-primary text-white">
                {venue.venueType?.replace(/_/g, ' ')}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-white/20 backdrop-blur-xs">
                {venue.setting?.replace(/_/g, ' ')}
              </span>
              {venue.trendingQualified && (
                <span className="px-2 py-0.5 rounded-full bg-rose-500 text-white">Trending</span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl sm:text-2xl font-black">{venue.name}</h2>
              {venue.verified && <BadgeCheck className="w-5 h-5 text-sky-400 shrink-0" />}
            </div>
            <p className="text-xs text-gray-200 flex items-center gap-2">
              <MapPin className="w-3.5 h-3.5 text-primary" />
              <span>{venue.locality}, {venue.city}</span>
              {venue.reviewCount > 0 && (
                <span className="inline-flex items-center gap-1 ml-2 font-bold text-amber-300">
                  <Star className="w-3.5 h-3.5 fill-amber-300" />
                  {Number(venue.averageRating).toFixed(1)} ({venue.reviewCount})
                </span>
              )}
            </p>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 space-y-5">
          {/* Overview */}
          <div className="space-y-2">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-brandText-muted">Pub Overview</h3>
            <p className="text-xs sm:text-sm text-brandText-secondary leading-relaxed">
              {venue.description || `${venue.name} in ${venue.locality} — curated nightlife, live music & table hospitality.`}
            </p>
          </div>

          {/* Pub Highlights */}
          {(venue.vibeTags?.length > 0 || venue.facilities?.length > 0) && (
            <div className="space-y-2">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-brandText-muted flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-primary" />
                <span>Pub Highlights & Vibe</span>
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {(venue.vibeTags || []).map((tag, i) => (
                  <span key={`v-${i}`} className="px-2.5 py-1 rounded-lg bg-primary/10 text-primary text-[11px] font-bold">
                    {tag}
                  </span>
                ))}
                {(venue.facilities || []).slice(0, 5).map((fac, i) => (
                  <span key={`f-${i}`} className="px-2.5 py-1 rounded-lg bg-gray-100 text-brandText text-[11px] font-semibold">
                    {fac}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Next Event & Live Ticket Counts (No Seat Numbers) */}
          {nextEvent && (
            <div className="p-4 rounded-2xl bg-gray-50 border border-[#ECECEF] space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-[10px] font-extrabold uppercase text-primary block">Featured Party / Night</span>
                  <h4 className="text-sm font-extrabold text-brandText">{nextEvent.title}</h4>
                </div>
                <span className="text-sm font-black text-brandText">
                  {venue.startingPrice > 0 ? `From ${formatCurrency(venue.startingPrice)}` : 'Free Entry'}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs text-brandText-secondary">
                <span className="inline-flex items-center gap-1"><Calendar className="w-3.5 h-3.5 text-primary" /> {nextEvent.eventDate}</span>
                <span className="inline-flex items-center gap-1"><Clock className="w-3.5 h-3.5 text-primary" /> Doors {nextEvent.doorsOpenTime?.slice(0, 5)}</span>
                {headliner && (
                  <span className="inline-flex items-center gap-1"><Music2 className="w-3.5 h-3.5 text-primary" /> {headliner.artistName}</span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
                <span className="inline-flex items-center gap-1 font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full">
                  <Ticket className="w-3.5 h-3.5" />
                  {availPasses} passes available
                </span>
                {availTables > 0 && (
                  <span className="inline-flex items-center gap-1 font-bold text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full">
                    <UtensilsCrossed className="w-3.5 h-3.5" />
                    {availTables} VIP tables open
                  </span>
                )}
              </div>
            </div>
          )}

          <div className="flex items-center gap-2 text-[11px] text-brandText-secondary">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>
              <strong>{venue.ageEligibility || '21+ Only'}</strong> • {venue.dressCode || 'Smart Casual'} • Pass numbers issued on confirmation (general/zone entry, no seat numbers).
            </span>
          </div>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
            <Link
              to={`/events/venues/${venue.slug}`}
              onClick={onClose}
              className="flex-1 py-2.5 px-4 rounded-xl border border-[#ECECEF] hover:bg-gray-50 text-xs font-extrabold text-brandText flex items-center justify-center gap-1.5"
            >
              <span>Full Venue, Gallery & Timeline</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            {nextEvent && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onPlanSquad?.(venue);
                  }}
                  className="py-2.5 px-4 rounded-xl bg-gray-900 hover:bg-black text-white text-xs font-bold flex items-center justify-center gap-1.5"
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>Plan Squad</span>
                </button>
                <Link
                  to={`/events/nightlife/${nextEvent.slug}/book`}
                  onClick={onClose}
                  className="py-2.5 px-5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-sm"
                >
                  <Ticket className="w-3.5 h-3.5" />
                  <span>Book Passes</span>
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
export default NightlifeQuickViewModal;

