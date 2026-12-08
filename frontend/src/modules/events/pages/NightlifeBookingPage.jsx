import React, { useState, useEffect } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Clock,
  Ticket,
  UtensilsCrossed,
  Users,
  Lock,
  CheckCircle2,
  AlertCircle,
  CreditCard,
  ShieldCheck,
  Download,
  QrCode,
  Tag,
  Gift,
  Loader2,
  Music2,
  CalendarPlus
} from 'lucide-react';
import { nightlifeService } from '../services/nightlifeService';
import { couponGiftCardService } from '../services/couponGiftCardService';
import { useAppStore } from '../store/appStore';
import { formatCurrency } from '../utils/currency';
import { DetailsSkeleton } from '../components/common/LoadingSkeleton';
import { ErrorState } from '../components/common/ErrorState';
import { EventCompanionHub } from '../components/companion/EventCompanionHub';
import { downloadNightlifePassPdf, downloadIcsCalendarEvent } from '../utils/pdfTicketGenerator';
import { NightlifeReviewsSection } from '../components/nightlife/NightlifeReviewsSection';
import NightlifeQrCode from '../components/nightlife/NightlifeQrCode';

export function NightlifeBookingPage() {
  const { eventSlug } = useParams();
  const [searchParams] = useSearchParams();
  const { authUser, demoUser, addToast } = useAppStore();

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [eventData, setEventData] = useState(null);
  const [eventReviews, setEventReviews] = useState({ averageRating: 0, reviewCount: 0, reviews: [] });

  // Step state: 'select' | 'review' | 'confirmed'
  const [step, setStep] = useState('select');

  // Selection state
  const [selectedTierId, setSelectedTierId] = useState('');
  const [ticketQuantity, setTicketQuantity] = useState(1);
  const [selectedTableId, setSelectedTableId] = useState('');
  const [tableQuantity, setTableQuantity] = useState(0);
  const [guestCount, setGuestCount] = useState(1);

  // Guest details (NO ID numbers collected!)
  const [guestName, setGuestName] = useState(authUser?.fullName || demoUser?.name || '');
  const [guestEmail, setGuestEmail] = useState(authUser?.email || demoUser?.email || '');
  const [guestPhone, setGuestPhone] = useState(authUser?.mobileNumber || demoUser?.mobileNumber || '');
  const [additionalGuests, setAdditionalGuests] = useState([]);
  const [specialRequests, setSpecialRequests] = useState('');
  const [ageConfirmed, setAgeConfirmed] = useState(false);

  // Discounts
  const [promoCode, setPromoCode] = useState('');
  const [appliedPromo, setAppliedPromo] = useState('');
  const [giftCardCode, setGiftCardCode] = useState('');
  const [giftCardPin, setGiftCardPin] = useState('1234');
  const [appliedGiftCard, setAppliedGiftCard] = useState('');

  // Server Quote, Hold, Order & Confirmation
  const [quote, setQuote] = useState(null);
  const [holdInfo, setHoldInfo] = useState(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [createdOrder, setCreatedOrder] = useState(null);
  const [confirmedData, setConfirmedData] = useState(null);
  const [idempotencyKey] = useState(() => `NL-IDEM-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);

  const loadEvent = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const data = await nightlifeService.getEventDetails(eventSlug);
      setEventData(data);
      if (data.ticketTiers?.length > 0) {
        const paramTierId = searchParams.get('tierId');
        const paramGuests = Number(searchParams.get('guests') || 0);
        const requestedTier = paramTierId ? data.ticketTiers.find((t) => t.id === paramTierId && t.availableQuantity > 0) : null;
        const firstAvail = requestedTier || data.ticketTiers.find((t) => t.availableQuantity > 0) || data.ticketTiers[0];
        setSelectedTierId(firstAvail.id);
        const initQty = paramGuests > 0 ? Math.min(paramGuests, firstAvail.maxPerOrder || 10, firstAvail.availableQuantity || 10) : (firstAvail.minQuantity || 1);
        setTicketQuantity(Math.max(1, initQty));
        setGuestCount(paramGuests > 0 ? paramGuests : (firstAvail.guestsPerUnit || 1));
      }
      const rev = await nightlifeService.getEventReviews(data.id).catch(() => ({
        averageRating: data.averageRating,
        reviewCount: data.reviewCount,
        reviews: []
      }));
      setEventReviews(rev);
    } catch (err) {
      setErrorMsg(err.message || 'Unable to load nightlife event.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEvent();
  }, [eventSlug]);

  // Countdown based on server hold expiry
  useEffect(() => {
    if (!holdInfo?.expiresAt || step === 'confirmed') return;
    const tick = () => {
      const diff = Math.max(0, Math.floor((new Date(holdInfo.expiresAt).getTime() - Date.now()) / 1000));
      setSecondsLeft(diff);
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [holdInfo?.expiresAt, step]);

  // Recalculate server quote whenever selection changes
  useEffect(() => {
    if (!eventData?.id) return;
    if (!selectedTierId && !selectedTableId) {
      setQuote(null);
      return;
    }
    nightlifeService
      .calculateQuote({
        eventId: eventData.id,
        ticketTierId: ticketQuantity > 0 ? selectedTierId : null,
        ticketQuantity: ticketQuantity > 0 ? ticketQuantity : 0,
        tableCategoryId: tableQuantity > 0 ? selectedTableId : null,
        tableQuantity: tableQuantity > 0 ? tableQuantity : 0,
        guestCount: Math.max(1, guestCount),
        promoCode: appliedPromo,
        giftCardCode: appliedGiftCard,
        giftCardPin
      })
      .then(setQuote)
      .catch(() => {});
  }, [
    eventData?.id,
    selectedTierId,
    ticketQuantity,
    selectedTableId,
    tableQuantity,
    guestCount,
    appliedPromo,
    appliedGiftCard
  ]);

  const selectedTier = eventData?.ticketTiers?.find((t) => t.id === selectedTierId) || null;
  const selectedTable = eventData?.tableCategories?.find((t) => t.id === selectedTableId) || null;

  const handleSelectTier = (tier) => {
    setSelectedTierId(tier.id);
    const qty = tier.minQuantity || 1;
    setTicketQuantity(qty);
    const minGuests = Math.max(qty * (tier.guestsPerUnit || 1), selectedTable && tableQuantity > 0 ? selectedTable.minGuests : 1);
    setGuestCount(minGuests);
  };

  const handleSelectTable = (tbl) => {
    if (selectedTableId === tbl.id && tableQuantity > 0) {
      setSelectedTableId('');
      setTableQuantity(0);
    } else {
      setSelectedTableId(tbl.id);
      setTableQuantity(1);
      setGuestCount((prev) => Math.max(prev, tbl.minGuests || 2));
    }
  };

  const handleAcquireHoldAndReview = async () => {
    setErrorMsg('');
    if ((!selectedTierId || ticketQuantity <= 0) && (!selectedTableId || tableQuantity <= 0)) {
      setErrorMsg('Please select at least one ticket pass or table category.');
      return;
    }
    if (!guestName.trim() || !guestEmail.trim() || !guestPhone.trim()) {
      setErrorMsg('Primary guest name, email, and mobile number are required.');
      return;
    }
    if (!ageConfirmed) {
      setErrorMsg(`Please confirm you meet the venue's age requirement (${eventData.ageEligibility || '21+'}).`);
      return;
    }

    setIsProcessing(true);
    try {
      const hold = await nightlifeService.acquireHold({
        eventId: eventData.id,
        ticketTierId: ticketQuantity > 0 ? selectedTierId : null,
        ticketQuantity: ticketQuantity > 0 ? ticketQuantity : 0,
        tableCategoryId: tableQuantity > 0 ? selectedTableId : null,
        tableQuantity: tableQuantity > 0 ? tableQuantity : 0,
        sessionId: `nl_sess_${Date.now()}`
      });
      setHoldInfo(hold);
      setStep('review');
      addToast({
        title: 'Inventory Held Exclusively',
        message: `Hold ${hold.holdToken} locked for 10 minutes.`,
        type: 'success'
      });
    } catch (err) {
      setErrorMsg(err.message || 'Unable to acquire inventory hold.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReleaseAndBack = async () => {
    if (holdInfo?.holdToken) {
      await nightlifeService.releaseHold(holdInfo.holdToken);
      setHoldInfo(null);
    }
    setCreatedOrder(null);
    setStep('select');
  };

  const handleCreateOrder = async () => {
    setErrorMsg('');
    setIsProcessing(true);
    try {
      const order = await nightlifeService.createOrder({
        eventId: eventData.id,
        holdToken: holdInfo.holdToken,
        guestCount,
        attendeeName: guestName.trim(),
        attendeeEmail: guestEmail.trim(),
        attendeePhone: guestPhone.trim(),
        additionalGuests: additionalGuests.filter((g) => g.fullName?.trim()),
        specialRequests: specialRequests.trim(),
        ageConfirmed,
        promoCode: appliedPromo,
        giftCardCode: appliedGiftCard,
        giftCardPin,
        paymentMethod,
        idempotencyKey
      });
      setCreatedOrder(order);
    } catch (err) {
      setErrorMsg(err.message || 'Order creation failed.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSandboxAuthorizeAndVerify = async () => {
    if (!createdOrder) return;
    setErrorMsg('');
    setIsProcessing(true);
    try {
      const auth = await nightlifeService.authorizeSandboxPayment(createdOrder.razorpayOrderId);
      const verified = await nightlifeService.verifyPayment({
        paymentId: createdOrder.internalPaymentId,
        razorpayOrderId: auth.razorpayOrderId,
        razorpayPaymentId: auth.razorpayPaymentId,
        razorpaySignature: auth.razorpaySignature,
        paymentOutcome: 'SUCCESS'
      });
      setConfirmedData(verified);
      setStep('confirmed');
      addToast({
        title: 'Booking Confirmed!',
        message: `Reference ${verified.bookingReference} • Digital passes ready.`,
        type: 'success'
      });
    } catch (err) {
      setErrorMsg(err.message || 'Payment verification failed.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSimulateFailedPayment = async () => {
    if (!createdOrder) return;
    setIsProcessing(true);
    try {
      const res = await nightlifeService.verifyPayment({
        paymentId: createdOrder.internalPaymentId,
        razorpayOrderId: createdOrder.razorpayOrderId,
        razorpayPaymentId: 'cancelled_by_user',
        razorpaySignature: 'none',
        paymentOutcome: 'FAILED'
      });
      setCreatedOrder(null);
      setHoldInfo(null);
      setStep('select');
      setErrorMsg(res.message || 'Payment failed and inventory hold was released.');
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setIsProcessing(false);
    }
  };

  if (loading) return <DetailsSkeleton />;
  if (!eventData) {
    return (
      <ErrorState
        title="Nightlife Event Unavailable"
        message={errorMsg || 'Could not find the requested event.'}
        onRetry={loadEvent}
      />
    );
  }

  const venue = eventData.venueDetails || {};
  const formatCountdown = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-16">
      <div>
        <Link
          to={`/events/venues/${eventData.venueSlug}`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-brandText-secondary hover:text-primary"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to {eventData.venueName}</span>
        </Link>
      </div>

      {/* Event Summary Header */}
      <div className="bg-white rounded-3xl border border-border/80 shadow-card p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-[10px] font-extrabold uppercase">
            <span className="px-2.5 py-0.5 rounded-full bg-primary-50 text-primary">
              {eventData.eventType?.replace(/_/g, ' ')}
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-gray-100 text-brandText-secondary">
              {eventData.setting?.replace(/_/g, ' ')}
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
              {eventData.status}
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-brandText">{eventData.title}</h1>
          <p className="text-xs text-brandText-secondary flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1"><Calendar className="w-3.5 h-3.5 text-primary" /> {eventData.eventDate}</span>
            <span className="inline-flex items-center gap-1"><Clock className="w-3.5 h-3.5 text-primary" /> Doors {eventData.doorsOpenTime?.slice(0, 5)} ({eventData.timezone})</span>
            {eventData.entryCutoffTime && (
              <span className="font-bold text-rose-700">Entry Cutoff: {eventData.entryCutoffTime.slice(0, 5)}</span>
            )}
          </p>
        </div>

        {holdInfo && step === 'review' && (
          <div className={`px-4 py-2.5 rounded-2xl border flex items-center gap-3 transition-colors ${
            secondsLeft <= 120
              ? 'bg-rose-50 border-rose-300 text-rose-900'
              : 'bg-amber-50 border-amber-200 text-amber-900'
          }`}>
            <Lock className={`w-4 h-4 ${secondsLeft <= 120 ? 'text-rose-600 animate-pulse' : 'text-amber-600'}`} />
            <div>
              <span className="text-[10px] font-bold uppercase block">
                {secondsLeft <= 0 ? 'Hold Expired' : secondsLeft <= 120 ? 'Expiring Soon' : 'Server Hold Active'}
              </span>
              <span className="font-mono text-base font-black">{formatCountdown(secondsLeft)}</span>
            </div>
          </div>
        )}
      </div>

      {/* 6-Step Progress Stepper */}
      <div className="bg-white rounded-2xl border border-[#ECECEF] px-4 py-3 flex items-center justify-between gap-2 overflow-x-auto text-[11px] font-bold">
        {[
          { id: 1, label: '1. Select Passes', active: step === 'select', done: step !== 'select' },
          { id: 2, label: '2. Tables & Add-ons', active: step === 'select' && tableQuantity > 0, done: step !== 'select' },
          { id: 3, label: '3. Guest Details', active: step === 'select' && ageConfirmed, done: step !== 'select' },
          { id: 4, label: '4. Review Hold', active: step === 'review' && !createdOrder, done: Boolean(createdOrder) || step === 'confirmed' },
          { id: 5, label: '5. Secure Pay', active: step === 'review' && Boolean(createdOrder), done: step === 'confirmed' },
          { id: 6, label: '6. Passes Ready', active: step === 'confirmed', done: step === 'confirmed' }
        ].map((st) => (
          <div key={st.id} className={`flex items-center gap-1.5 whitespace-nowrap px-2.5 py-1 rounded-full ${
            st.done ? 'bg-emerald-50 text-emerald-700' : st.active ? 'bg-primary text-white' : 'text-brandText-muted'
          }`}>
            <span>{st.label}</span>
          </div>
        ))}
      </div>

      {errorMsg && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2.5">
          <AlertCircle className="w-5 h-5 text-rose-600 flex-shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* ==================== STEP 1–4: SELECTION & GUEST DETAILS ==================== */}
      {step === 'select' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          <div className="lg:col-span-2 space-y-6">
            {/* Ticket Tiers */}
            <section className="bg-white rounded-3xl border border-border/80 shadow-card p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-extrabold text-brandText flex items-center gap-2">
                  <Ticket className="w-5 h-5 text-primary" />
                  <span>1. Entry Passes & Packages</span>
                </h2>
                <span className="text-[11px] text-brandText-muted">Actual venue-configured tiers</span>
              </div>

              <div className="space-y-3">
                {(eventData.ticketTiers || []).map((tier) => {
                  const selected = selectedTierId === tier.id && ticketQuantity > 0;
                  const soldOut = tier.availableQuantity <= 0;
                  return (
                    <div
                      key={tier.id}
                      onClick={() => !soldOut && handleSelectTier(tier)}
                      className={`p-4 rounded-2xl border-2 transition-all cursor-pointer ${
                        soldOut
                          ? 'opacity-50 cursor-not-allowed bg-gray-50 border-gray-200'
                          : selected
                          ? 'border-primary bg-primary-50/20'
                          : 'border-border/80 hover:border-gray-300 bg-white'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-extrabold text-brandText">{tier.name}</span>
                            {tier.badge && (
                              <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[10px] font-bold">
                                {tier.badge}
                              </span>
                            )}
                            <span className="text-[10px] font-semibold text-emerald-700">
                              {soldOut ? 'Sold Out' : `${tier.availableQuantity} remaining`}
                            </span>
                          </div>
                          <p className="text-xs text-brandText-secondary">{tier.description}</p>
                          {tier.inclusions?.length > 0 && (
                            <ul className="text-[11px] text-brandText-secondary space-y-0.5 pt-1">
                              {tier.inclusions.map((inc, i) => (
                                <li key={i} className="flex items-center gap-1.5">
                                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                  <span>{inc}</span>
                                </li>
                              ))}
                            </ul>
                          )}
                          {tier.conditions && (
                            <p className="text-[10px] text-brandText-muted">Conditions: {tier.conditions}</p>
                          )}
                        </div>

                        <div className="text-left sm:text-right flex-shrink-0 space-y-2">
                          <div>
                            <span className="text-lg font-black text-brandText">{formatCurrency(tier.price)}</span>
                            <span className="text-[10px] text-brandText-muted block">
                              Admits {tier.guestsPerUnit} guest{tier.guestsPerUnit > 1 ? 's' : ''}
                            </span>
                          </div>
                          {selected && (
                            <div className="inline-flex items-center gap-2 bg-white border border-border rounded-xl p-1" onClick={(e) => e.stopPropagation()}>
                              <button
                                type="button"
                                onClick={() => setTicketQuantity((q) => Math.max(0, q - 1))}
                                className="w-6 h-6 rounded-lg bg-gray-100 font-bold text-xs"
                              >
                                -
                              </button>
                              <span className="w-6 text-center text-xs font-extrabold">{ticketQuantity}</span>
                              <button
                                type="button"
                                onClick={() =>
                                  setTicketQuantity((q) => Math.min(tier.maxPerOrder || 6, tier.availableQuantity, q + 1))
                                }
                                className="w-6 h-6 rounded-lg bg-primary text-white font-bold text-xs"
                              >
                                +
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Distinct Table Reservations */}
            {eventData.tableCategories?.length > 0 && (
              <section className="bg-white rounded-3xl border border-border/80 shadow-card p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-extrabold text-brandText flex items-center gap-2">
                    <UtensilsCrossed className="w-5 h-5 text-primary" />
                    <span>2. Optional Table / Cabana Reservation</span>
                  </h2>
                  <span className="text-[11px] text-brandText-muted">Distinct from entry passes</span>
                </div>

                <div className="space-y-3">
                  {eventData.tableCategories.map((tbl) => {
                    const selected = selectedTableId === tbl.id && tableQuantity > 0;
                    const soldOut = tbl.availableTables <= 0;
                    return (
                      <div
                        key={tbl.id}
                        onClick={() => !soldOut && handleSelectTable(tbl)}
                        className={`p-4 rounded-2xl border-2 transition-all cursor-pointer ${
                          soldOut
                            ? 'opacity-50 cursor-not-allowed bg-gray-50 border-gray-200'
                            : selected
                            ? 'border-primary bg-primary-50/20'
                            : 'border-border/80 hover:border-gray-300 bg-white'
                        }`}
                      >
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                          <div className="space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-extrabold text-brandText">{tbl.name}</span>
                              <span className="px-2 py-0.5 rounded-full bg-gray-100 text-brandText-secondary text-[10px] font-bold">
                                {tbl.settingZone} • {tbl.minGuests}–{tbl.maxGuests} guests
                              </span>
                              <span className="text-[10px] font-semibold text-emerald-700">
                                {soldOut ? 'No tables left' : `${tbl.availableTables} tables left`}
                              </span>
                            </div>
                            {tbl.inclusions?.length > 0 && (
                              <ul className="text-[11px] text-brandText-secondary space-y-0.5">
                                {tbl.inclusions.map((inc, i) => (
                                  <li key={i}>• {inc}</li>
                                ))}
                              </ul>
                            )}
                            <p className="text-[10px] text-brandText-muted">{tbl.conditions}</p>
                          </div>

                          <div className="text-left sm:text-right flex-shrink-0 space-y-1">
                            <div>
                              <span className="text-[10px] uppercase font-bold text-brandText-muted block">Booking Fee (Online)</span>
                              <span className="text-base font-black text-brandText">{formatCurrency(tbl.reservationFee)}</span>
                            </div>
                            <div className="p-1.5 rounded-lg bg-amber-50 border border-amber-200 text-[10px]">
                              <span className="font-bold text-amber-900 block">Min. Spend at Venue:</span>
                              <span className="font-extrabold text-amber-800">{formatCurrency(tbl.minimumSpend)}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Step 4: Guest Details (NO ID document collection) */}
            <section className="bg-white rounded-3xl border border-border/80 shadow-card p-6 space-y-4">
              <h2 className="text-base font-extrabold text-brandText flex items-center gap-2">
                <Users className="w-5 h-5 text-primary" />
                <span>3. Primary Guest Details & Entry Rules</span>
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-brandText mb-1">Full Name *</label>
                  <input
                    type="text"
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-border text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-brandText mb-1">Email (PDF Ticket & Receipt) *</label>
                  <input
                    type="email"
                    value={guestEmail}
                    onChange={(e) => setGuestEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-border text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-brandText mb-1">Mobile Number *</label>
                  <input
                    type="tel"
                    value={guestPhone}
                    onChange={(e) => setGuestPhone(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-border text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-brandText mb-1">Total Guests</label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={guestCount}
                    onChange={(e) => setGuestCount(Math.max(1, Number(e.target.value) || 1))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-border text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-brandText mb-1">Occasion / Seating Notes (Optional)</label>
                <input
                  type="text"
                  value={specialRequests}
                  onChange={(e) => setSpecialRequests(e.target.value)}
                  placeholder="e.g. Birthday table setup, accessible seating needed"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border text-xs"
                />
              </div>

              {guestCount > 1 && (
                <div className="p-3.5 rounded-2xl bg-gray-50 border border-border/80 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-brandText">Additional Guest Names (Optional, max 4)</span>
                    {additionalGuests.length < Math.min(4, guestCount - 1) && (
                      <button
                        type="button"
                        onClick={() => setAdditionalGuests((prev) => [...prev, { fullName: '', email: '' }])}
                        className="text-[11px] font-bold text-primary hover:underline"
                      >
                        + Add Companion Name
                      </button>
                    )}
                  </div>
                  {additionalGuests.map((ag, idx) => (
                    <div key={idx} className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="text"
                        placeholder={`Guest ${idx + 2} Full Name`}
                        value={ag.fullName}
                        onChange={(e) => {
                          const next = [...additionalGuests];
                          next[idx] = { ...next[idx], fullName: e.target.value };
                          setAdditionalGuests(next);
                        }}
                        className="px-3 py-2 rounded-xl border border-border text-xs bg-white"
                      />
                      <input
                        type="email"
                        placeholder={`Guest ${idx + 2} Email (Optional)`}
                        value={ag.email}
                        onChange={(e) => {
                          const next = [...additionalGuests];
                          next[idx] = { ...next[idx], email: e.target.value };
                          setAdditionalGuests(next);
                        }}
                        className="px-3 py-2 rounded-xl border border-border text-xs bg-white"
                      />
                    </div>
                  ))}
                </div>
              )}

              <label className="flex items-start gap-2.5 p-3 rounded-2xl bg-gray-50 border border-border text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={ageConfirmed}
                  onChange={(e) => setAgeConfirmed(e.target.checked)}
                  className="mt-0.5 rounded text-primary"
                />
                <span className="text-brandText-secondary leading-relaxed">
                  I confirm all attendees meet the venue&apos;s age policy (<strong>{eventData.ageEligibility || venue.ageEligibility}</strong>). Original physical ID is presented at the venue gate only (no ID numbers are collected or stored here).
                </span>
              </label>
            </section>
          </div>

          {/* Right Summary Column */}
          <aside className="lg:col-span-1 space-y-4 lg:sticky lg:top-24">
            <div className="bg-white rounded-3xl border border-border/80 shadow-card p-6 space-y-4">
              <h3 className="text-sm font-extrabold uppercase tracking-wider text-brandText border-b border-border/70 pb-3">
                Price Breakdown
              </h3>

              {quote ? (
                <div className="space-y-2.5 text-xs text-brandText-secondary">
                  {Number(quote.ticketSubtotal) > 0 && (
                    <div className="flex justify-between">
                      <span>{quote.ticketTierName} × {quote.ticketQuantity}</span>
                      <span className="font-bold text-brandText">{formatCurrency(quote.ticketSubtotal)}</span>
                    </div>
                  )}
                  {Number(quote.tableReservationFee) > 0 && (
                    <div className="flex justify-between">
                      <span>{quote.tableCategoryName} Booking Fee</span>
                      <span className="font-bold text-brandText">{formatCurrency(quote.tableReservationFee)}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span>Platform Convenience Fee (4%)</span>
                    <span className="font-semibold text-brandText">{formatCurrency(quote.convenienceFee)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>GST on Fee (18%)</span>
                    <span className="font-semibold text-brandText">{formatCurrency(quote.gst)}</span>
                  </div>
                  {Number(quote.discount) > 0 && (
                    <div className="flex justify-between text-rose-600 font-bold">
                      <span>Coupon ({appliedPromo})</span>
                      <span>-{formatCurrency(quote.discount)}</span>
                    </div>
                  )}
                  {Number(quote.giftCardDeduction) > 0 && (
                    <div className="flex justify-between text-emerald-700 font-bold">
                      <span>Gift Card ({appliedGiftCard})</span>
                      <span>-{formatCurrency(quote.giftCardDeduction)}</span>
                    </div>
                  )}

                  <div className="pt-3 border-t border-border flex items-center justify-between">
                    <span className="font-extrabold text-brandText">Payable Online Now</span>
                    <span className="text-xl font-black text-brandText">{formatCurrency(quote.grandTotal)}</span>
                  </div>

                  {Number(quote.minimumSpendAtVenue) > 0 && (
                    <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 space-y-0.5">
                      <span className="font-bold block">Payable at Venue (Not charged online):</span>
                      <span className="text-sm font-black">{formatCurrency(quote.minimumSpendAtVenue)} Minimum Spend</span>
                    </div>
                  )}

                  {quote.cancellationPolicy && (
                    <p className="text-[11px] text-brandText-muted leading-relaxed pt-1">
                      <strong>Cancellation Terms:</strong> {quote.cancellationPolicy}
                    </p>
                  )}
                </div>
              ) : (
                <p className="text-xs text-brandText-secondary">Select a ticket tier or table to see server-calculated pricing.</p>
              )}

              {/* Quick Promo */}
              <div className="flex gap-1.5 pt-2">
                <input
                  type="text"
                  value={promoCode}
                  onChange={(e) => setPromoCode(e.target.value)}
                  placeholder="Promo code (e.g. ZINI10)"
                  className="flex-1 px-3 py-2 rounded-xl border border-border text-xs font-mono uppercase"
                />
                <button
                  type="button"
                  onClick={() => setAppliedPromo(promoCode.trim().toUpperCase())}
                  className="px-3 py-2 rounded-xl bg-gray-900 text-white text-xs font-bold"
                >
                  Apply
                </button>
              </div>

              {/* Gift Card Redeem */}
              <div className="space-y-1.5 pt-1">
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={giftCardCode}
                    onChange={(e) => setGiftCardCode(e.target.value)}
                    placeholder="Gift card code"
                    className="flex-1 px-3 py-2 rounded-xl border border-border text-xs font-mono uppercase"
                  />
                  <input
                    type="password"
                    value={giftCardPin}
                    onChange={(e) => setGiftCardPin(e.target.value)}
                    placeholder="PIN"
                    maxLength={6}
                    className="w-16 px-2.5 py-2 rounded-xl border border-border text-xs font-mono text-center"
                  />
                  <button
                    type="button"
                    onClick={() => setAppliedGiftCard(giftCardCode.trim().toUpperCase())}
                    className="px-3 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold"
                  >
                    Redeem
                  </button>
                </div>
                {appliedGiftCard && (
                  <p className="text-[11px] font-semibold text-emerald-700">
                    Gift Card {appliedGiftCard} applied to quote.
                  </p>
                )}
              </div>

              <button
                type="button"
                disabled={isProcessing}
                onClick={handleAcquireHoldAndReview}
                className="w-full py-3.5 rounded-2xl bg-primary text-white text-xs font-extrabold hover:bg-primary-hover shadow-lg shadow-primary/25 disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {isProcessing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lock className="w-4 h-4" />}
                <span>Hold Inventory & Review</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* ==================== STEP 5–7: REVIEW HOLD & PAYMENT ==================== */}
      {step === 'review' && holdInfo && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
          <div className="bg-white rounded-3xl border border-border/80 shadow-card p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-border/70 pb-3">
              <h2 className="text-lg font-extrabold text-brandText">Review Booking Summary</h2>
              <button
                type="button"
                onClick={handleReleaseAndBack}
                className="text-xs font-bold text-primary hover:underline"
              >
                Change Selection
              </button>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between"><span className="text-brandText-secondary">Venue</span><span className="font-bold text-brandText">{eventData.venueName}</span></div>
              <div className="flex justify-between"><span className="text-brandText-secondary">Date & Doors</span><span className="font-bold text-brandText">{eventData.eventDate} • {eventData.doorsOpenTime?.slice(0, 5)}</span></div>
              <div className="flex justify-between"><span className="text-brandText-secondary">Primary Guest</span><span className="font-bold text-brandText">{guestName} ({guestPhone})</span></div>
              <div className="flex justify-between"><span className="text-brandText-secondary">Guest Count</span><span className="font-bold text-brandText">{guestCount}</span></div>
              <div className="flex justify-between"><span className="text-brandText-secondary">Hold Token</span><span className="font-mono font-bold text-primary">{holdInfo.holdToken}</span></div>
            </div>

            {eventData.performances?.length > 0 && (
              <div className="p-3 rounded-2xl bg-gray-50 border border-border/70 space-y-1 text-xs">
                <span className="font-bold text-brandText block">Artist Schedule</span>
                {eventData.performances.map((p) => (
                  <p key={p.id} className="text-brandText-secondary">
                    <Music2 className="w-3 h-3 inline mr-1 text-primary" />
                    {p.artistName}: {String(p.setStartTime).slice(11, 16)}–{String(p.setEndTime).slice(11, 16)}
                  </p>
                ))}
              </div>
            )}

            {quote && (
              <div className="p-4 rounded-2xl bg-primary-50/40 border border-primary/20 space-y-1.5 text-xs">
                <div className="flex justify-between font-bold text-brandText">
                  <span>Online Total Payable</span>
                  <span className="text-lg font-black">{formatCurrency(quote.grandTotal)}</span>
                </div>
                {Number(quote.minimumSpendAtVenue) > 0 && (
                  <p className="text-amber-800 font-semibold">
                    + {formatCurrency(quote.minimumSpendAtVenue)} minimum spend payable directly at venue
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="bg-white rounded-3xl border border-border/80 shadow-card p-6 space-y-5">
            <h2 className="text-lg font-extrabold text-brandText flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-primary" />
              <span>Secure Payment Verification</span>
            </h2>

            {!createdOrder ? (
              <div className="space-y-4">
                <div className="space-y-2">
                  {['UPI', 'CREDIT_CARD', 'DEBIT_CARD', 'NET_BANKING'].map((pm) => (
                    <label
                      key={pm}
                      className={`flex items-center justify-between p-3.5 rounded-2xl border-2 cursor-pointer text-xs font-bold ${
                        paymentMethod === pm ? 'border-primary bg-primary-50/20' : 'border-border/80'
                      }`}
                    >
                      <span>{pm.replace('_', ' ')}</span>
                      <input
                        type="radio"
                        name="nlPayMethod"
                        checked={paymentMethod === pm}
                        onChange={() => setPaymentMethod(pm)}
                      />
                    </label>
                  ))}
                </div>

                <button
                  type="button"
                  disabled={isProcessing || secondsLeft <= 0}
                  onClick={handleCreateOrder}
                  className="w-full py-3.5 rounded-2xl bg-primary text-white text-xs font-extrabold hover:bg-primary-hover disabled:opacity-50"
                >
                  {isProcessing ? 'Creating Server Order...' : 'Proceed to Payment Order'}
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-gray-50 border border-border text-xs space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-brandText-secondary">Booking Reference</span>
                    <span className="font-mono font-bold text-brandText">{createdOrder.bookingReference}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-brandText-secondary">Gateway Order ID</span>
                    <span className="font-mono font-bold text-brandText">{createdOrder.razorpayOrderId}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-brandText-secondary">Environment</span>
                    <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold text-[10px]">
                      {createdOrder.paymentEnvironment}
                    </span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-border text-sm font-black">
                    <span>Amount</span>
                    <span>{formatCurrency(createdOrder.grandTotal)}</span>
                  </div>
                </div>

                {createdOrder.demoModeAvailable ? (
                  <div className="space-y-2.5">
                    <p className="text-[11px] text-brandText-secondary bg-amber-50 border border-amber-200 p-3 rounded-xl">
                      <strong>Sandbox Test Mode:</strong> Authorizes via backend HMAC-SHA256 signature verification. Separated explicitly from production.
                    </p>
                    <button
                      type="button"
                      disabled={isProcessing}
                      onClick={handleSandboxAuthorizeAndVerify}
                      className="w-full py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold flex items-center justify-center gap-2"
                    >
                      {isProcessing ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
                      <span>Complete Verified Sandbox Payment</span>
                    </button>
                    <button
                      type="button"
                      disabled={isProcessing}
                      onClick={handleSimulateFailedPayment}
                      className="w-full py-2.5 rounded-xl border border-rose-200 text-rose-700 text-xs font-bold hover:bg-rose-50"
                    >
                      Cancel / Fail Payment & Release Hold
                    </button>
                  </div>
                ) : (
                  <p className="text-xs text-rose-700 font-semibold">
                    Production mode active: launch Razorpay Checkout with Order ID {createdOrder.razorpayOrderId}.
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================== STEP 8: CONFIRMED DIGITAL PASSES & PDF ==================== */}
      {step === 'confirmed' && confirmedData && (
        <div className="space-y-8">
          <div className="p-5 rounded-3xl bg-emerald-50 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-7 h-7 text-emerald-600 flex-shrink-0" />
              <div>
                <h2 className="text-lg font-black text-emerald-950">Booking Confirmed!</h2>
                <p className="text-xs text-emerald-800">
                  Reference: <strong className="font-mono">{confirmedData.bookingReference}</strong> • Receipt: <strong className="font-mono">{confirmedData.receiptNumber || 'Generated'}</strong>
                </p>
              </div>
            </div>
            <Link
              to="/bookings?tab=events"
              className="px-4 py-2 rounded-xl bg-emerald-700 text-white text-xs font-bold hover:bg-emerald-800 text-center"
            >
              View in My Bookings
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {(confirmedData.passes || []).map((pass) => (
              <div
                key={pass.id}
                className="bg-white rounded-3xl border border-border/80 shadow-card p-6 space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-primary-50 text-primary">
                      {pass.passType?.replace(/_/g, ' ')}
                    </span>
                    <h3 className="text-base font-extrabold text-brandText mt-2">{pass.passHolderName}</h3>
                    <p className="text-xs text-brandText-secondary">{pass.tierOrTableName}</p>
                    <p className="text-[11px] font-semibold text-emerald-700 mt-1">
                      Admits {pass.totalEntitlements} guest(s) • Status: {pass.status}
                    </p>
                  </div>

                  <NightlifeQrCode value={pass.qrToken} size={108} />
                </div>

                <div className="p-2.5 rounded-xl bg-gray-50 border border-border/70 text-[11px] font-mono text-brandText-secondary break-all">
                  QR Token: {pass.qrToken}
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      downloadNightlifePassPdf({
                        booking: confirmedData.booking,
                        pass,
                        event: eventData,
                        venue
                      })
                    }
                    className="flex-1 py-2.5 rounded-xl bg-gray-900 hover:bg-black text-white text-xs font-bold flex items-center justify-center gap-2"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download PDF Pass</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      downloadIcsCalendarEvent({
                        booking: confirmedData.booking,
                        event: eventData,
                        venue
                      })
                    }
                    className="px-3.5 py-2.5 rounded-xl border border-border hover:bg-gray-50 text-brandText text-xs font-bold flex items-center justify-center gap-1.5"
                  >
                    <CalendarPlus className="w-4 h-4 text-primary" />
                    <span>Add to Calendar</span>
                  </button>
                </div>
              </div>
            ))}
          </div>

          <EventCompanionHub
            event={{
              id: venue.id,
              title: eventData.title,
              venue: venue.name,
              city: venue.city,
              neighborhood: venue.locality,
              address: venue.address,
              latitude: venue.latitude,
              longitude: venue.longitude,
              dateTime: `${eventData.eventDate} • ${eventData.doorsOpenTime?.slice(0, 5)}`
            }}
            booking={confirmedData.booking}
          />
        </div>
      )}

      {/* Event Reviews */}
      <NightlifeReviewsSection
        title={`Verified Reviews for ${eventData.title}`}
        averageRating={eventReviews.averageRating}
        reviewCount={eventReviews.reviewCount}
        reviews={eventReviews.reviews}
        onReported={loadEvent}
      />
    </div>
  );
}

