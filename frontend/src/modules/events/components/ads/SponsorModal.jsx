import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShieldCheck, Info, X, ExternalLink, Sparkles } from 'lucide-react';
import { useAppStore } from '../../store/appStore';
import { Modal } from '../common/Modal';

export function SponsorModal() {
  const { activeSponsorModalAd, closeSponsorModal } = useAppStore();

  if (!activeSponsorModalAd) return null;

  return (
    <Modal
      isOpen={!!activeSponsorModalAd}
      onClose={closeSponsorModal}
      maxWidth="max-w-md"
      title="Sponsor Information"
    >
      <div className="space-y-5">
        {/* Ad preview card */}
        <div className="rounded-2xl overflow-hidden border border-border shadow-sm bg-gradient-to-br from-gray-50 to-white">
          <div className="relative aspect-video w-full bg-gray-100 overflow-hidden">
            <img
              src={activeSponsorModalAd.image}
              alt={activeSponsorModalAd.advertiser}
              className="w-full h-full object-cover"
              onError={(e) => {
                e.target.style.display = 'none';
              }}
            />
            <div className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-black/70 backdrop-blur-md text-white text-xs font-semibold">
              {activeSponsorModalAd.badge || 'Sponsored'}
            </div>
          </div>

          <div className="p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-primary">
                {activeSponsorModalAd.advertiser}
              </span>
              <span className="text-[11px] text-brandText-muted">Fictional Demo Brand</span>
            </div>
            <h4 className="text-base font-bold text-brandText">
              {activeSponsorModalAd.headline}
            </h4>
            <p className="text-xs text-brandText-secondary leading-relaxed">
              {activeSponsorModalAd.body}
            </p>
          </div>
        </div>

        {/* Demo Notice Alert */}
        <div className="p-3.5 rounded-xl bg-amber-50/80 border border-amber-200 text-amber-900 text-xs flex items-start gap-2.5">
          <Info className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold">This is a demonstration advertisement.</p>
            <p className="text-amber-800 leading-relaxed">
              Tendy & Trendy Tickets includes context-aware mock ad placements for testing and presentation purposes. No real transactions, external tracking scripts, or real-world brands are connected to this demo.
            </p>
          </div>
        </div>

        {/* Action button */}
        <div className="flex justify-end pt-2">
          <button
            type="button"
            onClick={closeSponsorModal}
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-primary text-white text-sm font-semibold hover:bg-primary-hover shadow-sm transition-all text-center"
          >
            Got it, return to Tendy & Trendy Tickets
          </button>
        </div>
      </div>
    </Modal>
  );
}
