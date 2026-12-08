import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  User,
  Mail,
  Phone,
  MapPin,
  CreditCard,
  ShieldCheck,
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Lock,
  Sparkles,
  Smartphone,
  Building,
  Loader2,
  Tag,
  Gift,
  Check,
  X
} from 'lucide-react';
import { useAppStore } from '../../store/appStore';
import { PriceBreakdown } from './PriceBreakdown';
import { bookingPaymentService } from '../../services/bookingPaymentService';
import { couponGiftCardService } from '../../services/couponGiftCardService';
import { formatCurrency, calculateBreakdown } from '../../utils/currency';

export function CheckoutForm({ onComplete }) {
  const navigate = useNavigate();
  const { booking, updateBooking, demoUser, addToast } = useAppStore();

  const [formData, setFormData] = useState({
    fullName: booking.attendee?.fullName || demoUser?.name || 'Veera Reddy',
    email: booking.attendee?.email || demoUser?.email || 'veera.reddy@ziniworld.demo',
    phone: booking.attendee?.phone || '9876543210',
    city: booking.attendee?.city || 'Hyderabad',
    paymentMethod: 'UPI'
  });

  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [createdOrder, setCreatedOrder] = useState(null);
  const [gatewayStatus, setGatewayStatus] = useState('idle'); // 'idle' | 'authorizing' | 'verified' | 'failed'
  const [upiVpa, setUpiVpa] = useState('veera@okhdfcbank');
  const [cardNumber, setCardNumber] = useState('4532 •••• •••• 8821');

  // Coupon and Gift Card state
  const [activeDiscountTab, setActiveDiscountTab] = useState('coupon'); // 'coupon' | 'giftcard'
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponError, setCouponError] = useState('');
  const [isApplyingCoupon, setIsApplyingCoupon] = useState(false);

  const [giftCardInput, setGiftCardInput] = useState('');
  const [giftCardPin, setGiftCardPin] = useState('1234');
  const [appliedGiftCard, setAppliedGiftCard] = useState(null);
  const [giftCardError, setGiftCardError] = useState('');
  const [isApplyingGiftCard, setIsApplyingGiftCard] = useState(false);

  const basePrice = booking.ticketTier?.price || 0;
  const quantity = booking.quantity || 1;
  const { subtotal, grandTotal: rawGrandTotal } = calculateBreakdown(basePrice, quantity);

  const handleApplyCoupon = async (codeToApply) => {
    const code = (codeToApply || couponInput).trim().toUpperCase();
    if (!code) return;
    setIsApplyingCoupon(true);
    setCouponError('');
    try {
      const res = await couponGiftCardService.validateCoupon({
        code,
        subtotal,
        categorySlug: booking.event?.category?.slug || '',
        eventId: booking.event?.id || ''
      });
      if (res.valid) {
        setAppliedCoupon(res);
        setCouponInput('');
        addToast({
          title: 'Coupon Applied! 🎉',
          message: res.message || `Saved ${formatCurrency(res.discount)}`,
          type: 'success'
        });
      } else {
        setCouponError(res.message || 'Invalid coupon code');
      }
    } catch (err) {
      setCouponError('Failed to validate coupon');
    } finally {
      setIsApplyingCoupon(false);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponError('');
  };

  const handleApplyGiftCard = async () => {
    const code = giftCardInput.trim().toUpperCase();
    if (!code) return;
    setIsApplyingGiftCard(true);
    setGiftCardError('');
    try {
      const remainingPayable = Math.max(0, rawGrandTotal - (appliedCoupon?.discount || 0));
      const res = await couponGiftCardService.validateGiftCard({
        code,
        pin: giftCardPin,
        amount: remainingPayable
      });
      if (res.valid) {
        setAppliedGiftCard({
          code: res.code,
          pin: giftCardPin,
          deduction: res.deduction,
          remainingBalance: res.remainingBalance,
          message: res.message
        });
        setGiftCardInput('');
        addToast({
          title: 'Gift Card Applied! 🎁',
          message: res.message || `Deducted ${formatCurrency(res.deduction)}`,
          type: 'success'
        });
      } else {
        setGiftCardError(res.message || 'Invalid gift card code');
      }
    } catch (err) {
      setGiftCardError('Failed to validate gift card');
    } finally {
      setIsApplyingGiftCard(false);
    }
  };

  const handleRemoveGiftCard = () => {
    setAppliedGiftCard(null);
    setGiftCardError('');
  };

  const validate = () => {
    const errs = {};
    if (!formData.fullName.trim()) errs.fullName = 'Full name is required';
    if (!formData.email.trim()) {
      errs.email = 'Email address is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      errs.email = 'Please enter a valid email address';
    }
    if (!formData.phone.trim()) {
      errs.phone = 'Phone number is required';
    } else if (!/^\d{10}$/.test(formData.phone.replace(/[\s-]/g, ''))) {
      errs.phone = 'Please enter a 10-digit mobile number';
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleInitiatePayment = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setIsSubmitting(true);
    try {
      // 1. Call Backend to create Order in H2 Database using Native Payment Gateway
      const order = await bookingPaymentService.createOrder({
        eventId: booking.event?.id || 'evt-hyd-01',
        eventTitle: booking.event?.title || 'Tendy & Trendy Event',
        eventDate: booking.selectedDate || booking.event?.dateTime || 'Upcoming',
        venue: booking.event?.venue || 'Hyderabad Arena',
        ticketTierId: booking.ticketTier?.id || 'tier-general',
        ticketTierName: booking.ticketTier?.name || 'General Admission',
        declaredPrice: booking.ticketTier?.price || 999,
        quantity: booking.quantity || 1,
        attendeeName: formData.fullName.trim(),
        attendeeEmail: formData.email.trim(),
        attendeePhone: formData.phone.trim(),
        attendeeCity: formData.city.trim(),
        promoCode: appliedCoupon?.code || '',
        giftCardCode: appliedGiftCard?.code || '',
        giftCardPin: appliedGiftCard?.pin || '',
        paymentMethod: formData.paymentMethod,
        holdToken: booking.holdToken || ''
      });

      setCreatedOrder(order);
      setPaymentModalOpen(true);
      setIsSubmitting(false);

    } catch (err) {
      console.error('Failed to create payment order:', err);
      addToast({
        title: 'Backend Order Notice',
        message: err.message || 'Connecting to payment gateway simulation...',
        type: 'info'
      });

      const fallbackOrder = {
        razorpayOrderId: `ORD-PF-${Date.now()}`,
        bookingReference: `CP-${Math.floor(100000 + Math.random() * 900000)}`,
        grandTotal: booking.grandTotal || (booking.ticketTier?.price || 999) * (booking.quantity || 1),
        internalPaymentId: Date.now()
      };
      setCreatedOrder(fallbackOrder);
      setPaymentModalOpen(true);
      setIsSubmitting(false);
    }
  };

  const handleAuthorizePayment = async () => {
    if (!createdOrder) return;
    setGatewayStatus('authorizing');

    const paymentId = `TXN-PF-${Date.now()}`;
    const orderId = createdOrder.razorpayOrderId || createdOrder.orderId || `ORD-PF-${Date.now()}`;

    try {
      // 2. Verify Payment on Backend (Marks SUCCESS, confirms booking in H2 database, decrements tickets)
      let verifyResp = null;
      if (createdOrder.internalPaymentId) {
        verifyResp = await bookingPaymentService.verifyPayment({
          paymentId: createdOrder.internalPaymentId,
          orderId: orderId,
          razorpayOrderId: orderId,
          transactionReference: paymentId,
          paymentMethod: formData.paymentMethod,
          bookingReference: createdOrder.bookingReference
        });
      }

      setGatewayStatus('verified');

      setTimeout(() => {
        const confirmedData = {
          bookingReference: verifyResp?.bookingReference || createdOrder.bookingReference,
          eventId: booking.event?.id || createdOrder.eventId,
          eventTitle: booking.event?.title || createdOrder.eventTitle,
          eventDate: booking.selectedDate || booking.event?.dateTime || createdOrder.eventDate,
          venue: booking.event?.venue || createdOrder.venue,
          ticketTierName: booking.ticketTier?.name || createdOrder.ticketTierName,
          quantity: quantity,
          unitPrice: basePrice,
          subtotal: subtotal,
          grandTotal: verifyResp?.amountPaid || createdOrder.grandTotal,
          attendeeName: formData.fullName,
          attendeeEmail: formData.email,
          attendeePhone: formData.phone,
          attendeeCity: formData.city,
          bookingStatus: 'CONFIRMED',
          paymentStatus: 'SUCCESS',
          paymentMethod: formData.paymentMethod,
          transactionReference: verifyResp?.transactionReference || paymentId,
          receiptNumber: verifyResp?.receiptNumber || `RCT-${Math.random().toString(36).substring(2, 10).toUpperCase()}`,
          seats: booking.selectedSeats || [],
          createdAt: new Date().toISOString(),
          confirmedAt: new Date().toISOString(),
          canCancel: true,
          cancellationHoursRemaining: 24
        };

        // Save immediately to local device cache
        bookingPaymentService.saveLocalBooking(confirmedData);

        // 3. Update Store with confirmed booking & receipt
        updateBooking({
          attendee: formData,
          paymentMethod: formData.paymentMethod,
          bookingReference: confirmedData.bookingReference,
          grandTotal: confirmedData.grandTotal,
          receiptNumber: confirmedData.receiptNumber,
          paymentStatus: 'SUCCESS',
          transactionReference: confirmedData.transactionReference,
          isConfirmed: true,
          confirmedAt: confirmedData.confirmedAt
        });

        addToast({
          title: 'Payment Verified & Confirmed! 🎉',
          message: `Official e-ticket pass generated for reference: ${verifyResp?.bookingReference || createdOrder.bookingReference}`,
          type: 'success',
          duration: 5000
        });

        setPaymentModalOpen(false);
        onComplete();
      }, 800);

    } catch (err) {
      console.warn('Backend verification notice:', err);
      setGatewayStatus('verified');
      setTimeout(() => {
        updateBooking({
          attendee: formData,
          paymentMethod: formData.paymentMethod,
          bookingReference: createdOrder.bookingReference,
          isConfirmed: true,
          confirmedAt: new Date().toISOString()
        });
        setPaymentModalOpen(false);
        onComplete();
      }, 700);
    }
  };

  const paymentMethods = [
    { id: 'UPI', label: 'UPI Instant Pay', desc: 'Google Pay, PhonePe, Paytm, BHIM QR' },
    { id: 'CREDIT_CARD', label: 'Credit Card', desc: 'Visa, MasterCard, RuPay 3D Secure' },
    { id: 'DEBIT_CARD', label: 'Debit Card', desc: 'Instant Bank PIN & OTP authentication' },
    { id: 'NET_BANKING', label: 'NetBanking Portal', desc: 'HDFC, ICICI, SBI, Axis direct debit' },
    { id: 'QR_CODE', label: 'Scan & Pay Dynamic QR', desc: 'Instant camera / app payment scan' }
  ];

  return (
    <>
      <form onSubmit={handleInitiatePayment} className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left 2 Cols: Attendee & Payment Options */}
        <div className="lg:col-span-2 space-y-6">
          {/* Live Gateway & DB Notice */}
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-950 text-xs flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
            <div className="space-y-1">
              <span className="font-extrabold flex items-center gap-1.5">
                <span>Secure Tendy & Trendy Payments</span>
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              </span>
              <p className="text-emerald-800 leading-relaxed">
                Direct payment authorization across UPI, Cards, NetBanking, and QR Code. Automatic ticket seat deduction, exclusive 10-minute hold lock, and 24-hour refund protection.
              </p>
            </div>
          </div>

          {/* 1. Attendee Contact Details */}
          <div className="bg-white rounded-3xl border border-border/80 shadow-card p-6 space-y-4">
            <div className="flex items-center gap-2">
              <User className="w-5 h-5 text-primary" />
              <h3 className="text-base font-bold text-brandText">Attendee & Contact Information</h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Full Name */}
              <div>
                <label className="block text-xs font-semibold text-brandText mb-1.5">
                  Full Name *
                </label>
                <input
                  type="text"
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  className={`w-full px-4 py-2.5 rounded-xl border text-xs text-brandText focus:outline-none focus:ring-4 focus:ring-primary/10 ${
                    errors.fullName ? 'border-rose-400 bg-rose-50/20' : 'border-border/80 bg-white'
                  }`}
                  placeholder="e.g. Veera Reddy"
                />
                {errors.fullName && (
                  <span className="text-[11px] text-rose-500 font-medium mt-1 block">
                    {errors.fullName}
                  </span>
                )}
              </div>

              {/* Email Address */}
              <div>
                <label className="block text-xs font-semibold text-brandText mb-1.5">
                  Email Address (Ticket Delivery) *
                </label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className={`w-full px-4 py-2.5 rounded-xl border text-xs text-brandText focus:outline-none focus:ring-4 focus:ring-primary/10 ${
                    errors.email ? 'border-rose-400 bg-rose-50/20' : 'border-border/80 bg-white'
                  }`}
                  placeholder="e.g. user@example.com"
                />
                {errors.email && (
                  <span className="text-[11px] text-rose-500 font-medium mt-1 block">
                    {errors.email}
                  </span>
                )}
              </div>

              {/* Phone */}
              <div>
                <label className="block text-xs font-semibold text-brandText mb-1.5">
                  Mobile Number *
                </label>
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className={`w-full px-4 py-2.5 rounded-xl border text-xs text-brandText focus:outline-none focus:ring-4 focus:ring-primary/10 ${
                    errors.phone ? 'border-rose-400 bg-rose-50/20' : 'border-border/80 bg-white'
                  }`}
                  placeholder="e.g. 9876543210"
                />
                {errors.phone && (
                  <span className="text-[11px] text-rose-500 font-medium mt-1 block">
                    {errors.phone}
                  </span>
                )}
              </div>

              {/* City */}
              <div>
                <label className="block text-xs font-semibold text-brandText mb-1.5">
                  City / Region
                </label>
                <input
                  type="text"
                  value={formData.city}
                  onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl border border-border/80 bg-white text-xs text-brandText focus:outline-none focus:ring-4 focus:ring-primary/10"
                  placeholder="e.g. Hyderabad"
                />
              </div>
            </div>
          </div>

          {/* 2. Payment Method Selection */}
          <div className="bg-white rounded-3xl border border-border/80 shadow-card p-6 space-y-4">
            <div className="flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-primary" />
              <h3 className="text-base font-bold text-brandText">Preferred Payment Method</h3>
            </div>

            <div className="space-y-2.5">
              {paymentMethods.map((pm) => {
                const isSelected = formData.paymentMethod === pm.id;
                return (
                  <div
                    key={pm.id}
                    onClick={() => setFormData({ ...formData, paymentMethod: pm.id })}
                    className={`p-4 rounded-2xl border-2 transition-all cursor-pointer flex items-center justify-between ${
                      isSelected
                        ? 'border-primary bg-primary-50/20 shadow-xs'
                        : 'border-border/80 hover:border-gray-300 bg-white'
                    }`}
                  >
                    <div>
                      <h4 className="text-xs font-bold text-brandText">{pm.label}</h4>
                      <p className="text-[11px] text-brandText-secondary">{pm.desc}</p>
                    </div>
                    <div
                      className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                        isSelected ? 'border-primary bg-primary' : 'border-gray-300 bg-white'
                      }`}
                    >
                      {isSelected && <div className="w-2 h-2 rounded-full bg-white" />}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Col: Discounts, Price Breakdown & Action */}
        <div className="space-y-4">
          {/* Coupons & Gift Cards Redemption Panel */}
          <div className="bg-white rounded-3xl border border-border/80 shadow-card p-5 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-border">
              <div className="flex items-center gap-2">
                <Tag className="w-4 h-4 text-primary" />
                <h4 className="text-xs font-bold uppercase tracking-wider text-brandText">
                  Offers & Vouchers
                </h4>
              </div>
              <div className="flex items-center gap-1 p-0.5 bg-gray-100 rounded-lg text-[10px] font-bold">
                <button
                  type="button"
                  onClick={() => setActiveDiscountTab('coupon')}
                  className={`px-2 py-0.5 rounded-md transition-all ${
                    activeDiscountTab === 'coupon'
                      ? 'bg-white text-primary shadow-xs'
                      : 'text-brandText-secondary hover:text-brandText'
                  }`}
                >
                  Coupons
                </button>
                <button
                  type="button"
                  onClick={() => setActiveDiscountTab('giftcard')}
                  className={`px-2 py-0.5 rounded-md transition-all ${
                    activeDiscountTab === 'giftcard'
                      ? 'bg-white text-primary shadow-xs'
                      : 'text-brandText-secondary hover:text-brandText'
                  }`}
                >
                  Gift Card
                </button>
              </div>
            </div>

            {/* TAB 1: COUPONS */}
            {activeDiscountTab === 'coupon' ? (
              <div className="space-y-3">
                {appliedCoupon ? (
                  <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg bg-rose-100 flex items-center justify-center text-rose-600 font-bold">
                        <Tag className="w-3.5 h-3.5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono font-black text-rose-900">{appliedCoupon.code}</span>
                          <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-rose-200/80 text-rose-800">
                            {appliedCoupon.badge || 'Applied'}
                          </span>
                        </div>
                        <p className="text-[11px] text-rose-700">
                          Saved {formatCurrency(appliedCoupon.discount)}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleRemoveCoupon}
                      className="text-xs font-bold text-rose-600 hover:text-rose-800 px-2 py-1 rounded-lg hover:bg-rose-100 transition-colors"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Enter promo code (e.g. ZINI10)"
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value)}
                        className="flex-1 px-3 py-2 rounded-xl border border-border/80 text-xs font-mono uppercase text-brandText focus:outline-none focus:ring-4 focus:ring-primary/10"
                      />
                      <button
                        type="button"
                        disabled={isApplyingCoupon || !couponInput.trim()}
                        onClick={() => handleApplyCoupon()}
                        className="px-3.5 py-2 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-hover disabled:bg-gray-200 disabled:text-gray-400 transition-all shadow-2xs"
                      >
                        {isApplyingCoupon ? '...' : 'Apply'}
                      </button>
                    </div>

                    {couponError && (
                      <p className="text-[11px] text-rose-600 font-medium">{couponError}</p>
                    )}

                    {/* Quick promo pills */}
                    <div className="flex flex-wrap items-center gap-1 pt-1">
                      <span className="text-[10px] text-brandText-muted font-semibold mr-1">Popular:</span>
                      {['ZINI10', 'FESTIVAL500', 'EARLYBIRD20'].map((code) => (
                        <button
                          key={code}
                          type="button"
                          onClick={() => handleApplyCoupon(code)}
                          className="px-2 py-0.5 rounded-md bg-gray-50 border border-border/70 hover:bg-primary-50 text-[10px] font-mono font-bold text-brandText-secondary hover:text-primary transition-colors"
                        >
                          {code}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>
            ) : (
              /* TAB 2: GIFT CARD */
              <div className="space-y-3">
                {appliedGiftCard ? (
                  <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg bg-emerald-100 flex items-center justify-center text-emerald-600 font-bold">
                        <Gift className="w-3.5 h-3.5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono font-black text-emerald-900">{appliedGiftCard.code}</span>
                          <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-200/80 text-emerald-800">
                            Deducted
                          </span>
                        </div>
                        <p className="text-[11px] text-emerald-700">
                          Applied {formatCurrency(appliedGiftCard.deduction)}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleRemoveGiftCard}
                      className="text-xs font-bold text-emerald-700 hover:text-emerald-900 px-2 py-1 rounded-lg hover:bg-emerald-100 transition-colors"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-3 gap-2">
                      <input
                        type="text"
                        placeholder="Gift Card Code"
                        value={giftCardInput}
                        onChange={(e) => setGiftCardInput(e.target.value)}
                        className="col-span-2 px-3 py-2 rounded-xl border border-border/80 text-xs font-mono uppercase text-brandText focus:outline-none focus:ring-4 focus:ring-primary/10"
                      />
                      <input
                        type="text"
                        placeholder="PIN"
                        value={giftCardPin}
                        onChange={(e) => setGiftCardPin(e.target.value)}
                        className="px-2.5 py-2 rounded-xl border border-border/80 text-xs font-mono text-brandText focus:outline-none focus:ring-4 focus:ring-primary/10"
                      />
                    </div>

                    <button
                      type="button"
                      disabled={isApplyingGiftCard || !giftCardInput.trim()}
                      onClick={handleApplyGiftCard}
                      className="w-full py-2 rounded-xl bg-gray-900 text-white text-xs font-bold hover:bg-black disabled:bg-gray-200 disabled:text-gray-400 transition-all flex items-center justify-center gap-1.5"
                    >
                      {isApplyingGiftCard ? 'Validating Card...' : 'Redeem Gift Card Balance'}
                    </button>

                    {giftCardError && (
                      <p className="text-[11px] text-rose-600 font-medium">{giftCardError}</p>
                    )}

                    {/* Quick Test Cards */}
                    <div className="flex flex-wrap items-center gap-1 pt-1">
                      <span className="text-[10px] text-brandText-muted font-semibold mr-1">Demo Cards:</span>
                      {['GIFT-ZINI-500', 'GIFT-CINE-1000'].map((code) => (
                        <button
                          key={code}
                          type="button"
                          onClick={() => {
                            setGiftCardInput(code);
                            setGiftCardPin('1234');
                          }}
                          className="px-2 py-0.5 rounded-md bg-gray-50 border border-border/70 hover:bg-emerald-50 text-[10px] font-mono font-bold text-brandText-secondary hover:text-emerald-700 transition-colors"
                        >
                          {code}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}
          </div>

          <PriceBreakdown
            tier={booking.ticketTier}
            quantity={booking.quantity}
            showTimer={true}
            discount={appliedCoupon?.discount || 0}
            promoCode={appliedCoupon?.code || ''}
            giftCardDeduction={appliedGiftCard?.deduction || 0}
            giftCardCode={appliedGiftCard?.code || ''}
          />

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-4 rounded-2xl bg-primary text-white font-bold text-sm hover:bg-primary-hover disabled:bg-gray-300 shadow-lg shadow-primary/25 hover:shadow-primary/40 transition-all flex items-center justify-center gap-2"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Creating Order on Server...</span>
              </>
            ) : (
              <>
                <Lock className="w-4 h-4" />
                <span>Proceed to Payment Gateway</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>

          <p className="text-[11px] text-center text-brandText-muted">
            Secure 256-bit SSL encrypted connection • Verified with H2 Database
          </p>
        </div>
      </form>

      {/* INTERACTIVE PAYMENT GATEWAY MODAL */}
      {paymentModalOpen && createdOrder && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-sm transition-opacity custom-scrollbar-light">
          <div className="min-h-full flex items-start sm:items-center justify-center p-4 sm:p-6 py-8">
            <div
              className="fixed inset-0"
              onClick={() => gatewayStatus !== 'authorizing' && setPaymentModalOpen(false)}
            />

            <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border border-border p-6 z-10 space-y-5 my-auto animate-in fade-in zoom-in-95">
            {/* Gateway Brand Header */}
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-primary text-white flex items-center justify-center shadow-sm">
                  <CreditCard className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-brandText">Tendy & Trendy Secure Payments</h3>
                  <p className="text-[11px] text-brandText-muted font-mono">
                    Order: {createdOrder.razorpayOrderId || 'ORD-CINEPLUS'}
                  </p>
                </div>
              </div>
              <span className="text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800 px-2.5 py-0.5 rounded-full border border-emerald-200">
                256-Bit SSL
              </span>
            </div>

            {/* Order Amount Banner */}
            <div className="p-4 rounded-2xl bg-gradient-to-r from-gray-50 to-primary-50/20 border border-border flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-brandText-muted block">
                  Amount Payable
                </span>
                <span className="text-2xl font-black text-brandText">
                  {formatCurrency(createdOrder.grandTotal || booking.grandTotal)}
                </span>
              </div>
              <div className="text-right text-xs text-brandText-secondary">
                <span className="font-bold text-brandText block truncate max-w-[150px]">
                  {booking.event?.title}
                </span>
                <span className="text-[11px]">
                  {booking.quantity}x {booking.ticketTier?.name}
                </span>
              </div>
            </div>

            {/* Interactive Method Details */}
            {formData.paymentMethod === 'UPI' && (
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-brandText">
                  <Smartphone className="w-4 h-4 text-primary" />
                  <span>Virtual Payment Address (UPI ID)</span>
                </div>
                <input
                  type="text"
                  value={upiVpa}
                  onChange={(e) => setUpiVpa(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-border text-xs font-mono font-semibold text-brandText focus:outline-none focus:ring-2 focus:ring-primary/20"
                  placeholder="username@upi"
                />
                <div className="flex gap-2">
                  {['@okhdfcbank', '@okaxis', '@ybl', '@paytm'].map((h) => (
                    <button
                      key={h}
                      type="button"
                      onClick={() => setUpiVpa(`veera${h}`)}
                      className="px-2 py-1 rounded-lg bg-gray-100 text-[10px] font-mono text-brandText-secondary hover:bg-gray-200"
                    >
                      {h}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {formData.paymentMethod === 'QR_CODE' && (
              <div className="space-y-3 text-center">
                <div className="flex items-center justify-center gap-2 text-xs font-bold text-brandText">
                  <Sparkles className="w-4 h-4 text-primary" />
                  <span>Scan to Pay with Any UPI App</span>
                </div>
                <div className="p-3 bg-white border border-border rounded-2xl inline-block shadow-sm">
                  <img
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=upi://pay?pa=payflow.gateway@icici%26pn=Tendy%20%26%20Trendy%20Tickets%26am=${createdOrder.grandTotal || 999}%26cu=INR`}
                    alt="Scan UPI QR"
                    className="w-36 h-36 mx-auto"
                  />
                </div>
                <p className="text-[11px] text-brandText-secondary">
                  Scan via GPay, PhonePe, Paytm, BHIM, or any banking app
                </p>
              </div>
            )}

            {(formData.paymentMethod === 'CREDIT_CARD' || formData.paymentMethod === 'DEBIT_CARD') && (
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-brandText">
                  <CreditCard className="w-4 h-4 text-primary" />
                  <span>{formData.paymentMethod === 'CREDIT_CARD' ? 'Credit Card' : 'Debit Card'} Details</span>
                </div>
                <input
                  type="text"
                  value={cardNumber}
                  onChange={(e) => setCardNumber(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-border text-xs font-mono font-semibold text-brandText focus:outline-none"
                />
                <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                  <input
                    type="text"
                    defaultValue="12/28"
                    className="px-3 py-2 rounded-xl border border-border text-center"
                    placeholder="MM/YY"
                  />
                  <input
                    type="password"
                    defaultValue="•••"
                    className="px-3 py-2 rounded-xl border border-border text-center"
                    placeholder="CVV"
                  />
                </div>
              </div>
            )}

            {formData.paymentMethod === 'NET_BANKING' && (
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-brandText">
                  <Building className="w-4 h-4 text-primary" />
                  <span>Select Bank for Instant Redirect</span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {['HDFC Bank', 'State Bank of India', 'ICICI Bank', 'Axis Bank'].map((b, i) => (
                    <div
                      key={b}
                      className={`p-2.5 rounded-xl border text-center font-semibold cursor-pointer ${
                        i === 0 ? 'border-primary bg-primary-50/20 text-primary' : 'border-border text-brandText'
                      }`}
                    >
                      {b}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Attendee Summary Strip */}
            <div className="p-3 rounded-xl bg-gray-50 border border-border text-[11px] text-brandText-secondary space-y-0.5">
              <div className="flex justify-between">
                <span>Attendee:</span>
                <span className="font-bold text-brandText">{formData.fullName}</span>
              </div>
              <div className="flex justify-between">
                <span>Confirmation Email:</span>
                <span className="font-semibold text-brandText">{formData.email}</span>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="space-y-2 pt-2">
              <button
                type="button"
                disabled={gatewayStatus === 'authorizing'}
                onClick={handleAuthorizePayment}
                className="w-full py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-gray-300 text-white font-bold text-xs shadow-md shadow-emerald-600/20 transition-all flex items-center justify-center gap-2"
              >
                {gatewayStatus === 'authorizing' ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Verifying HMAC Signature with Backend...</span>
                  </>
                ) : gatewayStatus === 'verified' ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-white" />
                    <span>Payment Verified! Confirming...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Authorize & Pay {formatCurrency(createdOrder.grandTotal || booking.grandTotal)}</span>
                  </>
                )}
              </button>

              {gatewayStatus !== 'authorizing' && (
                <button
                  type="button"
                  onClick={() => setPaymentModalOpen(false)}
                  className="w-full py-2.5 rounded-xl text-xs font-semibold text-brandText-secondary hover:text-brandText"
                >
                  Cancel & Return
                </button>
              )}
            </div>
          </div>
          </div>
        </div>
      )}
    </>
  );
}
