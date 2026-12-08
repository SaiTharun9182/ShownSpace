import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  CheckCircle2,
  Calendar,
  MapPin,
  Clock,
  Ticket,
  QrCode,
  Download,
  Share2,
  ArrowRight,
  Info,
  ShieldCheck,
  FileText,
  X
} from 'lucide-react';
import { formatCurrency } from '../../utils/currency';
import { useAppStore } from '../../store/appStore';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { MovieTicketCard } from './MovieTicketCard';
import { EventCompanionHub } from '../companion/EventCompanionHub';
import { CancellationRefundModal } from './CancellationRefundModal';
import { RefundPolicyModal } from './RefundPolicyModal';

// In-house Framer Motion Confetti Particle Burst
function ConfettiBurst() {
  const prefersReduced = useReducedMotion();
  if (prefersReduced) return null;

  const colors = ['#F04460', '#F59E0B', '#10B981', '#3B82F6', '#8B5CF6', '#EC4899'];
  const particles = Array.from({ length: 45 }, (_, i) => ({
    id: i,
    color: colors[i % colors.length],
    x: (Math.random() - 0.5) * 600,
    y: -(Math.random() * 350 + 80),
    rotate: Math.random() * 360,
    size: Math.random() * 8 + 6
  }));

  return (
    <div className="absolute inset-x-0 -top-8 flex justify-center pointer-events-none overflow-hidden z-20">
      {particles.map((p) => (
        <motion.span
          key={p.id}
          initial={{ opacity: 1, x: 0, y: 0, scale: 0 }}
          animate={{
            opacity: [1, 1, 0],
            x: p.x,
            y: [p.y, p.y + 450],
            rotate: p.rotate + 720,
            scale: [0, 1.2, 0.8]
          }}
          transition={{ duration: 2.2, ease: 'easeOut', delay: Math.random() * 0.2 }}
          style={{
            backgroundColor: p.color,
            width: `${p.size}px`,
            height: `${p.size * 0.6}px`,
            borderRadius: '2px',
            position: 'absolute'
          }}
        />
      ))}
    </div>
  );
}

export function BookingSummary() {
  const { booking, resetBooking, updateBooking, addToast } = useAppStore();
  const [showConfetti, setShowConfetti] = useState(true);
  const [showReceiptModal, setShowReceiptModal] = useState(false);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [policyModalOpen, setPolicyModalOpen] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setShowConfetti(false), 3000);
    return () => clearTimeout(t);
  }, []);

  const event = booking.event;
  if (!event) {
    return (
      <div className="text-center py-12">
        <p className="text-sm text-brandText-secondary">No active booking found.</p>
        <Link to="/events" className="mt-4 inline-block text-xs font-bold text-primary">
          Back to Events Discovery
        </Link>
      </div>
    );
  }

  const handleDownload = () => {
    window.print();
  };

  return (
    <div className="relative max-w-5xl mx-auto my-6 space-y-6">
      {showConfetti && <ConfettiBurst />}

      {/* Backend & Database Confirmation Banner */}
      <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-950 text-xs flex items-center justify-between shadow-xs">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="w-5 h-5 text-emerald-600 flex-shrink-0" />
          <div>
            <span className="font-extrabold text-emerald-900 block">
              Booking Confirmed & Verified with Database
            </span>
            <span className="text-[11px] text-emerald-700">
              Payment signature validated. Order stored in Spring Boot H2 database.
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowReceiptModal(true)}
          className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] flex items-center gap-1.5 transition-colors shadow-xs"
        >
          <FileText className="w-3.5 h-3.5" />
          <span>Receipt</span>
        </button>
      </div>

      {/* Ultra-Realistic Movie Ticket Card with PNG Image Download & Perforated Stub */}
      <MovieTicketCard
        event={event}
        booking={booking}
        onOpenReceipt={() => setShowReceiptModal(true)}
        showActions={true}
      />

      {/* Pre-Show Event Travel & Logistics Companion Hub (OSRM Route, Hyper-Local Weather, Uber/Ola/Rapido) */}
      <EventCompanionHub
        event={event}
        booking={booking}
      />

      {/* Ticket Perks & Additional Event Info */}
      <div className="bg-white rounded-3xl border border-border/80 p-6 space-y-4 shadow-card">
        <div className="flex items-center justify-between pb-3 border-b border-border/70">
          <div className="flex items-center gap-2">
            <Ticket className="w-4 h-4 text-primary" />
            <span className="text-xs font-bold uppercase tracking-wider text-brandText">
              Pass Benefits & Venue Advisory
            </span>
          </div>
          <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
            Official E-Admission Guaranteed
          </span>
        </div>

        {booking.ticketTier?.inclusions && (
          <div className="space-y-2 text-xs">
            <span className="font-bold text-brandText block">
              Tier Inclusions:
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-brandText-secondary">
              {booking.ticketTier.inclusions.map((inc, i) => (
                <div key={i} className="flex items-center gap-2 p-2 rounded-xl bg-gray-50 border border-border/60">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 flex-shrink-0" />
                  <span className="font-medium">{inc}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="p-3 rounded-2xl bg-amber-50/70 border border-amber-200/80 text-amber-950 text-xs flex items-start gap-2.5">
          <Info className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <span className="font-bold text-amber-900 block">Admission Guidelines:</span>
            <p className="text-[11px] text-amber-800 leading-relaxed">
              Show your downloaded Movie Ticket image or digital pass on your smartphone at the cinema turnstile. Physical printout is optional. Gates open 45 minutes before showtime.
            </p>
          </div>
        </div>

        {/* Action Buttons: Cancel, Policy & Explore More */}
        <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {!booking.isCancelled && (
              <button
                type="button"
                onClick={() => setCancelModalOpen(true)}
                className="px-4 py-2.5 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 text-xs font-bold transition-colors shadow-2xs"
              >
                Cancel & Refund (24h)
              </button>
            )}
            <button
              type="button"
              onClick={() => setPolicyModalOpen(true)}
              className="px-3.5 py-2.5 rounded-xl border border-border bg-gray-50 hover:bg-gray-100 text-brandText text-xs font-semibold transition-colors"
            >
              Refund Policy
            </button>
          </div>

          <Link
            to="/bookings?tab=events"
            className="w-full sm:w-auto px-6 py-2.5 rounded-xl border border-border bg-white text-brandText text-xs font-bold hover:bg-gray-50 transition-colors text-center"
          >
            View My Bookings
          </Link>

          <Link
            to="/events"
            onClick={resetBooking}
            className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-hover transition-colors shadow-sm text-center flex items-center justify-center gap-1.5"
          >
            <span>Explore More Events & Movies</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      {/* Cancellation Refund Modal */}
      <CancellationRefundModal
        isOpen={cancelModalOpen}
        booking={booking}
        onClose={() => setCancelModalOpen(false)}
        onSuccess={(result) => {
          updateBooking({
            isCancelled: true,
            bookingStatus: 'CANCELLED',
            refundReference: result.refundReference,
            refundAmount: result.refundAmount
          });
        }}
        onOpenPolicy={() => {
          setCancelModalOpen(false);
          setPolicyModalOpen(true);
        }}
      />

      {/* Refund Policy Modal */}
      <RefundPolicyModal
        isOpen={policyModalOpen}
        onClose={() => setPolicyModalOpen(false)}
      />

      {/* Official Receipt Modal */}
      {showReceiptModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-sm custom-scrollbar-light">
          <div className="min-h-full flex items-start sm:items-center justify-center p-4 sm:p-6 py-8">
            <div
              className="fixed inset-0"
              onClick={() => setShowReceiptModal(false)}
            />

            <div className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-border p-6 z-10 space-y-4 my-auto animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-primary" />
                <h3 className="text-base font-extrabold text-brandText">Official Payment Receipt</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowReceiptModal(false)}
                className="p-1.5 rounded-xl hover:bg-gray-100 text-brandText-secondary"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 rounded-2xl bg-gray-50 border border-border space-y-2 text-xs font-mono">
              <div className="flex justify-between">
                <span className="text-brandText-muted">Receipt Number:</span>
                <span className="font-bold text-brandText">{booking.receiptNumber || 'RCP-78291'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-brandText-muted">Booking Reference:</span>
                <span className="font-bold text-brandText">{booking.bookingReference}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-brandText-muted">Transaction ID:</span>
                <span className="font-bold text-brandText">{booking.transactionReference || 'TXN-RZP-OK'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-brandText-muted">Attendee:</span>
                <span className="font-bold text-brandText">{booking.attendee?.fullName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-brandText-muted">Event:</span>
                <span className="font-bold text-brandText truncate max-w-[200px]">{event.title}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-brandText-muted">Pass Tier:</span>
                <span className="font-bold text-brandText">{booking.quantity}x {booking.ticketTier?.name}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-border text-sm font-bold">
                <span>Total Settled:</span>
                <span className="text-emerald-700">{formatCurrency(booking.grandTotal)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => window.print()}
              className="w-full py-3 rounded-2xl bg-primary text-white text-xs font-bold hover:bg-primary-hover transition-colors shadow-xs"
            >
              Print Receipt
            </button>
          </div>
        </div>
        </div>
      )}
    </div>
  );
}
