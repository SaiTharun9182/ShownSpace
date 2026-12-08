import React, { useState, useEffect } from 'react';
import { ShieldCheck, Clock, Info, Tag, Gift } from 'lucide-react';
import { formatCurrency, calculateBreakdown } from '../../utils/currency';

export function PriceBreakdown({
  tier,
  quantity = 1,
  showTimer = true,
  timerSeconds = 600,
  onTimerExpire,
  discount = 0,
  promoCode = '',
  giftCardDeduction = 0,
  giftCardCode = ''
}) {
  const [secondsLeft, setSecondsLeft] = useState(timerSeconds);

  useEffect(() => {
    if (!showTimer || secondsLeft <= 0) return;
    const interval = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          onTimerExpire?.();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [showTimer, secondsLeft, onTimerExpire]);

  const minutes = Math.floor(secondsLeft / 60);
  const remainingSeconds = secondsLeft % 60;
  const formattedTime = `${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;

  const basePrice = tier ? tier.price : 0;
  const { subtotal, serviceFee, gst, grandTotal } = calculateBreakdown(basePrice, quantity);
  const finalPayable = Math.max(0, grandTotal - (discount || 0) - (giftCardDeduction || 0));

  return (
    <div className="bg-white rounded-3xl border border-border/80 shadow-card p-6 space-y-4">
      {/* Hold timer banner */}
      {showTimer && (
        <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200/80 flex items-center justify-between text-xs text-amber-900">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-amber-600 flex-shrink-0 animate-pulse" />
            <div>
              <span className="font-bold">Demo Ticket Hold Timer</span>
              <p className="text-[10px] text-amber-700">Simulated session lock</p>
            </div>
          </div>
          <span className="font-mono font-bold text-sm bg-white px-2.5 py-1 rounded-xl shadow-xs border border-amber-200">
            {formattedTime}
          </span>
        </div>
      )}

      <h4 className="text-sm font-bold uppercase tracking-wider text-brandText border-b border-border/70 pb-3">
        Payment Summary
      </h4>

      {/* Itemized lines */}
      <div className="space-y-2.5 text-xs text-brandText-secondary">
        <div className="flex items-center justify-between">
          <span>
            {tier?.name || 'Selected Tier'} × {quantity}
          </span>
          <span className="font-semibold text-brandText">
            {formatCurrency(subtotal)}
          </span>
        </div>

        {subtotal > 0 && (
          <>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1">
                Platform Convenience Fee (4%)
              </span>
              <span className="font-semibold text-brandText">
                {formatCurrency(serviceFee)}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1">
                GST on Fee (18%)
              </span>
              <span className="font-semibold text-brandText">
                {formatCurrency(gst)}
              </span>
            </div>
          </>
        )}

        {/* Promo Code Discount */}
        {discount > 0 && (
          <div className="flex items-center justify-between text-rose-600 bg-rose-50/70 p-2 rounded-xl border border-rose-200/60 font-semibold">
            <span className="flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5" />
              <span>Coupon Discount ({promoCode || 'PROMO'})</span>
            </span>
            <span className="font-bold font-mono">
              -{formatCurrency(discount)}
            </span>
          </div>
        )}

        {/* Gift Card Deduction */}
        {giftCardDeduction > 0 && (
          <div className="flex items-center justify-between text-emerald-700 bg-emerald-50/70 p-2 rounded-xl border border-emerald-200/60 font-semibold">
            <span className="flex items-center gap-1.5">
              <Gift className="w-3.5 h-3.5" />
              <span>Gift Card Balance ({giftCardCode || 'CARD'})</span>
            </span>
            <span className="font-bold font-mono">
              -{formatCurrency(giftCardDeduction)}
            </span>
          </div>
        )}
      </div>

      {/* Total line */}
      <div className="pt-3 border-t border-border flex items-center justify-between">
        <div>
          <span className="text-xs font-bold text-brandText">Final Payable Amount</span>
          <p className="text-[10px] text-brandText-muted">Includes taxes, fees & applied discounts</p>
        </div>
        <span className="text-xl font-black text-brandText">
          {formatCurrency(finalPayable)}
        </span>
      </div>

      {/* Security Note */}
      <div className="pt-2 flex items-center gap-2 text-[11px] text-emerald-700">
        <ShieldCheck className="w-4 h-4 flex-shrink-0" />
        <span>Demonstration checkout • No payment charged</span>
      </div>
    </div>
  );
}
