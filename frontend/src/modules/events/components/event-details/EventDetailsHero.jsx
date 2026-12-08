import React from 'react';
import { Link } from 'react-router-dom';
import { Calendar, MapPin, Clock, Globe, Shield, Ticket, Heart, Sparkles, UserCheck, Users } from 'lucide-react';
import { WishlistButton } from '../common/WishlistButton';
import { ShareButton } from '../common/ShareButton';
import { AnimatedCounter } from '../common/AnimatedCounter';
import { formatCurrency } from '../../utils/currency';
import { getCountdownBadgeText } from '../../utils/dateTime';
import { useRoomsStore } from '../../store/roomsStore';

export function EventDetailsHero({ event }) {
  const openCreateModal = useRoomsStore((s) => s.openCreateModal);

  if (!event) return null;

  const countdownText = getCountdownBadgeText(event?.isoDate);

  const isSquadBookingEligible = Boolean(
    (event?.squadBookingEnabled ?? event?.supportsSquadBooking) === true &&
    event?.bookingStatus !== 'sold_out' &&
    event?.bookingStatus !== 'closed' &&
    (event?.startingPrice > 0 || (event?.ticketTiers && event.ticketTiers.length > 0))
  );

  return (
    <div className="relative rounded-3xl overflow-hidden bg-white border border-border/80 shadow-card">
      {/* Top Banner Cover Image */}
      <div className="relative w-full h-64 sm:h-80 lg:h-96 bg-gray-900 overflow-hidden">
        <img
          src={event.bannerUrl || event.posterUrl}
          alt={event.title}
          className="w-full h-full object-cover filter brightness-[0.7] object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-gray-950 via-gray-950/30 to-transparent" />

        {/* Floating Category & Countdown Tags */}
        <div className="absolute top-4 left-4 flex flex-wrap gap-2">
          <span className="px-3 py-1 rounded-full bg-white/20 backdrop-blur-md text-white text-xs font-bold uppercase tracking-wider">
            {event.category.name}
          </span>
          {countdownText && (
            <span className="px-3 py-1 rounded-full bg-rose-600 text-white text-xs font-bold uppercase tracking-wider flex items-center gap-1 shadow-md">
              <Clock className="w-3.5 h-3.5" />
              {countdownText}
            </span>
          )}
        </div>

        {/* Floating Wishlist & Share */}
        <div className="absolute top-4 right-4 flex items-center gap-2">
          <WishlistButton eventId={event.id} eventTitle={event.title} size="md" />
          <ShareButton
            title={event.title}
            url={window.location.href}
            size="md"
          />
        </div>
      </div>

      {/* Hero Meta Info Strip */}
      <div className="p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-border">
          <div className="space-y-3 max-w-3xl">
            <div className="flex items-center gap-3">
              <span className="text-xs font-bold uppercase tracking-wider text-primary">
                {event.city} • {event.neighborhood}
              </span>
              <span className="text-xs text-brandText-muted">|</span>
              <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">
                {event.sampleAvailability}
              </span>
              <span className="text-xs text-brandText-muted hidden sm:inline">|</span>
              <div className="hidden sm:flex items-center gap-1 text-xs text-brandText-secondary">
                <UserCheck className="w-3.5 h-3.5 text-primary" />
                <AnimatedCounter value={event.interestedCount} suffix=" people interested" />
              </div>
            </div>

            <h1 className="text-2xl sm:text-4xl font-extrabold text-brandText leading-tight tracking-tight">
              {event.title}
            </h1>

            {/* Quick Meta Pills */}
            <div className="flex flex-wrap items-center gap-y-2 gap-x-4 text-xs sm:text-sm text-brandText-secondary pt-1">
              <div className="flex items-center gap-1.5 font-semibold text-brandText">
                <Calendar className="w-4 h-4 text-primary flex-shrink-0" />
                <span>{event.dateTime}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-brandText-muted flex-shrink-0" />
                <span>{event.duration}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Globe className="w-4 h-4 text-brandText-muted flex-shrink-0" />
                <span>{event.language}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Shield className="w-4 h-4 text-brandText-muted flex-shrink-0" />
                <span>{event.ageRestriction}</span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 text-xs text-brandText-secondary pt-1">
              <MapPin className="w-4 h-4 text-primary flex-shrink-0" />
              <span>{event.venue}, {event.address}</span>
            </div>
          </div>

          {/* Quick Booking CTA Box (Desktop) */}
          <div className="flex lg:flex-col items-center lg:items-end justify-between gap-4 pt-4 lg:pt-0 border-t lg:border-t-0 border-border/80">
            <div className="text-left lg:text-right">
              <span className="text-xs text-brandText-muted font-medium block">Starting from</span>
              <span className="text-2xl sm:text-3xl font-black text-brandText">
                {formatCurrency(event.startingPrice)}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {isSquadBookingEligible && (
                <button
                  type="button"
                  onClick={() => openCreateModal(event)}
                  className="px-4 py-3 rounded-2xl border border-primary/30 bg-primary/5 hover:bg-primary/10 text-primary text-xs sm:text-sm font-bold transition-all flex items-center gap-2 shadow-sm"
                  title="Shared Booking for this event"
                >
                  <Users className="w-4 h-4" />
                  <span>Shared Booking</span>
                </button>
              )}

              <Link
                to={`/events/${event.slug}/tickets`}
                className="px-6 sm:px-8 py-3 rounded-2xl bg-primary text-white text-xs sm:text-sm font-bold hover:bg-primary-hover shadow-lg shadow-primary/25 hover:shadow-primary/40 transition-all flex items-center gap-2"
              >
                <Ticket className="w-4 h-4" />
                <span>Book Tickets</span>
              </Link>
            </div>
          </div>
        </div>

        {/* Interested Counter Strip on Mobile */}
        <div className="sm:hidden pt-3 flex items-center gap-2 text-xs text-brandText-secondary">
          <UserCheck className="w-4 h-4 text-primary" />
          <AnimatedCounter value={event.interestedCount} suffix=" people interested in attending" />
        </div>
      </div>
    </div>
  );
}
