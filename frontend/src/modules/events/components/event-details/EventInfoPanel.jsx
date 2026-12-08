import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Ticket, CheckCircle2, ChevronDown, ShieldCheck, Zap, Users } from 'lucide-react';
import { formatCurrency } from '../../utils/currency';
import { useRoomsStore } from '../../store/roomsStore';

export function EventInfoPanel({ event }) {
  const { openCreateModal } = useRoomsStore();
  const [selectedTier, setSelectedTier] = useState(event?.ticketTypes?.[0] || null);
  const [expandedTierId, setExpandedTierId] = useState(event?.ticketTypes?.[0]?.id || null);

  if (!event || !event.ticketTypes) return null;

  const toggleExpand = (id, tier) => {
    setExpandedTierId(expandedTierId === id ? null : id);
    setSelectedTier(tier);
  };

  // Squad Booking is strictly conditional on whether the selected event supports group booking:
  // - Event explicitly supports squad booking (squadBookingEnabled === true)
  // - Booking is active and available (not sold out, not closed)
  // - Valid venue and ticket types exist
  const isSquadBookingEligible = Boolean(
    (event?.squadBookingEnabled ?? event?.supportsSquadBooking) === true &&
    event?.bookingStatus !== 'sold_out' &&
    event?.bookingStatus !== 'closed' &&
    event?.sampleAvailability !== 'Sold Out' &&
    event?.venue &&
    (event?.ticketTiers?.length > 0 || event?.ticketTypes?.length > 0 || event?.startingPrice > 0)
  );

  return (
    <>
      {/* Desktop Sticky Panel */}
      <div className="hidden lg:block sticky top-24 w-full bg-white rounded-3xl border border-border/80 shadow-card p-6 space-y-5">
        <div className="flex items-center justify-between pb-3 border-b border-border">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-primary">
              Select Ticket Tier
            </span>
            <p className="text-xs text-brandText-secondary mt-0.5">
              Instant digital reservation
            </p>
          </div>
          <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
            {event.sampleAvailability}
          </span>
        </div>

        {/* Tier Cards with Accordion Inclusions */}
        <div className="space-y-3">
          {event.ticketTypes.map((tier) => {
            const isSelected = selectedTier?.id === tier.id;
            const isExpanded = expandedTierId === tier.id;

            return (
              <div
                key={tier.id}
                onClick={() => setSelectedTier(tier)}
                className={`rounded-2xl border transition-all cursor-pointer overflow-hidden ${
                  isSelected
                    ? 'border-primary bg-primary-50/20 shadow-xs'
                    : 'border-border/80 hover:border-gray-300 bg-white'
                }`}
              >
                <div className="p-4 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h4 className="text-sm font-bold text-brandText truncate">
                        {tier.name}
                      </h4>
                      {tier.badge && (
                        <span className="text-[9px] font-bold uppercase tracking-wider bg-rose-100 text-primary px-1.5 py-0.5 rounded">
                          {tier.badge}
                        </span>
                      )}
                    </div>
                    <span className="text-base font-extrabold text-brandText mt-1 block">
                      {formatCurrency(tier.price)}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleExpand(tier.id, tier);
                    }}
                    className="p-1 rounded-lg text-brandText-muted hover:text-brandText transition-colors"
                    aria-label="Toggle inclusions"
                  >
                    <ChevronDown
                      className={`w-4 h-4 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                    />
                  </button>
                </div>

                {/* Expanded Inclusions List */}
                <AnimatePresence>
                  {isExpanded && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="px-4 pb-3 pt-1 border-t border-border/50 bg-gray-50/50 text-xs text-brandText-secondary space-y-1.5"
                    >
                      <p className="text-[11px] font-medium text-brandText-muted">{tier.description}</p>
                      {tier.inclusions?.map((inc, i) => (
                        <div key={i} className="flex items-start gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0 mt-0.5" />
                          <span>{inc}</span>
                        </div>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>

        {/* Actions: Proceed to Individual Tickets & Squad Booking */}
        <div className="pt-3 border-t border-border space-y-2.5">
          <Link
            to={`/events/${event.slug}/tickets?tier=${selectedTier?.id || ''}`}
            className="w-full py-3.5 rounded-2xl bg-primary text-white font-bold text-sm hover:bg-primary-hover shadow-md shadow-primary/25 hover:shadow-primary/40 transition-all flex items-center justify-center gap-2 text-center"
          >
            <Ticket className="w-4 h-4" />
            <span>Proceed to Ticket Selection</span>
          </Link>

          {/* Shared Booking: Shown only for eligible events */}
          {isSquadBookingEligible && (
            <button
              type="button"
              onClick={() => openCreateModal(event, selectedTier)}
              className="w-full py-3 rounded-2xl border-2 border-primary/40 bg-gradient-to-r from-primary-50/60 to-primary-50/20 text-primary font-bold text-xs hover:bg-primary-50 hover:border-primary transition-all flex items-center justify-center gap-2 text-center shadow-2xs"
            >
              <Users className="w-4 h-4 text-primary" />
              <span>Shared Booking</span>
            </button>
          )}

          <div className="mt-2 flex items-center justify-center gap-1.5 text-[11px] text-brandText-muted">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>Official sample tickets • 10-minute hold timer</span>
          </div>
        </div>
      </div>

      {/* Mobile Fixed Bottom Booking Bar */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 bg-white/95 backdrop-blur-md border-t border-border p-3.5 z-40 flex items-center justify-between shadow-2xl gap-2">
        <div>
          <span className="text-[10px] text-brandText-muted uppercase tracking-wider font-semibold block">
            From
          </span>
          <span className="text-base font-black text-brandText">
            {formatCurrency(event.startingPrice)}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {/* Mobile Shared Booking: Shown only for eligible events */}
          {isSquadBookingEligible && (
            <button
              type="button"
              onClick={() => openCreateModal(event, selectedTier)}
              className="px-3.5 py-2 rounded-xl border border-primary/40 text-primary font-bold text-xs hover:bg-primary-50 transition-colors flex items-center gap-1.5 shadow-2xs"
            >
              <Users className="w-3.5 h-3.5" />
              <span>Shared Booking</span>
            </button>
          )}

          <Link
            to={`/events/${event.slug}/tickets`}
            className="px-5 py-2 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-hover shadow-md transition-all flex items-center gap-1.5"
          >
            <Ticket className="w-4 h-4" />
            <span>Book</span>
          </Link>
        </div>
      </div>
    </>
  );
}
