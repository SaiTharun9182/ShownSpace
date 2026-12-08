import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Calendar,
  Plus,
  Minus,
  Check,
  Ticket,
  AlertCircle,
  ArrowRight,
  ShieldCheck,
  Lock,
  Clock,
  Loader2,
  Users
} from 'lucide-react';
import { formatCurrency, calculateBreakdown } from '../../utils/currency';
import { useAppStore } from '../../store/appStore';
import { PriceBreakdown } from './PriceBreakdown';
import { bookingPaymentService } from '../../services/bookingPaymentService';

export function TicketSelector({ event, initialTierId }) {
  const navigate = useNavigate();
  const { booking, updateBooking, addToast } = useAppStore();

  const [selectedDate, setSelectedDate] = useState(event.dateTime);
  const [selectedTier, setSelectedTier] = useState(() => {
    if (initialTierId && event.ticketTypes) {
      const found = event.ticketTypes.find((t) => t.id === initialTierId);
      if (found) return found;
    }
    return event.ticketTypes?.[0] || null;
  });

  const [quantity, setQuantity] = useState(1);
  const [errorMsg, setErrorMsg] = useState('');
  const [isHolding, setIsHolding] = useState(false);
  const [holdInfo, setHoldInfo] = useState(null);
  const [tierCounts, setTierCounts] = useState({});

  // Query real-time availability on mount & tier switch
  useEffect(() => {
    let isMounted = true;
    async function fetchLiveSeats() {
      try {
        const data = await bookingPaymentService.getTicketAvailability(event.id);
        if (isMounted && data?.tierAvailability) {
          const map = {};
          data.tierAvailability.forEach(t => {
            map[t.tierId] = t.availableSeats;
          });
          setTierCounts(map);
        }
      } catch (e) {
        // Fallback to static props
      }
    }
    fetchLiveSeats();
    return () => { isMounted = false; };
  }, [event.id]);

  const currentAvailableSeats = tierCounts[selectedTier?.id] ?? selectedTier?.availableSeats ?? 6;
  const maxSeats = Math.min(selectedTier?.maxPerOrder || 6, currentAvailableSeats);
  const isSoldOut = currentAvailableSeats <= 0;

  const handleDecrease = () => {
    if (quantity > 1) {
      setQuantity(quantity - 1);
      setErrorMsg('');
    }
  };

  const handleIncrease = () => {
    if (quantity < maxSeats) {
      setQuantity(quantity + 1);
      setErrorMsg('');
    } else {
      setErrorMsg(`Maximum ${maxSeats} tickets allowed per booking for this tier.`);
    }
  };

  const handleProceed = async () => {
    if (!selectedTier) {
      setErrorMsg('Please select a ticket tier to proceed.');
      return;
    }
    if (isSoldOut) {
      setErrorMsg('This tier is currently sold out. Please select another tier.');
      return;
    }

    setIsHolding(true);
    setErrorMsg('');

    try {
      // 1. Acquire exclusive ticket hold on the server to prevent concurrent collisions
      const holdResult = await bookingPaymentService.holdTicket({
        eventId: event.id,
        tierId: selectedTier.id,
        quantity,
        sessionId: `user_sess_${Date.now()}`
      });

      setHoldInfo(holdResult);

      const { subtotal, serviceFee, gst, grandTotal } = calculateBreakdown(selectedTier.price, quantity);

      updateBooking({
        event,
        selectedDate,
        ticketTier: selectedTier,
        quantity,
        subtotal,
        serviceFee,
        gst,
        grandTotal,
        isConfirmed: false,
        holdToken: holdResult.holdToken,
        holdExpiresAt: holdResult.expiresAt
      });

      addToast({
        title: 'Pass Held Exclusively! 🔒',
        message: `${quantity} ticket(s) locked for 10 minutes. Multi-access denied for other attendees.`,
        type: 'success'
      });

      navigate('/checkout');
    } catch (err) {
      console.warn('Hold denied:', err);
      if (err.isHeldByOther || (err.message && err.message.toLowerCase().includes('denied'))) {
        setErrorMsg(
          err.message || 'Denied: This ticket pass is currently held by another attendee. Multi-access denied.'
        );
      } else {
        // Fallback to proceed if backend temporary hold service is offline
        const { subtotal, serviceFee, gst, grandTotal } = calculateBreakdown(selectedTier.price, quantity);
        updateBooking({
          event,
          selectedDate,
          ticketTier: selectedTier,
          quantity,
          subtotal,
          serviceFee,
          gst,
          grandTotal,
          isConfirmed: false
        });
        navigate('/checkout');
      }
    } finally {
      setIsHolding(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      {/* Left 2 Cols: Step Choices (Date & Tiers) */}
      <div className="lg:col-span-2 space-y-6">
        {/* Ticket Hold & Concurrency Guarantee Banner */}
        <div className="p-4 rounded-2xl bg-indigo-50/70 border border-indigo-200 text-indigo-950 text-xs flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-2.5">
            <Lock className="w-5 h-5 text-indigo-600 flex-shrink-0" />
            <div>
              <span className="font-extrabold text-indigo-900 block">
                Exclusive Ticket Hold & Anti-Collision Protection
              </span>
              <span className="text-[11px] text-indigo-700">
                Tickets are reserved exclusively for you during checkout. Multi-access for single passes is strictly denied.
              </span>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase bg-indigo-100 text-indigo-800 border border-indigo-200">
            10-Min Hold
          </span>
        </div>

        {/* 1. Date / Session Selector */}
        <div className="bg-white rounded-3xl border border-border/80 shadow-card p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Calendar className="w-5 h-5 text-primary" />
            <h3 className="text-base font-bold text-brandText">1. Choose Date & Time</h3>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setSelectedDate(event.dateTime)}
              className="px-4 py-3 rounded-2xl border-2 border-primary bg-primary-50 text-left font-semibold text-xs text-primary shadow-xs"
            >
              <span className="block font-bold">{event.dateTime}</span>
              <span className="text-[11px] text-brandText-secondary">Main Evening Session</span>
            </button>
          </div>
        </div>

        {/* 2. Tier Selector with Live Counts */}
        <div className="bg-white rounded-3xl border border-border/80 shadow-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Ticket className="w-5 h-5 text-primary" />
              <h3 className="text-base font-bold text-brandText">2. Select Ticket Tier</h3>
            </div>
            <span className="text-xs font-semibold text-brandText-muted">
              Live Stock Synchronized
            </span>
          </div>

          <div className="space-y-3">
            {event.ticketTypes.map((tier) => {
              const isSelected = selectedTier?.id === tier.id;
              const liveSeats = tierCounts[tier.id] ?? tier.availableSeats ?? 0;
              const tierSoldOut = liveSeats <= 0;
              const isLowStock = liveSeats > 0 && liveSeats <= 25;

              return (
                <div
                  key={tier.id}
                  onClick={() => {
                    if (tierSoldOut) return;
                    setSelectedTier(tier);
                    if (quantity > tier.maxPerOrder) {
                      setQuantity(tier.maxPerOrder);
                    }
                    setErrorMsg('');
                  }}
                  className={`p-5 rounded-2xl border-2 transition-all cursor-pointer ${
                    tierSoldOut
                      ? 'border-gray-200 bg-gray-50 opacity-60 cursor-not-allowed'
                      : isSelected
                      ? 'border-primary bg-primary-50/20 shadow-sm'
                      : 'border-border/80 hover:border-gray-300 bg-white'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-base font-bold text-brandText">{tier.name}</span>
                        {tier.badge && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-100 text-rose-700">
                            {tier.badge}
                          </span>
                        )}
                        {isLowStock && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 animate-pulse">
                            🔥 Selling Fast
                          </span>
                        )}
                        {tierSoldOut && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-gray-200 text-gray-700">
                            Sold Out
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-brandText-secondary">{tier.description}</p>

                      {/* Live Ticket Count Badge */}
                      <div className="flex items-center gap-2 pt-0.5">
                        <span
                          className={`text-[11px] font-bold flex items-center gap-1 ${
                            tierSoldOut
                              ? 'text-gray-500'
                              : isLowStock
                              ? 'text-amber-700 font-extrabold'
                              : 'text-emerald-700'
                          }`}
                        >
                          <Users className="w-3.5 h-3.5" />
                          <span>
                            {tierSoldOut
                              ? 'No tickets remaining'
                              : `${liveSeats} tickets available at this price`}
                          </span>
                        </span>
                      </div>
                    </div>

                    <div className="text-left sm:text-right flex-shrink-0">
                      <span className="text-xl font-extrabold text-brandText">
                        {formatCurrency(tier.price)}
                      </span>
                      <span className="text-[11px] text-brandText-muted block">per ticket</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 3. Quantity Counter */}
        <div className="bg-white rounded-3xl border border-border/80 shadow-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-brandText">3. Number of Tickets</h3>
            <p className="text-xs text-brandText-secondary mt-0.5">
              Maximum {maxSeats} per order for this tier
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleDecrease}
              disabled={quantity <= 1 || isSoldOut}
              className="w-10 h-10 rounded-xl bg-gray-100 hover:bg-gray-200 disabled:opacity-40 disabled:hover:bg-gray-100 text-brandText font-bold flex items-center justify-center transition-colors"
              aria-label="Decrease quantity"
            >
              <Minus className="w-4 h-4" />
            </button>

            <motion.span
              key={quantity}
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="w-10 text-center font-extrabold text-lg text-brandText"
            >
              {quantity}
            </motion.span>

            <button
              type="button"
              onClick={handleIncrease}
              disabled={quantity >= maxSeats || isSoldOut}
              className="w-10 h-10 rounded-xl bg-primary text-white hover:bg-primary-hover disabled:opacity-40 font-bold flex items-center justify-center transition-colors shadow-sm"
              aria-label="Increase quantity"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Error / Conflict Banner */}
        {errorMsg && (
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-3 shadow-sm">
            <AlertCircle className="w-5 h-5 flex-shrink-0 text-rose-600 mt-0.5" />
            <div>
              <span className="font-extrabold block text-rose-800">Reservation Warning:</span>
              <span>{errorMsg}</span>
            </div>
          </div>
        )}
      </div>

      {/* Right Column: Price Breakdown & Proceed */}
      <div className="space-y-4">
        <PriceBreakdown
          tier={selectedTier}
          quantity={quantity}
          showTimer={true}
        />

        <button
          type="button"
          disabled={isHolding || isSoldOut}
          onClick={handleProceed}
          className="w-full py-4 rounded-2xl bg-primary text-white font-bold text-sm hover:bg-primary-hover disabled:bg-gray-300 shadow-lg shadow-primary/25 hover:shadow-primary/40 transition-all flex items-center justify-center gap-2"
        >
          {isHolding ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Locking Tickets (Hold)...</span>
            </>
          ) : isSoldOut ? (
            <span>Sold Out</span>
          ) : (
            <>
              <span>Hold Passes & Continue</span>
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>

        <p className="text-[11px] text-center text-brandText-muted">
          Clicking locks this ticket for you for 10 minutes.
        </p>
      </div>
    </div>
  );
}
