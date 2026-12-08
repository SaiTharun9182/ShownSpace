import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Sparkles, ChevronRight } from 'lucide-react';
import { useAppStore } from '../../store/appStore';

export function AdBanner({
  ad,
  variant = 'inline', // 'inline' | 'floating'
  className = ''
}) {
  const { hideAd, isAdHidden, openSponsorModal } = useAppStore();
  const [dismissed, setDismissed] = useState(false);

  if (!ad || dismissed || isAdHidden(ad.id)) {
    return null;
  }

  const handleDismiss = (e) => {
    e.stopPropagation();
    setDismissed(true);
    hideAd(ad.id);
  };

  return (
    <div
      aria-label="Advertisement Banner"
      className={`relative w-full rounded-2xl border border-border/80 bg-gradient-to-r from-primary-50/70 via-white to-primary-50/50 shadow-sm p-3.5 flex items-center justify-between gap-3 overflow-hidden cursor-pointer group hover:border-primary/30 transition-all ${className}`}
      onClick={() => openSponsorModal(ad)}
    >
      <div className="flex items-center gap-3 min-w-0">
        {/* Ad icon or mini thumbnail */}
        <div className="w-10 h-10 rounded-xl bg-primary text-white flex-shrink-0 flex items-center justify-center font-bold text-xs shadow-sm">
          <Sparkles className="w-5 h-5" />
        </div>

        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-[9px] font-bold uppercase tracking-wider text-primary bg-primary-100/60 px-1.5 py-0.5 rounded">
              Sponsored
            </span>
            <span className="text-xs font-bold text-brandText truncate">
              {ad.advertiser}
            </span>
          </div>
          <p className="text-xs text-brandText-secondary truncate mt-0.5">
            {ad.headline} — {ad.body}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 flex-shrink-0">
        <span className="hidden sm:inline-flex items-center text-xs font-semibold text-primary group-hover:translate-x-0.5 transition-transform">
          {ad.ctaLabel || 'Learn More'}
          <ChevronRight className="w-4 h-4 ml-0.5" />
        </span>

        <button
          type="button"
          onClick={handleDismiss}
          className="p-1 rounded-md text-brandText-muted hover:text-brandText hover:bg-black/5 transition-colors"
          aria-label="Dismiss banner ad"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
