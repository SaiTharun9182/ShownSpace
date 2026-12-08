import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Ticket, AlertCircle } from 'lucide-react';
import { StepIndicator } from '../components/booking/StepIndicator';
import { CheckoutForm } from '../components/booking/CheckoutForm';
import { BookingSummary } from '../components/booking/BookingSummary';
import { useAppStore } from '../store/appStore';

export function CheckoutPage() {
  const navigate = useNavigate();
  const { booking } = useAppStore();
  const [isSummaryView, setIsSummaryView] = useState(booking.isConfirmed || false);

  if (!booking.event || !booking.ticketTier) {
    return (
      <div className="py-20 text-center space-y-4 max-w-md mx-auto">
        <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-600 mx-auto flex items-center justify-center">
          <Ticket className="w-7 h-7" />
        </div>
        <h2 className="text-xl font-bold text-brandText">No Active Reservation</h2>
        <p className="text-xs text-brandText-secondary leading-relaxed">
          Please select an event and ticket tier first before proceeding to checkout.
        </p>
        <Link
          to="/events"
          className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-hover transition-colors shadow-sm"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Browse Events</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-16">
      {/* Back button */}
      {!isSummaryView && (
        <div>
          <Link
            to={`/events/${booking.event.slug}/tickets`}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-brandText-secondary hover:text-primary transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Ticket Quantities</span>
          </Link>
        </div>
      )}

      {/* Header title */}
      <div className="text-center space-y-1">
        <span className="text-xs font-bold uppercase tracking-wider text-primary">
          {isSummaryView ? 'Booking Confirmation' : 'Step 2 of 3'}
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-brandText">
          {isSummaryView ? 'Your Simulated E-Ticket Pass' : 'Review & Checkout Preview'}
        </h1>
        <p className="text-xs text-brandText-secondary">
          {booking.event.title} • {booking.event.city}
        </p>
      </div>

      {/* Step Indicator */}
      <StepIndicator currentStep={isSummaryView ? 3 : 2} />

      {/* Step 2 Form or Step 3 Summary */}
      {isSummaryView ? (
        <BookingSummary />
      ) : (
        <CheckoutForm onComplete={() => setIsSummaryView(true)} />
      )}
    </div>
  );
}
