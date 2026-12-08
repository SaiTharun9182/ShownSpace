import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../store/useAuth';
import { useStore } from '../../store/useStore';
import { createBooking, holdSeats, payBooking, quoteCoupon, PaymentMethodCode } from '../../services/api';
import { BookingRequest } from '../../types';
import { buildTrackedShow } from '../../utils/auditoriumClock';
import { X, ShieldCheck, CreditCard, Smartphone, Building, Popcorn, CheckCircle2, Ticket } from 'lucide-react';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';

export const CheckoutModal: React.FC = () => {
  const {
    selectedShow,
    seatLayout,
    selectedSeats,
    isCheckoutOpen,
    setIsCheckoutOpen,
    setSelectedShow,
    setConfirmedBooking,
    selectedMovie,
    setTrackedShow,
  } = useStore();

  const navigate = useNavigate();
  const { user } = useAuth();

  const [customerName, setCustomerName] = useState(user?.fullName ?? '');
  const [customerEmail, setCustomerEmail] = useState('');
  const customerPhone = user ? `+91 ${user.mobileNumber}` : '';
  const [includeSnacks, setIncludeSnacks] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'upi' | 'card' | 'netbanking'>('upi');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Keep the name in sync with the logged-in account
  useEffect(() => {
    if (user) setCustomerName(user.fullName);
  }, [user]);

  // ---- seat hold (5 minutes, enforced by the backend) ----
  const [holdStatus, setHoldStatus] = useState<'idle' | 'holding' | 'held' | 'failed'>('idle');
  const [holdUntil, setHoldUntil] = useState<number | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(0);

  // ---- coupon ----
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discount: number } | null>(null);
  const [couponMsg, setCouponMsg] = useState<string | null>(null);

  const seatsKey = selectedSeats.join(',');

  const holdNow = useCallback(async () => {
    if (!user || !selectedShow || !seatLayout) return;
    const ids = selectedSeats
      .map((n) => seatLayout.seats.find((s) => s.seatNumber === n)?.id)
      .filter((id): id is number => typeof id === 'number');
    if (ids.length === 0) return;
    setHoldStatus('holding');
    setErrorMsg(null);
    try {
      const result = await holdSeats(selectedShow.id, ids);
      const until = new Date(result.holdExpiresAt).getTime();
      setHoldUntil(Number.isNaN(until) ? Date.now() + 5 * 60 * 1000 : until);
      setHoldStatus('held');
    } catch (err: any) {
      setHoldStatus('failed');
      setErrorMsg(err.message || 'Could not hold these seats. Please choose other seats.');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, selectedShow?.id, seatLayout, seatsKey]);

  // Hold the seats as soon as checkout opens
  useEffect(() => {
    if (isCheckoutOpen && user && selectedShow && seatLayout && selectedSeats.length > 0) {
      holdNow();
    } else {
      setHoldStatus('idle');
      setHoldUntil(null);
      setAppliedCoupon(null);
      setCouponInput('');
      setCouponMsg(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isCheckoutOpen, user, selectedShow?.id, seatsKey]);

  // Countdown
  useEffect(() => {
    if (holdStatus !== 'held' || holdUntil === null) return;
    const tick = () => setSecondsLeft(Math.max(0, Math.round((holdUntil - Date.now()) / 1000)));
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [holdStatus, holdUntil]);

  if (!isCheckoutOpen || !selectedShow || !seatLayout) return null;

  // Booking needs a logged-in user: send guests to login and bring them back here
  if (!user) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md">
        <div className="relative w-full max-w-sm bg-[#120d13]/95 border border-[#f4c86d]/30 rounded-3xl p-6 shadow-[0_0_35px_rgba(0,0,0,0.45)] text-center">
          <button
            onClick={() => setIsCheckoutOpen(false)}
            className="absolute top-4 right-4 p-2 rounded-xl text-[#bfb29b] hover:text-white hover:bg-[#f4c86d]/10 transition-colors"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="w-12 h-12 mx-auto mb-3 rounded-2xl bg-[#f4c86d]/10 border border-[#f4c86d]/40 flex items-center justify-center text-[#f7d98a]">
            <Ticket className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-bold text-white mb-1">Log in to complete your booking</h2>
          <p className="text-xs text-slate-400 mb-5">
            Your selected seats ({selectedSeats.join(', ')}) will be waiting for you when you come back.
          </p>
          <div className="flex gap-2">
            <button
              onClick={() => {
                setIsCheckoutOpen(false);
                navigate('/login', { state: { from: '/movies' } });
              }}
              className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-[#f4c86d] to-[#d6a959] text-[#150d10] text-sm font-bold"
            >
              Login
            </button>
            <button
              onClick={() => {
                setIsCheckoutOpen(false);
                navigate('/register', { state: { from: '/movies' } });
              }}
              className="flex-1 py-2.5 rounded-xl bg-[#0f1117] hover:bg-[#171b22] border border-[#f4c86d]/20 text-[#f5ead9] text-sm font-bold"
            >
              Sign up
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Calculate pricing breakdown
  const seatPricesTotal = selectedSeats.reduce((acc, seatNum) => {
    const seat = seatLayout.seats.find((s) => s.seatNumber === seatNum);
    return acc + (seat ? seat.price : 0);
  }, 0);

  const discount = appliedCoupon ? appliedCoupon.discount : 0;
  const payableSeats = seatPricesTotal - discount;
  const convenienceFee = Math.round(payableSeats * 0.05 * 100) / 100; // same 5% the server charges
  const snacksCost = includeSnacks ? 250.0 : 0.0;
  const grandTotal = payableSeats + convenienceFee + snacksCost;
  const holdExpired = holdStatus === 'held' && secondsLeft <= 0;
  const canPay = holdStatus === 'held' && !holdExpired;
  const methodCodes: Record<'upi' | 'card' | 'netbanking', PaymentMethodCode> = {
    upi: 'UPI',
    card: 'CREDIT_CARD',
    netbanking: 'NET_BANKING',
  };

  const applyCoupon = async () => {
    setCouponMsg(null);
    if (!couponInput.trim()) return;
    try {
      const quote = await quoteCoupon(couponInput, seatPricesTotal);
      setAppliedCoupon({ code: couponInput.trim().toUpperCase(), discount: Number(quote.discountAmount) });
      setCouponMsg(`Coupon applied: you save ₹${Number(quote.discountAmount).toFixed(2)}`);
    } catch (err: any) {
      setAppliedCoupon(null);
      setCouponMsg(err.message);
    }
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
    setCouponInput('');
    setCouponMsg(null);
  };

  const handlePay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim()) {
      setErrorMsg('Please enter your name');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);

    const payload: BookingRequest = {
      showId: selectedShow.id,
      seatNumbers: selectedSeats,
      customerName,
      customerEmail,
      customerPhone,
      snacksIncluded: includeSnacks,
      couponCode: appliedCoupon?.code,
    };

    try {
      // 1) create the pending booking (seats stay held), 2) confirm the payment
      const booking = await createBooking(payload);
      const payment = await payBooking(booking.bookingCode, methodCodes[paymentMethod]);
      // Start following this show in the side-panel time bar (Auditorium Status)
      try {
        setTrackedShow(await buildTrackedShow(booking, selectedShow, selectedMovie?.durationMinutes));
      } catch {
        /* the time bar is a bonus; never block a confirmed booking on it */
      }
      setIsSubmitting(false);
      setIsCheckoutOpen(false);
      setSelectedShow(null); // Close seat modal
      setConfirmedBooking({
        ...booking,
        theatreId: booking.theatreId ?? selectedShow.theatreId,
        status: payment.status,
        totalAmount: Number(payment.totalAmount),
        paymentMethod: payment.paymentMethod,
        transactionReference: payment.transactionReference,
      }); // Open E-Ticket modal
    } catch (err: any) {
      setIsSubmitting(false);
      setErrorMsg(err.message || 'Payment processing failed. Please try again.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-[#120d13]/95 border border-[#f4c86d]/35 rounded-[28px] p-6 shadow-[0_0_35px_rgba(0,0,0,0.45)] overflow-y-auto max-h-[92vh]">
        
        {/* Close Button */}
        <button
          onClick={() => setIsCheckoutOpen(false)}
          className="absolute top-5 right-5 p-2 rounded-xl text-[#b6a98d] hover:text-white hover:bg-[#f4c86d]/10 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 mb-5">
          <div className="w-10 h-10 rounded-xl bg-[#f4c86d]/10 border border-[#f4c86d]/40 flex items-center justify-center text-[#f7d98a]">
            <Ticket className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-white">Order Summary & Checkout</h2>
            <p className="text-xs text-slate-400">
              {selectedShow.movieTitle} • {selectedShow.theatreName}
            </p>
          </div>
        </div>

        {errorMsg && (
          <div className="mb-4 p-3 bg-[#3b2513]/60 border border-[#f4c86d]/30 rounded-xl text-xs text-[#f7d98a]">
            {errorMsg}
          </div>
        )}

        {/* Seat hold status */}
        {holdStatus === 'holding' && (
          <div className="mb-4 p-3 bg-[#0f1117]/80 border border-[#f4c86d]/20 rounded-xl text-xs text-[#f5ead9]">
            Holding your seats...
          </div>
        )}
        {holdStatus === 'held' && !holdExpired && (
          <div className="mb-4 p-3 bg-[#123025]/60 border border-emerald-700/60 rounded-xl text-xs text-emerald-300 flex items-center justify-between">
            <span>Seats held for you</span>
            <span className="font-mono font-bold">
              {String(Math.floor(secondsLeft / 60)).padStart(2, '0')}:{String(secondsLeft % 60).padStart(2, '0')}
            </span>
          </div>
        )}
        {(holdExpired || holdStatus === 'failed') && (
          <div className="mb-4 p-3 bg-[#2a1c10]/80 border border-[#f4c86d]/30 rounded-xl text-xs text-[#f7d98a] flex items-center justify-between gap-3">
            <span>{holdExpired ? 'Your seat hold expired.' : 'These seats could not be held.'}</span>
            <div className="flex gap-2">
              <button type="button" onClick={holdNow} className="px-2.5 py-1 rounded-lg bg-[#f4c86d] text-[#1a0d0d] font-bold">
                Try again
              </button>
              <button
                type="button"
                onClick={() => setIsCheckoutOpen(false)}
                className="px-2.5 py-1 rounded-lg bg-[#0f1117] border border-[#f4c86d]/20 text-[#f5ead9] font-bold"
              >
                Change seats
              </button>
            </div>
          </div>
        )}

        {/* Selected Show Summary Card */}
        <div className="p-3.5 bg-[#0f1117]/80 border border-[#f4c86d]/20 rounded-2xl mb-4 space-y-1.5 text-xs">
          <div className="flex items-center justify-between text-slate-300">
            <span className="font-semibold">Show Date & Time:</span>
            <span className="font-bold text-white">
              {selectedShow.showDate} at {selectedShow.showTime.slice(0, 5)}
            </span>
          </div>
          <div className="flex items-center justify-between text-slate-300">
            <span className="font-semibold">Selected Seats:</span>
            <span className="font-bold text-[#f7d98a]">{selectedSeats.join(', ')}</span>
          </div>
          <div className="flex items-center justify-between text-slate-300">
            <span className="font-semibold">Format & Screen:</span>
            <span className="text-slate-300">{selectedShow.format} ({selectedShow.screenName})</span>
          </div>
        </div>

        {/* F&B Snacks Upsell Toggle */}
        <div
          onClick={() => setIncludeSnacks(!includeSnacks)}
          className={`p-3.5 rounded-2xl border cursor-pointer transition-all flex items-center justify-between mb-4 ${
            includeSnacks
              ? 'bg-[#f4c86d]/15 border-[#f4c86d]/60 text-[#f8d98b]'
              : 'bg-[#0f1117]/70 border-[#f4c86d]/20 hover:border-[#f4c86d]/40 text-[#f5ead9]'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <Popcorn className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs font-bold block">Cinema Snack Combo (₹250)</span>
              <span className="text-[10px] text-slate-400 block mt-0.5">
                Large Salted Popcorn + 600ml Cold Beverage
              </span>
            </div>
          </div>
          <div className={`w-5 h-5 rounded-md flex items-center justify-center border ${includeSnacks ? 'bg-[#f4c86d] border-[#f4c86d] text-[#1a0d0d]' : 'border-[#f4c86d]/35'}`}>
            {includeSnacks && <CheckCircle2 className="w-4 h-4" />}
          </div>
        </div>

        {/* Pricing Breakdown */}
        <div className="p-3.5 bg-[#0f1117]/80 border border-[#f4c86d]/20 rounded-2xl mb-4 space-y-2 text-xs">
          <div className="flex items-center justify-between text-slate-400">
            <span>Ticket Base Price ({selectedSeats.length} seats)</span>
            <span className="font-medium text-slate-200">₹{seatPricesTotal.toFixed(2)}</span>
          </div>
          <div className="flex items-center justify-between text-slate-400">
            <span>Convenience Fees & Integrated Taxes</span>
            <span className="font-medium text-slate-200">₹{convenienceFee.toFixed(2)}</span>
          </div>
          {appliedCoupon && (
            <div className="flex items-center justify-between text-emerald-400">
              <span>Coupon {appliedCoupon.code}</span>
              <span className="font-medium">-₹{discount.toFixed(2)}</span>
            </div>
          )}
          {includeSnacks && (
            <div className="flex items-center justify-between text-amber-400">
              <span>Food & Beverage Snack Combo</span>
              <span className="font-medium">₹{snacksCost.toFixed(2)}</span>
            </div>
          )}
          <div className="border-t border-[#f4c86d]/20 pt-2 flex items-center justify-between text-sm font-extrabold text-white">
            <span>Total Payable Amount</span>
            <span className="text-[#f7d98a] text-base">₹{grandTotal.toFixed(2)}</span>
          </div>
        </div>

        {/* Coupon */}
        <div className="mb-4">
          <div className="flex gap-2">
            <input
              type="text"
              value={couponInput}
              onChange={(e) => setCouponInput(e.target.value)}
              placeholder="Coupon code"
              disabled={!!appliedCoupon}
              className="flex-1 bg-[#0f1117] border border-[#f4c86d]/25 rounded-xl px-3 py-2 text-xs text-[#f5ead9] uppercase placeholder:text-[#8d8979] focus:outline-none focus:border-[#f7d98a] disabled:opacity-60"
            />
            {appliedCoupon ? (
              <button type="button" onClick={removeCoupon} className="px-3.5 py-2 rounded-xl bg-[#0f1117] border border-[#f4c86d]/20 text-xs font-bold text-[#f5ead9]">
                Remove
              </button>
            ) : (
              <button type="button" onClick={applyCoupon} className="px-3.5 py-2 rounded-xl bg-[#f4c86d] text-[#1a0d0d] hover:bg-[#f7d98a] text-xs font-bold">
                Apply
              </button>
            )}
          </div>
          {couponMsg && (
            <p className={`text-[11px] mt-1.5 ${appliedCoupon ? 'text-emerald-400' : 'text-[#f7d98a]'}`}>{couponMsg}</p>
          )}
        </div>

        {/* Customer Form */}
        <form onSubmit={handlePay} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-semibold text-slate-400 block mb-1">Full Name</label>
              <input
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full bg-[#0f1117] border border-[#f4c86d]/25 rounded-xl px-3 py-2 text-xs text-[#f5ead9] focus:outline-none focus:border-[#f7d98a]"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-400 block mb-1">Mobile Number (your account)</label>
              <input
                type="text"
                value={customerPhone}
                readOnly
                className="w-full bg-[#0f1117] border border-[#f4c86d]/25 rounded-xl px-3 py-2 text-xs text-[#f5ead9] focus:outline-none focus:border-[#f7d98a]"
              />
            </div>
          </div>

          <div>
            <label className="text-[11px] font-semibold text-slate-400 block mb-1">Email (for E-Ticket delivery)</label>
            <input
              type="email"
              value={customerEmail}
              onChange={(e) => setCustomerEmail(e.target.value)}
              className="w-full bg-[#0f1117] border border-[#f4c86d]/25 rounded-xl px-3 py-2 text-xs text-[#f5ead9] focus:outline-none focus:border-[#f7d98a]"
            />
          </div>

          {/* Payment Method Selector */}
          <div>
            <span className="text-[11px] font-semibold text-slate-400 block mb-1.5">
              Select Payment Method (Demo payment):
            </span>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setPaymentMethod('upi')}
                className={`flex flex-col items-center justify-center p-2.5 rounded-xl border text-xs font-bold transition-all ${
                  paymentMethod === 'upi'
                    ? 'bg-[#f4c86d]/12 border-[#f4c86d]/60 text-white'
                    : 'bg-[#0f1117] border-[#f4c86d]/20 text-slate-400 hover:text-[#f5ead9]'
                }`}
              >
                <Smartphone className="w-4 h-4 mb-1 text-[#7ad8ff]" />
                <span>UPI / QR</span>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod('card')}
                className={`flex flex-col items-center justify-center p-2.5 rounded-xl border text-xs font-bold transition-all ${
                  paymentMethod === 'card'
                    ? 'bg-[#f4c86d]/12 border-[#f4c86d]/60 text-white'
                    : 'bg-[#0f1117] border-[#f4c86d]/20 text-slate-400 hover:text-[#f5ead9]'
                }`}
              >
                <CreditCard className="w-4 h-4 mb-1 text-[#f7d98a]" />
                <span>Card</span>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod('netbanking')}
                className={`flex flex-col items-center justify-center p-2.5 rounded-xl border text-xs font-bold transition-all ${
                  paymentMethod === 'netbanking'
                    ? 'bg-[#f4c86d]/12 border-[#f4c86d]/60 text-white'
                    : 'bg-[#0f1117] border-[#f4c86d]/20 text-slate-400 hover:text-[#f5ead9]'
                }`}
              >
                <Building className="w-4 h-4 mb-1 text-[#7ee6a7]" />
                <span>Net Banking</span>
              </button>
            </div>
          </div>

          {/* Pay Button */}
          <Button
            type="submit"
            size="lg"
            variant="primary"
            isLoading={isSubmitting}
            disabled={!canPay || isSubmitting}
            className="w-full mt-3 py-3 font-extrabold text-sm"
          >
            <span>Confirm & Pay ₹{grandTotal.toFixed(2)}</span>
          </Button>

          <p className="text-[10px] text-slate-500 text-center flex items-center justify-center gap-1">
            <ShieldCheck className="w-3 h-3 text-emerald-500" />
            Demo payment: no real money is charged
          </p>
        </form>

      </div>
    </div>
  );
};
