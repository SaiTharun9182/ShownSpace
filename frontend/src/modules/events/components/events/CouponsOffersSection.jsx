import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Tag, Sparkles, Copy, Check, ArrowRight, Clock, ShieldCheck, Ticket } from 'lucide-react';
import { Link } from 'react-router-dom';
import { couponGiftCardService } from '../../services/couponGiftCardService';
import { formatCurrency } from '../../utils/currency';
import { useAppStore } from '../../store/appStore';

export function CouponsOffersSection({ onSelectCoupon }) {
  const { addToast } = useAppStore();
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [copiedCode, setCopiedCode] = useState(null);

  useEffect(() => {
    let mounted = true;
    async function loadCoupons() {
      const data = await couponGiftCardService.getCoupons();
      if (mounted) {
        setCoupons(data);
        setLoading(false);
      }
    }
    loadCoupons();
    return () => {
      mounted = false;
    };
  }, []);

  const handleCopy = (code) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    addToast({
      title: 'Promo Code Copied! 🎟️',
      message: `Coupon "${code}" copied. Use it during checkout to save!`,
      type: 'success'
    });
    setTimeout(() => setCopiedCode(null), 2500);
  };

  return (
    <div className="space-y-8 pb-8">
      {/* Promo Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-primary-900 via-rose-950 to-primary-950 p-6 sm:p-8 text-white relative overflow-hidden shadow-lg border border-primary/20">
        <div className="absolute right-0 top-0 w-64 h-64 bg-primary/20 blur-3xl pointer-events-none" />
        <div className="relative z-10 max-w-xl space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md text-rose-200 text-xs font-bold">
            <Tag className="w-3.5 h-3.5 text-rose-300" />
            <span>Active Verified Promotional Discounts</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-black">
            Exclusive Coupons & Event Perks
          </h2>
          <p className="text-xs sm:text-sm text-gray-300">
            Apply verified coupon codes during ticket selection and checkout to claim instant discounts on music concerts, comedy nights, VIP decks, and movies.
          </p>
        </div>
      </div>

      {/* Grid of Coupons */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {coupons.map((coupon) => {
          const isCopied = copiedCode === coupon.code;
          return (
            <motion.div
              key={coupon.code}
              whileHover={{ y: -3 }}
              className="bg-white rounded-3xl border border-border/80 shadow-card p-5 flex flex-col justify-between space-y-4 hover:border-primary/50 transition-all group"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-rose-50 text-rose-600 border border-rose-200">
                    {coupon.badge || 'Event Offer'}
                  </span>
                  <span className="text-[11px] font-bold text-emerald-600 flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Verified</span>
                  </span>
                </div>

                <div>
                  <h3 className="text-sm font-extrabold text-brandText group-hover:text-primary transition-colors">
                    {coupon.description}
                  </h3>
                  <p className="text-[11px] text-brandText-secondary mt-1">
                    {coupon.discountType === 'FIXED'
                      ? `Flat ₹${coupon.discountValue} savings on orders over ₹${coupon.minimumOrderAmount || 0}`
                      : `${coupon.discountValue}% instant discount (Max savings: ₹${coupon.maxDiscountAmount || 500})`}
                  </p>
                </div>
              </div>

              {/* Code Box with Copy CTA */}
              <div className="pt-3 border-t border-dashed border-border/80 flex items-center justify-between gap-2">
                <div className="px-3 py-1.5 rounded-xl bg-gray-50 border border-border font-mono font-black text-xs text-brandText tracking-wider">
                  {coupon.code}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopy(coupon.code)}
                    className="px-3 py-1.5 rounded-xl bg-primary-50 text-primary hover:bg-primary hover:text-white text-xs font-bold transition-all flex items-center gap-1.5"
                  >
                    {isCopied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>

                  <Link
                    to="/events"
                    className="p-1.5 rounded-xl text-brandText-secondary hover:text-primary hover:bg-gray-100 transition-colors"
                    title="Use this coupon on events"
                  >
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

