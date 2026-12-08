import React, { useState } from 'react';
import PropTypes from 'prop-types';
import { motion, AnimatePresence } from 'framer-motion';
import { HelpCircle, X, ExternalLink, ChevronLeft, ChevronRight } from 'lucide-react';
import { useAppStore } from '../../store/appStore';
import { useAdRotation } from '../../hooks/useAdRotation';
import { useReducedMotion } from '../../hooks/useReducedMotion';

export function AdSlot({
  ads = [],
  size = 'square', // 'square' | 'skyscraper'
  disableRotation = false,
  className = ''
}) {
  const { hideAd, isAdHidden, openSponsorModal } = useAppStore();
  const prefersReduced = useReducedMotion();
  const [showTooltip, setShowTooltip] = useState(false);
  const [imgError, setImgError] = useState(false);

  // Filter out any ad in the set that has been hidden in the current session
  const visibleAds = ads.filter((ad) => !isAdHidden(ad.id));

  const {
    currentAd,
    currentIndex,
    totalAds,
    nextAd,
    prevAd,
    goToAd,
    containerProps
  } = useAdRotation({
    ads: visibleAds,
    intervalMs: 8500,
    disableRotation: disableRotation || prefersReduced
  });

  if (!currentAd) {
    return null;
  }

  // Set fixed CSS container dimensions to guarantee ZERO Cumulative Layout Shift (CLS)
  const isSkyscraper = size === 'skyscraper';
  const containerHeightClass = isSkyscraper ? 'h-[360px]' : 'h-[190px]';
  const widthClass = 'w-full';

  return (
    <div
      aria-label="Advertisement"
      role="region"
      className={`relative ${widthClass} ${containerHeightClass} rounded-2xl border border-border/80 bg-white shadow-sm flex flex-col justify-between overflow-hidden group select-none transition-shadow hover:shadow-card ${className}`}
      {...containerProps}
    >
      {/* Top Header Bar: Sponsored Tag & Tooltips */}
      <div className="flex items-center justify-between px-2.5 py-1.5 bg-gray-50/90 border-b border-border/60 text-[10px] text-brandText-secondary z-20">
        <div className="flex items-center gap-1.5">
          <span className="font-semibold uppercase tracking-wider text-[9px] px-1.5 py-0.5 rounded bg-gray-200/70 text-gray-700">
            Sponsored
          </span>

          {/* Why this ad? tooltip toggle */}
          <div className="relative">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setShowTooltip(!showTooltip);
              }}
              onMouseEnter={() => setShowTooltip(true)}
              onMouseLeave={() => setShowTooltip(false)}
              className="text-brandText-muted hover:text-brandText p-0.5 rounded transition-colors"
              aria-label="Why this ad?"
            >
              <HelpCircle className="w-3 h-3" />
            </button>

            {/* Tooltip Popup */}
            <AnimatePresence>
              {showTooltip && (
                <motion.div
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 5 }}
                  className="absolute left-0 top-full mt-1 w-44 p-2 bg-gray-900 text-white rounded-lg shadow-xl text-[10px] leading-tight z-50 pointer-events-none"
                >
                  Demonstration ad placement tailored to the current event context.
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Hide this ad button */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            hideAd(currentAd.id);
          }}
          className="text-brandText-muted hover:text-rose-500 p-0.5 rounded hover:bg-rose-50 transition-colors"
          title="Hide this ad"
          aria-label="Hide advertisement"
        >
          <X className="w-3 h-3" />
        </button>
      </div>

      {/* Rotating Creative Card Body */}
      <div
        onClick={() => openSponsorModal(currentAd)}
        className="flex-1 flex flex-col cursor-pointer relative overflow-hidden"
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={currentAd.id}
            initial={prefersReduced || disableRotation ? false : { opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={prefersReduced || disableRotation ? false : { opacity: 0, scale: 1.02 }}
            transition={{ duration: 0.35 }}
            className="flex-1 flex flex-col justify-between"
          >
            {/* Visual media */}
            <div className={`relative ${isSkyscraper ? 'h-40' : 'h-20'} w-full overflow-hidden bg-gradient-to-br ${currentAd.fallbackGradient || 'from-gray-800 to-gray-900'}`}>
              {!imgError && currentAd.image ? (
                <img
                  src={currentAd.image}
                  alt={currentAd.headline}
                  loading="lazy"
                  onError={() => setImgError(true)}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center p-3 text-white text-center">
                  <span className="text-xs font-semibold">{currentAd.advertiser}</span>
                </div>
              )}
              {/* Overlay Badge */}
              {currentAd.badge && (
                <span className="absolute bottom-2 left-2 px-1.5 py-0.5 rounded-md bg-black/60 backdrop-blur-sm text-[10px] text-white font-medium">
                  {currentAd.badge}
                </span>
              )}
            </div>

            {/* Text description */}
            <div className="p-3 flex-1 flex flex-col justify-between space-y-2">
              <div>
                <p className="text-[11px] font-bold text-primary truncate uppercase tracking-tight">
                  {currentAd.advertiser}
                </p>
                <h5 className="text-xs font-bold text-brandText leading-tight line-clamp-2 mt-0.5">
                  {currentAd.headline}
                </h5>
                <p className="text-[11px] text-brandText-secondary line-clamp-2 mt-1 leading-relaxed">
                  {currentAd.body}
                </p>
              </div>

              {/* Call to action */}
              <div className="pt-1">
                <span className="inline-flex items-center justify-center w-full px-2 py-1.5 text-[11px] font-semibold text-primary bg-primary-50 rounded-lg group-hover:bg-primary group-hover:text-white transition-colors duration-200">
                  {currentAd.ctaLabel}
                  <ExternalLink className="w-3 h-3 ml-1" />
                </span>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Rotation indicator dots if multiple creatives exist */}
      {totalAds > 1 && !disableRotation && (
        <div className="flex items-center justify-center gap-2 py-1.5 bg-gray-50/50 border-t border-border/50">
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              prevAd();
            }}
            aria-label="Previous sponsored ad"
            className="grid h-6 w-6 place-items-center rounded-md text-brandText-muted hover:bg-white hover:text-brandText"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <div className="flex items-center justify-center gap-1">
            {ads.map((ad, idx) => (
              <button
                key={ad.id}
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  goToAd(idx);
                }}
                aria-label={`Show sponsored ad ${idx + 1}`}
                aria-current={idx === currentIndex}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  idx === currentIndex ? 'w-3 bg-primary' : 'w-1.5 bg-gray-300 hover:bg-gray-400'
                }`}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              nextAd();
            }}
            aria-label="Next sponsored ad"
            className="grid h-6 w-6 place-items-center rounded-md text-brandText-muted hover:bg-white hover:text-brandText"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}

AdSlot.propTypes = {
  size: PropTypes.oneOf(['square', 'skyscraper'])
};
