import React, { useEffect, useState } from 'react';
import { Check, Copy, Popcorn, TicketPercent } from 'lucide-react';
import { CouponInfo, fetchCoupons } from '../../services/api';

/** Offers card: live coupons from the backend plus the snack-combo upsell that exists at checkout. */
export const OffersPanel: React.FC = () => {
  const [coupons, setCoupons] = useState<CouponInfo[]>([]);
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    fetchCoupons()
      .then((c) => alive && setCoupons(c))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  const copy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      /* clipboard can be blocked; still show the code */
    }
    setCopied(code);
    window.setTimeout(() => setCopied((c) => (c === code ? null : c)), 1500);
  };

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
      <h3 className="flex items-center gap-2 text-sm font-extrabold text-white mb-3">
        <TicketPercent className="w-4 h-4 text-rose-500" />
        Offers for you
      </h3>

      <div className="space-y-2">
        {coupons.map((c) => (
          <div key={c.id} className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-rose-800/60 bg-rose-950/20 px-3 py-2">
            <div className="min-w-0">
              <p className="text-xs font-bold text-white truncate">{c.description || `${c.discountPercent}% off`}</p>
              <p className="text-[10px] text-slate-400">
                {c.discountPercent}% off{Number(c.minimumAmount) > 0 ? ` on orders above ₹${Number(c.minimumAmount)}` : ''}
              </p>
            </div>
            <button
              onClick={() => copy(c.code)}
              className="flex-shrink-0 inline-flex items-center gap-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 px-2 py-1 text-[11px] font-mono font-bold text-rose-300"
              title="Copy code, then paste it at checkout"
            >
              {copied === c.code ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
              {c.code}
            </button>
          </div>
        ))}

        <div className="flex items-center gap-3 rounded-xl border border-amber-800/40 bg-amber-950/20 px-3 py-2">
          <Popcorn className="w-5 h-5 text-amber-400 flex-shrink-0" />
          <div className="min-w-0">
            <p className="text-xs font-bold text-white">Snack combo at checkout</p>
            <p className="text-[10px] text-slate-400">Large salted popcorn + 600 ml drink for ₹250</p>
          </div>
        </div>
      </div>
    </section>
  );
};
