const BACKEND_URL = import.meta.env.VITE_EVENTS_API_BASE_URL || '/events-api';
const PAYMENT_URL = import.meta.env.VITE_PAYMENT_GATEWAY_URL || '/events-api';

/**
 * Booking and Payment Gateway Service
 * Connects domain booking requests to MovieEventBooking and payment transactions to payment-gateway.
 */
export const bookingPaymentService = {
  /**
   * 1. Acquire Ticket Hold (Exclusive Lock & Multi-Access Denial)
   */
  async holdTicket({ eventId, tierId, seatNumber = '', quantity = 1, sessionId = '' }) {
    const payload = {
      eventId,
      tierId,
      seatNumber,
      quantity,
      sessionId: sessionId || `sess_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`
    };

    const res = await fetch(`${BACKEND_URL}/api/tickets/hold`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({ message: 'Could not acquire ticket hold' }));
      const error = new Error(err.message || 'Ticket pass lock denied');
      error.status = res.status;
      error.isHeldByOther = res.status === 409;
      throw error;
    }

    return await res.json();
  },

  /**
   * 2. Release Ticket Hold Early (When user backs out)
   */
  async releaseTicketHold(holdToken) {
    if (!holdToken) return;
    try {
      await fetch(`${BACKEND_URL}/api/tickets/release`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ holdToken })
      });
    } catch (e) {
      console.warn('Could not release ticket hold:', e);
    }
  },

  /**
   * 3. Get Real-Time Ticket Availability for Event & Tier
   */
  async getTicketAvailability(eventId, tierId = '') {
    const params = new URLSearchParams({ eventId });
    if (tierId) params.append('tierId', tierId);

    const res = await fetch(`${BACKEND_URL}/api/tickets/availability?${params.toString()}`);
    if (!res.ok) {
      throw new Error('Failed to query ticket availability');
    }
    return await res.json();
  },

  /**
   * 4. Create Order on Backend (Native PayFlow Gateway & H2 Database Record)
   */
  async createOrder({
    eventId,
    eventTitle,
    eventDate,
    venue,
    ticketTierId,
    ticketTierName,
    declaredPrice,
    quantity,
    attendeeName,
    attendeeEmail,
    attendeePhone,
    attendeeCity = 'Hyderabad',
    promoCode = '',
    giftCardCode = '',
    giftCardPin = '',
    bookingReference = '',
    selectedSeats = [],
    paymentMethod = 'UPI',
    holdToken = ''
  }) {
    const payload = {
      eventId,
      eventTitle,
      eventDate,
      venue,
      ticketTierId,
      ticketTierName,
      declaredPrice,
      quantity,
      attendeeName,
      attendeeEmail,
      attendeePhone,
      attendeeCity,
      promoCode,
      giftCardCode,
      giftCardPin,
      bookingReference,
      selectedSeats,
      paymentMethod,
      holdToken
    };

    const res = await fetch(`${PAYMENT_URL}/api/payments/create-order`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({ message: 'Failed to create payment order' }));
      throw new Error(err.message || 'Payment order creation failed');
    }

    return await res.json();
  },

  /**
   * 5. Create Squad Order on Backend (Mode A: Creator Pays, Mode B: Split Payment)
   */
  async createSquadOrder({
    eventId,
    eventTitle,
    eventDate,
    venue,
    ticketTierId,
    ticketTierName,
    declaredPricePerAttendee,
    paymentMode, // 'pay_for_everyone' or 'split_payment'
    payerName,
    payerEmail,
    payerPhone,
    members,
    roomId,
    roomCode,
    bookingReference = '',
    promoCode = '',
    selectedSeats = []
  }) {
    const payload = {
      eventId,
      eventTitle,
      eventDate,
      venue,
      ticketTierId,
      ticketTierName,
      declaredPricePerAttendee,
      paymentMode,
      payerName,
      payerEmail,
      payerPhone,
      members,
      roomId,
      roomCode,
      bookingReference,
      promoCode,
      selectedSeats
    };

    const res = await fetch(`${PAYMENT_URL}/api/payments/squad/create-order`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({ message: 'Failed to create squad payment order' }));
      throw new Error(err.message || 'Squad order creation failed');
    }

    return await res.json();
  },

  /**
   * 6. Verify Payment on Backend (Marks SUCCESS, consumes hold, decrements tier tickets)
   */
  async verifyPayment({
    paymentId,
    orderId,
    razorpayOrderId,
    razorpayPaymentId,
    razorpaySignature,
    transactionReference,
    paymentMethod = 'UPI',
    bookingReference
  }) {
    const effectiveOrderId = orderId || razorpayOrderId;
    const effectiveTxnRef = transactionReference || razorpayPaymentId || `TXN-PF-${Date.now()}`;

    const payload = {
      paymentId,
      orderId: effectiveOrderId,
      razorpayOrderId: effectiveOrderId,
      razorpayPaymentId: effectiveTxnRef,
      razorpaySignature: razorpaySignature || '',
      transactionReference: effectiveTxnRef,
      paymentMethod,
      bookingReference
    };

    const res = await fetch(`${PAYMENT_URL}/api/payments/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({ message: 'Payment verification failed' }));
      throw new Error(err.message || 'Payment verification error');
    }

    return await res.json();
  },

  /**
   * 7. Helper to obtain test signature
   */
  async getDemoSignature(orderId, paymentId) {
    const res = await fetch(
      `${PAYMENT_URL}/api/payments/demo-signature?orderId=${encodeURIComponent(orderId)}&paymentId=${encodeURIComponent(paymentId)}`
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({ message: 'Demo signature disabled or unavailable' }));
      throw new Error(err.message || 'Demo signature unavailable');
    }
    const data = await res.json();
    return data.signature;
  },

  /**
   * 8. Get User Bookings from Database
   */
  async getMyBookings(email = '', phone = '') {
    const params = new URLSearchParams();
    if (email) params.append('email', email);
    if (phone) params.append('phone', phone);

    const queryString = params.toString() ? `?${params.toString()}` : '';
    const res = await fetch(`${BACKEND_URL}/api/bookings/my-bookings${queryString}`);
    if (!res.ok) {
      throw new Error('Could not retrieve bookings from database');
    }
    return await res.json();
  },

  /**
   * 8b. Real-Time Payment & Refunds Dashboard Summary
   */
  async getPaymentDashboardSummary() {
    try {
      const res = await fetch(`${PAYMENT_URL}/api/bookings/payment-summary`);
      if (res.ok) {
        return await res.json();
      }
    } catch (e) {
      console.warn('Payment summary API notice:', e);
    }
    return {
      totalBookings: 0,
      confirmedBookings: 0,
      cancelledBookings: 0,
      grossTotal: 0,
      netSettledTotal: 0,
      totalRefunded: 0,
      activeRefundWindows: 0,
      policyNotice: '100% full refund within 24h grace period. All seats restored to inventory.'
    };
  },

  /**
   * Local storage cache helpers to ensure newly booked tickets are always preserved on device
   */
  saveLocalBooking(booking) {
    if (!booking || !booking.bookingReference) return;
    try {
      const existing = this.getLocalBookings();
      const filtered = existing.filter((b) => b.bookingReference !== booking.bookingReference);
      filtered.unshift({
        ...booking,
        savedAt: new Date().toISOString()
      });
      localStorage.setItem('ziniworld_user_bookings', JSON.stringify(filtered.slice(0, 50)));
    } catch (e) {
      console.warn('Could not cache local booking:', e);
    }
  },

  getLocalBookings() {
    try {
      const raw = localStorage.getItem('ziniworld_user_bookings');
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  },

  /**
   * 9. Get Booking Details by Reference
   */
  async getBooking(bookingReference) {
    const res = await fetch(`${BACKEND_URL}/api/bookings/${encodeURIComponent(bookingReference)}`);
    if (!res.ok) {
      throw new Error('Booking not found');
    }
    return await res.json();
  },

  /**
   * 10. Cancel a Booking (Subject to 24-Hour Policy Window)
   */
  async cancelBooking(bookingReference, reason = 'Customer requested cancellation') {
    const res = await fetch(`${BACKEND_URL}/api/bookings/${encodeURIComponent(bookingReference)}/cancel`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason })
    });

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      const error = new Error(data.message || 'Cancellation error');
      error.eligibleForRefund = data.eligibleForRefund !== false;
      error.hoursElapsed = data.hoursElapsed;
      error.refundPolicyUrl = data.refundPolicyUrl;
      throw error;
    }

    return data;
  }
};
