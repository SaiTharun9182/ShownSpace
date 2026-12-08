import React, { useState, useEffect } from 'react';
import PropTypes from 'prop-types';
import { Tag, Sparkles, Copy, Check, Gift } from 'lucide-react';
import { couponGiftCardService } from '../../services/couponGiftCardService';
import { useAppStore } from '../../store/appStore';

export function EventOffersCard({ event }) {
  const { addToast } = useAppStore();
  const [coupons, setCoupons] = useState([]);
  const [copiedCode, setCopiedCode] = useState(null);

  useEffect(() => {
    let mounted = true;
    async function loadOffers() {
      const categorySlug = event?.category?.slug || '';
      const list = await couponGiftCardService.getCoupons(categorySlug);
      if (mounted) {
        setCoupons(list.slice(0, 3)); // show top 3 offers
      }
    }
    if (event) {
      loadOffers();
    }
    return () => {
      mounted = false;
    };
  }, [event]);

  if (!coupons || coupons.length === 0) return null;

  const handleCopy = (code) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    addToast({
      title: 'Promo Code Copied!',
      message: `Use code ${code} during checkout to apply discount.`,
      type: 'success'
    });
    setTimeout(() => setCopiedCode(null), 2000);
  };

  return (
    <div className="rounded-3xl border border-[#D6A34A]/25 bg-[#101F35] p-6 shadow-card space-y-4">
      <div className="flex items-center justify-between pb-3 border-b border-border">
        <div className="flex items-center gap-2">
          <Tag className="w-5 h-5 text-primary" />
          <h3 className="text-base font-bold text-brandText">Event Offers & Promo Codes</h3>
        </div>
        <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-[#D6A34A]/15 text-[#F2B45C]">
          Save on Passes
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {coupons.map((c) => {
          const isCopied = copiedCode === c.code;
          return (
            <div
              key={c.code}
              className="p-3.5 rounded-2xl bg-gradient-to-br from-[#152842] via-[#101F35] to-[#0C1B2E] border border-[#D6A34A]/20 flex flex-col justify-between space-y-2.5 hover:border-[#D6A34A]/50 transition-colors"
            >
              <div>
                <span className="text-[9px] font-black uppercase tracking-wider text-[#F2B45C] bg-[#D6A34A]/15 px-1.5 py-0.5 rounded">
                  {c.badge || 'Promo'}
                </span>
                <p className="text-xs font-bold text-brandText mt-1.5 line-clamp-2">
                  {c.description}
                </p>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-dashed border-border/70">
                <span className="font-mono font-black text-xs text-primary">{c.code}</span>
                <button
                  type="button"
                  onClick={() => handleCopy(c.code)}
                  className="px-2.5 py-1 rounded-lg bg-[#152842] border border-[#D6A34A]/25 hover:bg-primary hover:text-white hover:border-primary text-[11px] font-bold text-[#F8F6F0] transition-all flex items-center gap-1 shadow-2xs"
                >
                  {isCopied ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-600" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>Apply</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

EventOffersCard.propTypes = {
  event: PropTypes.object
};

