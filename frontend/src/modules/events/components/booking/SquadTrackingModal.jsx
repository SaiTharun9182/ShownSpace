import React from 'react';
import {
  X,
  Users,
  CheckCircle2,
  Clock,
  MapPin,
  Calendar,
  Ticket,
  ShieldCheck,
  RotateCcw,
  Navigation,
  ArrowRight,
  ExternalLink,
  Armchair,
  DollarSign
} from 'lucide-react';
import { formatCurrency } from '../../utils/currency';

export function SquadTrackingModal({
  isOpen,
  onClose,
  booking,
  onViewPasses,
  onOpenMaps,
  onCancelBooking
}) {
  if (!isOpen || !booking) return null;

  const isConfirmed = booking.bookingStatus === 'CONFIRMED';
  const isCancelled = booking.bookingStatus === 'CANCELLED';

  const confirmedDate = booking.confirmedAt ? new Date(booking.confirmedAt) : new Date(booking.createdAt || Date.now());
  const now = new Date();
  const hoursElapsed = Math.floor((now.getTime() - confirmedDate.getTime()) / (1000 * 60 * 60));
  const hoursRemaining = Math.max(0, 24 - hoursElapsed);
  const canCancel = isConfirmed && hoursElapsed < 24;

  const members = booking.members || [];
  const seats = Array.isArray(booking.seats) ? booking.seats : (booking.seats ? [booking.seats] : []);

  const steps = [
    {
      id: 1,
      title: 'Squad Room Created & Showtime Selected',
      description: `Room "${booking.roomName || 'Squad Room'}" #${booking.roomCode || 'GROUP'} configured for ${booking.eventTitle}.`,
      timestamp: booking.createdAt ? new Date(booking.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Completed',
      status: 'completed'
    },
    {
      id: 2,
      title: 'Squad Seats Locked & Members Confirmed',
      description: seats.length > 0
        ? `${members.length || booking.quantity} passes reserved (${seats.join(', ')}) with exclusive lock.`
        : `${booking.quantity} general admission passes assigned to squad guests.`,
      timestamp: 'Verified',
      status: 'completed'
    },
    {
      id: 3,
      title: 'Payment Authorized & Settled',
      description: `Mode: ${booking.paymentMode === 'pay_for_everyone' ? 'Pay for Everyone (Host Settled Full)' : 'Split Payment (Equally Shared)'}. Total: ${formatCurrency(booking.grandTotal)}.`,
      timestamp: booking.confirmedAt ? new Date(booking.confirmedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Settled',
      status: isCancelled ? 'refunded' : 'completed'
    },
    {
      id: 4,
      title: isCancelled ? '100% Refund Processed' : '24-Hour Full Refund Protection',
      description: isCancelled
        ? `Order cancelled. 100% refund of ${formatCurrency(booking.refundAmount || booking.grandTotal)} initiated (${booking.refundReference || 'RFND-SQD'}). All seats restored to inventory.`
        : canCancel
        ? `${hoursRemaining} hours remaining in your 100% refund grace window. Seats can be released with instant fund reversal.`
        : '24-hour grace window completed. Non-refundable gate admission passes active.',
      timestamp: isCancelled ? 'Refunded' : `${hoursRemaining}h left`,
      status: isCancelled ? 'refunded' : canCancel ? 'active' : 'completed'
    },
    {
      id: 5,
      title: 'Venue Gate Entry Scan',
      description: `Present individual QR gate tokens at ${booking.venue || 'Event Venue'}. Doors open 1 hour prior to showtime.`,
      timestamp: booking.eventDate || 'Show Day',
      status: isCancelled ? 'cancelled' : 'upcoming'
    }
  ];

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/75 backdrop-blur-sm custom-scrollbar-light">
      <div className="min-h-full flex items-start sm:items-center justify-center p-3 sm:p-6 py-8">
        <div className="fixed inset-0" onClick={onClose} />

        <div className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-border p-6 sm:p-8 z-10 space-y-6 my-auto animate-in fade-in zoom-in-95">
          {/* Header */}
          <div className="flex items-center justify-between pb-4 border-b border-border">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-primary/10 to-primary/20 text-primary flex items-center justify-center">
                <Users className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-extrabold text-brandText">Squad Booking Live Tracker</h3>
                  <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded-full bg-primary-50 text-primary border border-primary/20">
                    {booking.roomCode || 'SQUAD'}
                  </span>
                </div>
                <p className="text-xs text-brandText-secondary">
                  Ref: <strong className="font-mono text-brandText">{booking.bookingReference}</strong> • {booking.roomName || 'Group Room'}
                </p>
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

          {/* Booking Overview Card */}
          <div className="p-4 rounded-2xl bg-gray-50 border border-border space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-primary block">
                  Event & Venue
                </span>
                <h4 className="text-base font-black text-brandText">{booking.eventTitle}</h4>
                <div className="flex flex-wrap items-center gap-3 text-xs text-brandText-secondary">
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-primary" />
                    {booking.eventDate || 'Upcoming'}
                  </span>
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-brandText-muted" />
                    {booking.venue || 'Hyderabad Venue'}
                  </span>
                </div>
              </div>

              <div className="text-right">
                <span className="text-[10px] uppercase font-bold text-brandText-muted block">
                  Total Settled
                </span>
                <span className="text-xl font-black text-brandText block">
                  {formatCurrency(booking.grandTotal)}
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full inline-block bg-emerald-100 text-emerald-800">
                  {booking.quantity} Squad Attendees
                </span>
              </div>
            </div>

            {/* Squad Members Quick Chips */}
            {members.length > 0 && (
              <div className="pt-2 border-t border-border/70 flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-semibold text-brandText-secondary">Guests:</span>
                {members.map((m, idx) => (
                  <span
                    key={m.id || idx}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs bg-white border border-border shadow-2xs font-medium text-brandText"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    <span>{m.name}</span>
                    {m.isHost && (
                      <span className="text-[9px] bg-amber-100 text-amber-800 font-bold px-1 rounded">Host</span>
                    )}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Timeline Tracking Progression */}
          <div className="space-y-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-brandText-secondary">
              Milestone Progression & Policy Tracking
            </h4>

            <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-border">
              {steps.map((step) => {
                const isStepCompleted = step.status === 'completed';
                const isStepActive = step.status === 'active';
                const isStepRefunded = step.status === 'refunded';

                return (
                  <div key={step.id} className="relative group">
                    <div
                      className={`absolute -left-6 top-0.5 w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all ${
                        isStepRefunded
                          ? 'bg-rose-500 border-rose-500 text-white'
                          : isStepCompleted
                          ? 'bg-emerald-500 border-emerald-500 text-white shadow-xs'
                          : isStepActive
                          ? 'bg-amber-400 border-amber-400 text-black animate-pulse'
                          : 'bg-white border-gray-300 text-gray-300'
                      }`}
                    >
                      {isStepRefunded ? (
                        <RotateCcw className="w-3 h-3" />
                      ) : isStepCompleted ? (
                        <CheckCircle2 className="w-3 h-3" />
                      ) : (
                        <span className="w-1.5 h-1.5 rounded-full bg-current" />
                      )}
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-brandText">{step.title}</span>
                        <span className="text-[10px] font-mono text-brandText-muted bg-gray-100 px-2 py-0.5 rounded-md">
                          {step.timestamp}
                        </span>
                      </div>
                      <p className="text-xs text-brandText-secondary leading-relaxed">
                        {step.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Action Footer */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-border">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  if (onViewPasses) onViewPasses(booking);
                }}
                className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-black font-extrabold text-xs flex items-center gap-1.5 shadow-sm transition-all"
              >
                <Ticket className="w-3.5 h-3.5 text-black" />
                <span>View Squad Passes</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  if (onOpenMaps) onOpenMaps(booking);
                }}
                className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs flex items-center gap-1.5 shadow-sm transition-all"
              >
                <Navigation className="w-3.5 h-3.5 text-white" />
                <span>Venue Route & Maps</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              {canCancel && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    if (onCancelBooking) onCancelBooking(booking);
                  }}
                  className="px-3.5 py-2.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs flex items-center gap-1.5 transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Cancel Squad Passes (24h)</span>
                </button>
              )}

              {booking.roomId && (
                <a
                  href={`/rooms/${booking.roomId}`}
                  className="px-3.5 py-2.5 rounded-xl border border-border bg-gray-50 hover:bg-gray-100 text-brandText font-semibold text-xs flex items-center gap-1.5 transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-primary" />
                  <span>Squad Room</span>
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

