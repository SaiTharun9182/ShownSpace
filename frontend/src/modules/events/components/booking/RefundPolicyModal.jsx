import React from 'react';
import { ShieldCheck, Clock, RefreshCw, AlertCircle, X, CheckCircle2, FileText, ArrowRight } from 'lucide-react';

export function RefundPolicyModal({ isOpen, onClose }) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-sm transition-opacity custom-scrollbar-light">
      <div className="min-h-full flex items-start sm:items-center justify-center p-4 sm:p-6 py-8">
        <div
          className="fixed inset-0"
          onClick={onClose}
        />

        <div className="relative w-full max-w-xl bg-white rounded-3xl shadow-2xl border border-border p-6 sm:p-8 z-10 space-y-6 my-auto animate-in fade-in zoom-in-95">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-extrabold text-brandText">Cancellation & Refund Policy</h3>
              <p className="text-xs text-brandText-secondary">Tendy & Trendy Tickets Booking Guarantee</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-gray-100 text-brandText-secondary transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 24-Hour Policy Rule Callout */}
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-950 space-y-2">
          <div className="flex items-center gap-2 font-bold text-amber-900 text-sm">
            <Clock className="w-4 h-4 text-amber-600" />
            <span>Strict 24-Hour Cancellation Window</span>
          </div>
          <p className="text-xs text-amber-800 leading-relaxed">
            All tickets confirmed through our native payment gateway are eligible for a <strong>100% full refund</strong> if requested within <strong>24 hours of booking confirmation</strong>.
          </p>
        </div>

        {/* Timeline Visualization */}
        <div className="space-y-3">
          <h4 className="text-xs font-bold uppercase tracking-wider text-brandText-muted">Policy Timeline</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-1">
              <div className="flex items-center gap-1.5 text-emerald-800 font-bold text-xs">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>0 – 24 Hours Post-Booking</span>
              </div>
              <span className="text-lg font-black text-emerald-700 block">100% Refundable</span>
              <p className="text-[11px] text-emerald-800 leading-normal">
                Full ticket amount, convenience fees, and taxes refunded. Tier tickets automatically released back to public availability.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-rose-50/70 border border-rose-200 space-y-1">
              <div className="flex items-center gap-1.5 text-rose-800 font-bold text-xs">
                <AlertCircle className="w-4 h-4 text-rose-600" />
                <span>After 24 Hours</span>
              </div>
              <span className="text-lg font-black text-rose-700 block">Non-Refundable</span>
              <p className="text-[11px] text-rose-800 leading-normal">
                To protect event artists and prevent last-minute vacancy, tickets cannot be cancelled after 24 hours of reservation.
              </p>
            </div>
          </div>
        </div>

        {/* Detailed Terms */}
        <div className="space-y-2.5 text-xs text-brandText-secondary bg-gray-50 p-4 rounded-2xl border border-border">
          <h5 className="font-bold text-brandText text-xs">Refund Methods & Processing Times:</h5>
          <ul className="space-y-1.5 list-disc list-inside text-[11px] leading-relaxed">
            <li><strong>UPI & NetBanking:</strong> Refund credit reflects in 2–4 hours into your bank account.</li>
            <li><strong>Credit & Debit Cards:</strong> Reversed to the issuing bank within 3–5 business days.</li>
            <li><strong>Gift Cards:</strong> Instantly restored to the gift card code balance with immediate reuse capability.</li>
            <li><strong>Event Postponement or Cancellation:</strong> 100% automatic refund processed irrespective of elapsed time.</li>
          </ul>
        </div>

        {/* Footer */}
        <div className="flex justify-end pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-2.5 rounded-xl bg-primary text-white font-bold text-xs hover:bg-primary-hover transition-colors shadow-xs"
          >
            I Understand
          </button>
        </div>
      </div>
      </div>
    </div>
  );
}

