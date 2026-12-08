import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Calendar, MapPin, Ticket, Clock, Check, ArrowRight, ShieldCheck, Sparkles, Users } from 'lucide-react';
import { Modal } from '../common/Modal';
import { WishlistButton } from '../common/WishlistButton';
import { ShareButton } from '../common/ShareButton';
import { formatCurrency } from '../../utils/currency';
import { useAppStore } from '../../store/appStore';
import { useRoomsStore } from '../../store/roomsStore';

export function QuickViewModal() {
  const { quickViewEvent, closeQuickView } = useAppStore();
  const openCreateModal = useRoomsStore((s) => s.openCreateModal);

  if (!quickViewEvent) return null;

  return (
    <Modal
      isOpen={!!quickViewEvent}
      onClose={closeQuickView}
      maxWidth="max-w-3xl"
      showClose={true}
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 -mt-2">
        {/* Left: Event Media */}
        <div className="relative rounded-2xl overflow-hidden aspect-[4/5] bg-gray-100 shadow-sm">
          <img
            src={quickViewEvent.posterUrl}
            alt={quickViewEvent.title}
            className="w-full h-full object-cover"
          />
          <div className="absolute top-3 left-3">
            <span className="px-2.5 py-1 rounded-lg bg-black/60 backdrop-blur-md text-white text-[10px] font-bold uppercase tracking-wider">
              {quickViewEvent.category.name}
            </span>
          </div>
          <div className="absolute top-3 right-3 flex items-center gap-1.5">
            <WishlistButton eventId={quickViewEvent.id} eventTitle={quickViewEvent.title} size="sm" />
            <ShareButton
              title={quickViewEvent.title}
              url={`${window.location.origin}/events/${quickViewEvent.slug}`}
              size="sm"
            />
          </div>
        </div>

        {/* Right: Key Details & Quick Actions */}
        <div className="flex flex-col justify-between space-y-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="text-xs font-bold text-primary uppercase tracking-wider">
                {quickViewEvent.city}
              </span>
              <span className="text-xs text-brandText-muted">•</span>
              <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                {quickViewEvent.sampleAvailability}
              </span>
            </div>

            <h3 className="text-xl font-extrabold text-brandText leading-snug">
              {quickViewEvent.title}
            </h3>

            <div className="mt-3 space-y-2 text-xs text-brandText-secondary">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-primary" />
                <span className="font-semibold text-brandText">{quickViewEvent.dateTime}</span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-brandText-muted" />
                <span>{quickViewEvent.duration} • {quickViewEvent.ageRestriction}</span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-brandText-muted" />
                <span>{quickViewEvent.venue}, {quickViewEvent.neighborhood}</span>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-border/80">
              <h5 className="text-xs font-bold uppercase tracking-wider text-brandText mb-1.5">
                Event Highlights
              </h5>
              <div className="space-y-1">
                {quickViewEvent.highlights?.slice(0, 3).map((hl, i) => (
                  <div key={i} className="flex items-start gap-2 text-xs text-brandText-secondary">
                    <Check className="w-3.5 h-3.5 text-primary flex-shrink-0 mt-0.5" />
                    <span className="line-clamp-1">{hl.title}: {hl.description}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-border/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="text-[10px] text-brandText-muted uppercase tracking-wider font-semibold block">
                Starting from
              </span>
              <span className="text-xl font-extrabold text-brandText">
                {formatCurrency(quickViewEvent.startingPrice)}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Link
                to={`/events/${quickViewEvent.slug}`}
                onClick={closeQuickView}
                className="px-3 py-2 rounded-xl border border-border text-xs font-semibold text-brandText hover:bg-gray-50 transition-colors"
              >
                Full Details
              </Link>

              <Link
                to={`/events/${quickViewEvent.slug}/tickets`}
                onClick={closeQuickView}
                className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-hover shadow-md shadow-primary/20 transition-all flex items-center gap-1.5"
              >
                <Ticket className="w-4 h-4" />
                Book Tickets
              </Link>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
}
