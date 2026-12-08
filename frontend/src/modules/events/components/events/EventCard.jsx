import React, { useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Calendar, MapPin, Eye, Ticket, Sparkles, Clock, Flame, Languages, Users } from 'lucide-react';
import { WishlistButton } from '../common/WishlistButton';
import { ShareButton } from '../common/ShareButton';
import { formatCurrency } from '../../utils/currency';
import { getCountdownBadgeText, isEventRunningToday } from '../../utils/dateTime';
import { useAppStore } from '../../store/appStore';
import { useRoomsStore } from '../../store/roomsStore';
import { useReducedMotion } from '../../hooks/useReducedMotion';

export function EventCard({ event, viewMode = 'grid' }) {
  const navigate = useNavigate();
  const { openQuickView, addRecentlyViewed } = useAppStore();
  const { openCreateModal } = useRoomsStore();
  const prefersReduced = useReducedMotion();
  const [isHovered, setIsHovered] = useState(false);
  const [hoverTimeout, setHoverTimeout] = useState(null);
  const [showBannerPreview, setShowBannerPreview] = useState(false);

  // 3D tilt coordinates
  const cardRef = useRef(null);
  const [rotateX, setRotateX] = useState(0);
  const [rotateY, setRotateY] = useState(0);

  const isList = viewMode === 'list';
  const countdownText = getCountdownBadgeText(event.isoDate);

  const handleMouseMove = (e) => {
    if (prefersReduced || isList || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    const rX = ((y - centerY) / centerY) * -5; // max 5 deg tilt
    const rY = ((x - centerX) / centerX) * 5;
    setRotateX(rX);
    setRotateY(rY);
  };

  const handleMouseEnter = () => {
    setIsHovered(true);
    // After 350ms of hovering, crossfade to banner preview
    const t = setTimeout(() => {
      setShowBannerPreview(true);
    }, 350);
    setHoverTimeout(t);
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    setShowBannerPreview(false);
    setRotateX(0);
    setRotateY(0);
    if (hoverTimeout) clearTimeout(hoverTimeout);
  };

  const handleCardClick = () => {
    addRecentlyViewed(event);
  };

  const availabilityBadgeColors = {
    'Filling Fast': 'bg-amber-500 text-white',
    'Almost Sold Out': 'bg-rose-500 text-white',
    'Limited Seats': 'bg-orange-500 text-white',
    'Available': 'bg-emerald-600 text-white'
  };

  /* ================= LIST VIEW VARIANT ================= */
  if (isList) {
    return (
      <div
        className="group relative flex flex-col sm:flex-row bg-white rounded-2xl border border-border/80 shadow-card hover:shadow-card-hover transition-all duration-300 overflow-hidden"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        {/* Poster Thumbnail */}
        <div className="relative w-full sm:w-56 h-48 sm:h-auto overflow-hidden bg-gray-100 flex-shrink-0">
          <img
            src={event.posterUrl}
            alt={event.title}
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />

          {/* Badges */}
          <div className="absolute top-2.5 left-2.5 flex flex-col gap-1">
            {isEventRunningToday(event) ? (
              <span className="px-2 py-0.5 rounded-md bg-gradient-to-r from-rose-600 to-primary text-white text-[10px] font-bold shadow-sm flex items-center gap-1">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75" />
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-white" />
                </span>
                Running Today
              </span>
            ) : countdownText ? (
              <span className="px-2 py-0.5 rounded-md bg-rose-600 text-white text-[10px] font-bold shadow-sm flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {countdownText}
              </span>
            ) : null}
            {event.promoted && (
              <span className="px-2 py-0.5 rounded-md bg-black/70 backdrop-blur-sm text-white text-[10px] font-bold">
                Promoted
              </span>
            )}
          </div>

          {/* Favorite & Share */}
          <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
            <WishlistButton eventId={event.id} eventTitle={event.title} size="sm" />
            <ShareButton
              title={event.title}
              url={`${window.location.origin}/events/${event.slug}`}
              size="sm"
            />
          </div>
        </div>

        {/* Content details */}
        <div className="flex-1 p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span className="text-xs font-bold uppercase tracking-wider text-primary">
                {event.category.name}
              </span>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  availabilityBadgeColors[event.sampleAvailability] || 'bg-gray-200 text-gray-800'
                }`}
              >
                {event.sampleAvailability}
              </span>
            </div>

            <Link
              to={`/events/${event.slug}`}
              onClick={handleCardClick}
              className="text-lg font-bold text-brandText hover:text-primary transition-colors line-clamp-1"
            >
              {event.title}
            </Link>

            <div className="mt-2 space-y-1 text-xs text-brandText-secondary">
              <div className="flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-brandText-muted" />
                <span>{event.dateTime}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-brandText-muted" />
                <span className="truncate">{event.venue}, {event.neighborhood}, {event.city}</span>
              </div>
              {event.language && (
                <div className="flex items-center gap-1.5 pt-0.5">
                  <Languages className="w-3.5 h-3.5 text-primary flex-shrink-0" />
                  <span className="text-brandText-secondary font-medium">{event.language}</span>
                </div>
              )}
            </div>

            {/* Performer tags */}
            {event.performers && event.performers.length > 0 && (
              <div className="mt-3 flex items-center gap-1.5 text-xs text-brandText-secondary">
                <span className="text-brandText-muted font-medium">Featuring:</span>
                <span className="font-semibold text-brandText truncate">
                  {event.performers.map((p) => p.name).join(', ')}
                </span>
              </div>
            )}
          </div>

          <div className="mt-4 pt-3 border-t border-border/60 flex items-center justify-between">
            <div>
              <span className="text-[11px] text-brandText-muted block">Starting from</span>
              <span className="text-base font-extrabold text-brandText">
                {formatCurrency(event.startingPrice)}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => openQuickView(event)}
                className="px-3 py-1.5 rounded-xl border border-border text-brandText text-xs font-semibold hover:bg-gray-50 transition-colors inline-flex items-center gap-1"
              >
                <Eye className="w-3.5 h-3.5" />
                Quick View
              </button>
              <Link
                to={`/events/${event.slug}/tickets`}
                className="px-4 py-1.5 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primary-hover shadow-sm transition-all inline-flex items-center gap-1"
              >
                <Ticket className="w-3.5 h-3.5" />
                Book Now
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* ================= PORTRAIT GRID VARIANT (3D TILT & HOVER CROSSFADE) ================= */
  return (
    <motion.div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      style={{
        transformStyle: 'preserve-3d',
        transform: `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`
      }}
      className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-border/80 bg-white shadow-card transition-all duration-300 hover:shadow-card-hover"
    >
      {/* Poster / Banner Crossfade container */}
      <div className="relative aspect-[4/5] w-full overflow-hidden bg-gray-100">
        <Link to={`/events/${event.slug}`} onClick={handleCardClick} className="block w-full h-full">
          {/* Main Portrait Poster */}
          <img
            src={event.posterUrl}
            alt={event.title}
            loading="lazy"
            className={`w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ${
              showBannerPreview ? 'opacity-0' : 'opacity-100'
            }`}
          />

          {/* Crossfaded Banner Preview on Hover */}
          {showBannerPreview && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.3 }}
              className="absolute inset-0 bg-cover bg-center"
              style={{ backgroundImage: `url(${event.bannerUrl || event.posterUrl})` }}
            >
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent flex flex-col justify-end p-4 text-white">
                <span className="text-[10px] font-bold uppercase tracking-wider text-rose-300 mb-1">
                  Preview Synopsis
                </span>
                <p className="text-xs line-clamp-3 leading-relaxed text-gray-200">
                  {event.description}
                </p>
                <div className="mt-2 flex items-center justify-between text-[11px] font-semibold text-white/90">
                  <span>{event.duration}</span>
                  <span>{event.ageRestriction}</span>
                </div>
              </div>
            </motion.div>
          )}
        </Link>

        {/* Top Badges */}
        <div className="absolute top-3 left-3 flex flex-col gap-1.5 pointer-events-none z-10">
          {isEventRunningToday(event) ? (
            <span className="px-2.5 py-1 rounded-lg bg-gradient-to-r from-rose-600 to-primary text-white text-[10px] font-extrabold shadow-md flex items-center gap-1.5">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-white" />
              </span>
              Running Today
            </span>
          ) : countdownText ? (
            <span className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-[10px] font-extrabold shadow-md flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {countdownText}
            </span>
          ) : null}
          {event.promoted && (
            <span className="px-2 py-0.5 rounded-md bg-black/60 backdrop-blur-md text-white text-[9px] font-bold uppercase tracking-wider">
              Promoted
            </span>
          )}
          {event.featured && (
            <span className="px-2 py-0.5 rounded-md bg-amber-500 text-white text-[9px] font-bold uppercase tracking-wider flex items-center gap-0.5">
              <Sparkles className="w-2.5 h-2.5" /> Featured
            </span>
          )}
        </div>

        {/* Top Right Floating Actions: Wishlist & Share */}
        <div className="absolute top-3 right-3 flex items-center gap-1.5 z-10">
          <WishlistButton eventId={event.id} eventTitle={event.title} size="sm" />
          <ShareButton
            title={event.title}
            url={`${window.location.origin}/events/${event.slug}`}
            size="sm"
          />
        </div>

        {/* Quick Actions on Card Hover */}
        <div className="absolute bottom-3 inset-x-3 z-10 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              openQuickView(event);
            }}
            className="flex-1 py-2 rounded-xl bg-white/95 backdrop-blur-md text-brandText font-semibold text-xs shadow-lg hover:bg-white hover:text-primary transition-all flex items-center justify-center gap-1"
          >
            <Eye className="w-3.5 h-3.5 text-primary" />
            <span>Preview</span>
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              openCreateModal(event);
            }}
            className="flex-1 py-2 rounded-xl bg-primary/95 backdrop-blur-md text-white font-bold text-xs shadow-lg hover:bg-primary transition-all flex items-center justify-center gap-1"
          >
            <Users className="w-3.5 h-3.5" />
            <span>Plan Squad</span>
          </button>
        </div>
      </div>

      {/* Card Info Body */}
      <div className="p-4 flex-1 flex flex-col justify-between">
        <div>
          {/* Category & Availability tag */}
          <div className="flex items-center justify-between gap-1 mb-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-primary truncate">
              {event.category.name}
            </span>
            <span
              className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${
                availabilityBadgeColors[event.sampleAvailability] || 'bg-gray-100 text-gray-700'
              }`}
            >
              {event.sampleAvailability}
            </span>
          </div>

          {/* Title */}
          <Link
            to={`/events/${event.slug}`}
            onClick={handleCardClick}
            className="text-sm font-bold text-brandText hover:text-primary transition-colors line-clamp-2 leading-snug"
          >
            {event.title}
          </Link>

          {/* Date & Venue */}
          <div className="mt-2 space-y-1 text-xs text-brandText-secondary">
            <div className="flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-brandText-muted flex-shrink-0" />
              <span className="truncate">{event.dateTime}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-brandText-muted flex-shrink-0" />
              <span className="truncate">{event.venue}, {event.city}</span>
            </div>
            {event.language && (
              <div className="flex items-center gap-1.5 pt-0.5">
                <Languages className="w-3.5 h-3.5 text-primary flex-shrink-0" />
                <span className="truncate text-brandText-secondary text-[11px] font-medium">{event.language}</span>
              </div>
            )}
          </div>
        </div>

        {/* Bottom Price and Book Action */}
        <div className="mt-4 pt-3 border-t border-border/60 flex items-center justify-between">
          <div>
            <span className="text-[10px] text-brandText-muted block uppercase tracking-wider font-semibold">
              From
            </span>
            <span className="text-sm font-extrabold text-brandText">
              {formatCurrency(event.startingPrice)}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <Link
              to={`/events/${event.slug}/tickets`}
              className="px-3.5 py-1.5 rounded-xl bg-primary text-white font-bold text-xs hover:bg-primary-hover transition-all shadow-xs flex items-center gap-1"
            >
              <Ticket className="w-3.5 h-3.5" />
              Book
            </Link>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
