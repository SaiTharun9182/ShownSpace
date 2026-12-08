import React, { useState } from 'react';
import {
  CreditCard,
  DollarSign,
  CheckCircle2,
  AlertCircle,
  Clock,
  Send,
  Users,
  ShieldCheck,
  ChevronRight,
  Sparkles,
  ArrowRight,
  Info,
  UserCheck,
  UserX,
  Lock
} from 'lucide-react';
import { MOCK_EVENTS } from '../../../data/events';
import { formatCurrency } from '../../../utils/currency';
import { useRoomsStore } from '../../../store/roomsStore';
import { useAppStore } from '../../../store/appStore';
import { bookingPaymentService } from '../../../services/bookingPaymentService';

export function RoomPaymentsTab({ room, onBookingConfirmed }) {
  const { setPaymentMode, updateMemberContribution, toggleMemberPaid, confirmFinalBooking } = useRoomsStore();
  const { demoUser, addToast } = useAppStore();

  const [checkoutModalOpen, setCheckoutModalOpen] = useState(false);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState('upi-demo');
  const [isProcessing, setIsProcessing] = useState(false);

  if (!room) return null;

  const currentUserId = demoUser?.id || 'usr-veera';
  const isHost = Boolean(room.members.find((m) => m.id === currentUserId)?.isHost);
  const selectedEvent = MOCK_EVENTS.find((e) => e.id === room.selectedEventId) || MOCK_EVENTS[0];

  // Active payment mode: 'pay_for_everyone' | 'split_payment'
  const paymentMode = room.paymentMode || (room.splitMode === 'host_pays' ? 'pay_for_everyone' : 'split_payment');

  // Participant eligibility: Count only participants who are included in the booking (joined/confirmed or host)
  // Pending invitations or declined members are not included in the payable count
  const eligibleMembers = room.members.filter(
    (m) => m.isHost || m.status === 'confirmed' || m.status === 'joined'
  );
  const pendingMembers = room.members.filter((m) => !eligibleMembers.some((em) => em.id === m.id));
  const eligibleCount = Math.max(1, eligibleMembers.length);

  // Dynamic booking totals based on real event price & seat preferences
  const baseTicketPrice = selectedEvent?.startingPrice || 999;
  const seatCount = room.seats.length > 0 ? room.seats.length : eligibleCount;
  const seatSubtotal = room.seats.length > 0
    ? room.seats.reduce((acc, s) => acc + (s.price || baseTicketPrice), 0)
    : baseTicketPrice * eligibleCount;

  const convenienceFee = seatCount * 45;
  const gst = Math.round(convenienceFee * 0.18);
  const bookingTotal = seatSubtotal + convenienceFee + gst;

  // Dynamically calculate shares
  // Pay for Everyone: Creator pays bookingTotal, others pay 0
  const creatorPayable = bookingTotal;

  // Split Payment: equal distribution with exact 2-decimal and remainder rounding
  const baseShare = Math.floor((bookingTotal / eligibleCount) * 100) / 100;
  const remainder = Math.round((bookingTotal - (baseShare * eligibleCount)) * 100) / 100;

  // Calculate collected and outstanding amounts
  let amountReceived = 0;
  if (paymentMode === 'pay_for_everyone') {
    const hostMember = room.members.find((m) => m.isHost);
    amountReceived = hostMember?.isPaid ? bookingTotal : 0;
  } else {
    amountReceived = eligibleMembers.reduce((acc, m) => {
      if (m.isPaid) {
        const share = m.isHost ? baseShare + remainder : baseShare;
        return acc + (m.contribution || share);
      }
      return acc;
    }, 0);
  }

  const remainingDue = Math.max(0, bookingTotal - amountReceived);
  const progressPercent = Math.min(100, Math.round((amountReceived / (bookingTotal || 1)) * 100));

  // Determine overall payment status & booking status
  let overallPaymentStatus = 'Pending';
  if (amountReceived >= bookingTotal) {
    overallPaymentStatus = 'Paid';
  } else if (amountReceived > 0) {
    overallPaymentStatus = 'Partially Paid';
  }

  let overallBookingStatus = 'Planning';
  if (room.status === 'confirmed') {
    overallBookingStatus = 'Confirmed';
  } else if (overallPaymentStatus === 'Paid') {
    overallBookingStatus = 'Awaiting Final Issuance';
  } else if (overallPaymentStatus === 'Partially Paid') {
    overallBookingStatus = 'Collecting Shares';
  } else {
    overallBookingStatus = 'Awaiting Payment';
  }

  const handleModeSelection = (newMode) => {
    if (room.status === 'confirmed') {
      addToast({
        title: 'Booking Confirmed',
        message: 'Payment mode cannot be changed on an already confirmed booking.',
        type: 'error'
      });
      return;
    }
    if (isProcessing) return;

    setPaymentMode(room.id, newMode);

    // Recalculate contributions in store
    if (newMode === 'pay_for_everyone') {
      room.members.forEach((m) => {
        updateMemberContribution(room.id, m.id, m.isHost ? bookingTotal : 0);
      });
    } else {
      room.members.forEach((m) => {
        const share = m.isHost ? baseShare + remainder : baseShare;
        updateMemberContribution(room.id, m.id, share);
      });
    }

    addToast({
      title: 'Payment Mode Updated',
      message: `Switched to ${newMode === 'pay_for_everyone' ? 'Pay for Everyone (Creator Pays Full)' : 'Split Payment (Equally Shared)'}.`,
      type: 'info'
    });
  };

  const handleToggleMember = (memberId) => {
    if (room.status === 'confirmed') return;
    toggleMemberPaid(room.id, memberId);
  };

  const handleReminder = (member) => {
    addToast({
      title: 'Payment Reminder Sent (Simulated)',
      message: `A notification alert was dispatched to ${member.name}.`,
      type: 'info'
    });
  };

  const handleFinalCheckout = async () => {
    if (isProcessing) return; // Prevent duplicate payment submissions
    setIsProcessing(true);

    try {
      // 1. Create Squad Order in Backend H2 Database
      const order = await bookingPaymentService.createSquadOrder({
        eventId: selectedEvent?.id || 'evt-hyd-01',
        eventTitle: selectedEvent?.title || 'Squad Event',
        eventDate: selectedEvent?.dateTime || 'Upcoming',
        venue: selectedEvent?.venue || 'Main Venue',
        ticketTierId: 'squad-tier',
        ticketTierName: 'Squad Pass',
        declaredPricePerAttendee: baseTicketPrice,
        paymentMode: paymentMode,
        payerName: demoUser?.name || 'Veera Reddy',
        payerEmail: demoUser?.email || 'veera.reddy@ziniworld.demo',
        payerPhone: '9876543210',
        members: eligibleMembers.map((m) => ({
          name: m.name,
          email: m.email || `${m.id}@ziniworld.demo`,
          isHost: m.isHost,
          isPaid: m.isPaid
        })),
        roomId: room.id,
        roomCode: room.inviteCode || room.code || 'SQUAD-PASS',
        selectedSeats: room.seats.map((s) => s.id)
      });

      // 2. Obtain signature & verify with backend
      const paymentId = `pay_squad_${Date.now()}`;
      const signature = await bookingPaymentService.getDemoSignature(order.razorpayOrderId, paymentId);

      await bookingPaymentService.verifyPayment({
        paymentId: order.internalPaymentId,
        orderId: order.razorpayOrderId,
        razorpayOrderId: order.razorpayOrderId,
        razorpayPaymentId: paymentId,
        razorpaySignature: signature,
        transactionReference: paymentId,
        paymentMethod: selectedPaymentMethod === 'upi-demo' ? 'UPI' : 'CREDIT_CARD',
        bookingReference: order.bookingReference
      });

      const squadBookingRef = order.bookingReference || `ZW-SB-${Math.random().toString(36).substring(2, 10).toUpperCase()}`;

      confirmFinalBooking(room.id, {
        totalAmount: bookingTotal,
        paymentMethod: selectedPaymentMethod === 'upi-demo' ? 'UPI Squad Pay (Live Backend)' : 'Creator Corporate Card (Live Backend)',
        bookingReference: squadBookingRef
      });

      // Also cache in local bookings so it immediately shows in My Bookings
      bookingPaymentService.saveLocalBooking({
        bookingReference: squadBookingRef,
        eventId: selectedEvent?.id || room.selectedEventId,
        eventTitle: selectedEvent?.title || room.name,
        eventDate: selectedEvent?.dateTime || room.showtime || 'Upcoming Show',
        venue: selectedEvent?.venue || room.venue || 'Hyderabad Venue',
        ticketTierName: 'Squad Group Pass',
        quantity: eligibleCount,
        unitPrice: baseTicketPrice,
        subtotal: seatSubtotal,
        grandTotal: bookingTotal,
        attendeeName: demoUser?.name || 'Veera Reddy',
        attendeeEmail: demoUser?.email || 'veera.reddy@ziniworld.demo',
        attendeePhone: '9876543210',
        bookingStatus: 'CONFIRMED',
        paymentStatus: 'SUCCESS',
        paymentMethod: selectedPaymentMethod === 'upi-demo' ? 'UPI Squad Pay' : 'Creator Card',
        seats: room.seats.map((s) => `Seat ${s.id}`),
        createdAt: new Date().toISOString(),
        confirmedAt: new Date().toISOString(),
        canCancel: true,
        cancellationHoursRemaining: 24,
        isSquadBooking: true,
        roomId: room.id,
        roomName: room.name,
        roomCode: room.code,
        paymentMode: paymentMode,
        members: eligibleMembers
      });

      setIsProcessing(false);
      setCheckoutModalOpen(false);
      addToast({
        title: 'Squad Booking Confirmed in Database! 🎉',
        message: `Booking ${squadBookingRef} confirmed. Digital tickets and passes generated for all squad members.`,
        type: 'success',
        duration: 5000
      });
      if (onBookingConfirmed) onBookingConfirmed();

    } catch (err) {
      console.warn('Squad booking API fallback:', err);
      const fallbackRef = `ZW-SB-${Math.random().toString(36).substring(2, 10).toUpperCase()}`;

      confirmFinalBooking(room.id, {
        totalAmount: bookingTotal,
        paymentMethod: selectedPaymentMethod === 'upi-demo' ? 'UPI Squad Pay (Demo)' : 'Creator Corporate Card (Demo)',
        bookingReference: fallbackRef
      });

      bookingPaymentService.saveLocalBooking({
        bookingReference: fallbackRef,
        eventId: selectedEvent?.id || room.selectedEventId,
        eventTitle: selectedEvent?.title || room.name,
        eventDate: selectedEvent?.dateTime || room.showtime || 'Upcoming Show',
        venue: selectedEvent?.venue || room.venue || 'Hyderabad Venue',
        ticketTierName: 'Squad Group Pass',
        quantity: eligibleCount,
        unitPrice: baseTicketPrice,
        subtotal: seatSubtotal,
        grandTotal: bookingTotal,
        attendeeName: demoUser?.name || 'Veera Reddy',
        attendeeEmail: demoUser?.email || 'veera.reddy@ziniworld.demo',
        attendeePhone: '9876543210',
        bookingStatus: 'CONFIRMED',
        paymentStatus: 'SUCCESS',
        paymentMethod: selectedPaymentMethod === 'upi-demo' ? 'UPI Squad Pay' : 'Creator Card',
        seats: room.seats.map((s) => `Seat ${s.id}`),
        createdAt: new Date().toISOString(),
        confirmedAt: new Date().toISOString(),
        canCancel: true,
        cancellationHoursRemaining: 24,
        isSquadBooking: true,
        roomId: room.id,
        roomName: room.name,
        roomCode: room.code,
        paymentMode: paymentMode,
        members: eligibleMembers
      });
      setIsProcessing(false);
      setCheckoutModalOpen(false);
      addToast({
        title: 'Squad Booking Confirmed! 🎉',
        message: 'Digital tickets and passes have been generated for all squad members.',
        type: 'success',
        duration: 5000
      });
      if (onBookingConfirmed) onBookingConfirmed();
    }
  };


  return (
    <div className="space-y-6">
      {/* 1. PAYMENT MODE SELECTION SECTION */}
      <div className="bg-white rounded-3xl border border-border/80 shadow-card p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-border/70">
          <div>
            <h3 className="text-base font-extrabold text-brandText flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-primary" />
              <span>Squad Payment Selection</span>
            </h3>
            <p className="text-xs text-brandText-secondary mt-0.5">
              Choose how your squad settles the booking amount
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <span className="text-xs font-bold px-3 py-1 rounded-full bg-primary-50 text-primary">
              {eligibleCount} Eligible Participant{eligibleCount > 1 ? 's' : ''}
            </span>
          </div>
        </div>

        {/* Option A vs Option B Selectable Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Option A — Pay for Everyone */}
          <div
            onClick={() => handleModeSelection('pay_for_everyone')}
            className={`p-5 rounded-2xl border-2 cursor-pointer transition-all relative ${
              paymentMode === 'pay_for_everyone'
                ? 'border-primary bg-primary-50/30 ring-2 ring-primary/20 shadow-xs'
                : 'border-border bg-white hover:border-gray-300'
            }`}
          >
            <div className="flex items-start gap-3">
              <input
                type="radio"
                name="paymentModeSelector"
                checked={paymentMode === 'pay_for_everyone'}
                onChange={() => handleModeSelection('pay_for_everyone')}
                className="mt-1 accent-primary cursor-pointer w-4 h-4"
              />
              <div className="space-y-2 flex-1">
                <div>
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-bold text-brandText">Option A — Pay for Everyone</h4>
                    <span className="text-[10px] font-bold uppercase tracking-wider bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full">
                      Creator Only
                    </span>
                  </div>
                  <p className="text-xs text-brandText-secondary mt-1 leading-relaxed">
                    The room creator pays the complete booking total. Other squad members do not make individual payments.
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-white/80 border border-primary/20 text-xs space-y-1">
                  <div className="flex justify-between">
                    <span className="text-brandText-secondary">Creator Payable:</span>
                    <span className="font-extrabold text-primary text-sm">{formatCurrency(creatorPayable)}</span>
                  </div>
                  <div className="flex justify-between text-[11px] text-brandText-muted">
                    <span>Other Squad Members:</span>
                    <span className="font-semibold text-emerald-600">₹0 each</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Option B — Split Payment */}
          <div
            onClick={() => handleModeSelection('split_payment')}
            className={`p-5 rounded-2xl border-2 cursor-pointer transition-all relative ${
              paymentMode === 'split_payment'
                ? 'border-primary bg-primary-50/30 ring-2 ring-primary/20 shadow-xs'
                : 'border-border bg-white hover:border-gray-300'
            }`}
          >
            <div className="flex items-start gap-3">
              <input
                type="radio"
                name="paymentModeSelector"
                checked={paymentMode === 'split_payment'}
                onChange={() => handleModeSelection('split_payment')}
                className="mt-1 accent-primary cursor-pointer w-4 h-4"
              />
              <div className="space-y-2 flex-1">
                <div>
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-bold text-brandText">Option B — Split Payment</h4>
                    <span className="text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
                      Equal Share
                    </span>
                  </div>
                  <p className="text-xs text-brandText-secondary mt-1 leading-relaxed">
                    The booking amount is distributed equally among confirmed squad participants.
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-white/80 border border-primary/20 text-xs space-y-1">
                  <div className="flex justify-between">
                    <span className="text-brandText-secondary">Per-Person Share:</span>
                    <span className="font-extrabold text-brandText text-sm">{formatCurrency(baseShare)}</span>
                  </div>
                  <div className="flex justify-between text-[11px] text-brandText-muted">
                    <span>Eligible Squad Members:</span>
                    <span className="font-semibold text-brandText">{eligibleCount} confirmed</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Dynamic Payment Progress Bar */}
        <div className="space-y-1.5 pt-2">
          <div className="flex justify-between text-xs font-semibold">
            <span className="text-brandText">Payment Collection Progress</span>
            <span className="text-primary font-bold">
              {formatCurrency(amountReceived)} of {formatCurrency(bookingTotal)} ({progressPercent}%)
            </span>
          </div>
          <div className="w-full h-3 rounded-full bg-gray-100 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                progressPercent === 100
                  ? 'bg-emerald-500'
                  : 'bg-gradient-to-r from-amber-500 to-primary'
              }`}
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* 2. DYNAMIC PAYMENT & BOOKING SUMMARY STRIP */}
      {paymentMode === 'pay_for_everyone' ? (
        /* In Pay for Everyone Mode */
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white p-4 rounded-2xl border border-border/80 shadow-xs space-y-1">
            <span className="text-[10px] uppercase font-bold text-brandText-muted block">Total Booking Amount</span>
            <span className="text-xl font-black text-brandText">{formatCurrency(bookingTotal)}</span>
            <span className="text-[10px] text-brandText-muted block">Complete squad total</span>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-border/80 shadow-xs space-y-1">
            <span className="text-[10px] uppercase font-bold text-brandText-muted block">Eligible Participants</span>
            <span className="text-xl font-black text-brandText">{eligibleCount} Included</span>
            <span className="text-[10px] text-brandText-muted block">Excludes pending invites</span>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-border/80 shadow-xs space-y-1">
            <span className="text-[10px] uppercase font-bold text-brandText-muted block">Creator Payable</span>
            <span className="text-xl font-black text-primary">{formatCurrency(creatorPayable)}</span>
            <span className="text-[10px] text-brandText-muted block">Full payable by host</span>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-border/80 shadow-xs space-y-1">
            <span className="text-[10px] uppercase font-bold text-brandText-muted block">Others' Contribution</span>
            <span className="text-xl font-black text-emerald-600">₹0</span>
            <span className="text-[10px] text-brandText-muted block">Covered by creator</span>
          </div>
        </div>
      ) : (
        /* In Split Payment Mode */
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white p-4 rounded-2xl border border-border/80 shadow-xs space-y-1">
            <span className="text-[10px] uppercase font-bold text-brandText-muted block">Total Booking Amount</span>
            <span className="text-xl font-black text-brandText">{formatCurrency(bookingTotal)}</span>
            <span className="text-[10px] text-brandText-muted block">All tickets & fees</span>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-border/80 shadow-xs space-y-1">
            <span className="text-[10px] uppercase font-bold text-brandText-muted block">Eligible Participants</span>
            <span className="text-xl font-black text-brandText">{eligibleCount} Members</span>
            <span className="text-[10px] text-brandText-muted block">Active confirmed</span>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-border/80 shadow-xs space-y-1">
            <span className="text-[10px] uppercase font-bold text-brandText-muted block">Per-Person Share</span>
            <span className="text-xl font-black text-primary">{formatCurrency(baseShare)}</span>
            <span className="text-[10px] text-brandText-muted block">Calculated dynamically</span>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-border/80 shadow-xs space-y-1">
            <span className="text-[10px] uppercase font-bold text-brandText-muted block">Remaining Amount Due</span>
            <span className={`text-xl font-black ${remainingDue === 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
              {formatCurrency(remainingDue)}
            </span>
            <span className="text-[10px] text-brandText-muted block">
              {remainingDue === 0 ? 'All shares collected' : 'Awaiting members'}
            </span>
          </div>
        </div>
      )}

      {/* Booking Status & Payment Status Strip */}
      <div className="p-4 rounded-2xl bg-gradient-to-r from-gray-50 to-primary-50/30 border border-border flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <span className="text-brandText-muted font-bold uppercase tracking-wider text-[10px]">Booking Status:</span>
            <span className="font-extrabold px-2.5 py-0.5 rounded-full bg-white border border-border text-brandText">
              {overallBookingStatus}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-brandText-muted font-bold uppercase tracking-wider text-[10px]">Payment Status:</span>
            <span
              className={`font-extrabold px-2.5 py-0.5 rounded-full ${
                overallPaymentStatus === 'Paid'
                  ? 'bg-emerald-100 text-emerald-800'
                  : overallPaymentStatus === 'Partially Paid'
                  ? 'bg-amber-100 text-amber-800'
                  : 'bg-rose-100 text-rose-800'
              }`}
            >
              {overallPaymentStatus}
            </span>
          </div>
        </div>

        <span className="text-[11px] text-brandText-secondary text-center sm:text-right">
          Mode: <strong>{paymentMode === 'pay_for_everyone' ? 'Pay for Everyone' : 'Split Payment'}</strong>
        </span>
      </div>

      {/* 3. SQUAD MEMBER LIST & PAYMENT BREAKDOWN */}
      <div className="bg-white rounded-3xl border border-border/80 shadow-card p-6 space-y-5">
        <div className="flex items-center justify-between pb-3 border-b border-border/70">
          <div>
            <h4 className="text-sm font-bold text-brandText uppercase tracking-wider">
              Squad Member Participation & Contributions
            </h4>
            <p className="text-xs text-brandText-secondary mt-0.5">
              Only confirmed squad participants are counted toward the booking total
            </p>
          </div>
          <span className="text-xs text-brandText-muted font-semibold">
            {eligibleMembers.length} Joined • {pendingMembers.length} Pending
          </span>
        </div>

        {/* Eligible Members List */}
        <div className="space-y-2.5">
          {eligibleMembers.map((member) => {
            const hasSeat = room.seats.find((s) => s.memberId === member.id);
            const memberPayable = paymentMode === 'pay_for_everyone'
              ? (member.isHost ? creatorPayable : 0)
              : (member.isHost ? baseShare + remainder : baseShare);

            const isPaid = Boolean(member.isPaid);

            return (
              <div
                key={member.id}
                className="p-4 rounded-2xl border border-border/80 bg-white hover:border-gray-300 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs"
              >
                <div className="flex items-center gap-3">
                  <img
                    src={member.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${member.name}`}
                    alt={member.name}
                    className="w-10 h-10 rounded-full object-cover ring-2 ring-gray-100"
                  />
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-brandText">{member.name}</span>
                      {member.isHost && (
                        <span className="text-[9px] bg-amber-100 text-amber-800 font-extrabold px-2 py-0.2 rounded-full">
                          Creator / Organizer
                        </span>
                      )}
                      {hasSeat && (
                        <span className="text-[10px] font-mono font-bold text-primary bg-primary-50 px-1.5 py-0.2 rounded">
                          Seat {hasSeat.id}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-[11px] text-brandText-secondary">{member.email}</span>
                      <span className="text-brandText-muted text-[10px]">•</span>
                      <span className="text-[10px] text-emerald-700 font-semibold bg-emerald-50 px-1.5 py-0.2 rounded">
                        Confirmed Participant
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 self-end sm:self-auto">
                  {/* Share Amount */}
                  <div className="text-right">
                    <span className="text-sm font-black text-brandText block">
                      {formatCurrency(memberPayable)}
                    </span>
                    <span className="text-[10px] text-brandText-muted block">
                      {paymentMode === 'pay_for_everyone'
                        ? (member.isHost ? 'Pays Full Total' : 'Covered by Host')
                        : 'Equal Share'}
                    </span>
                  </div>

                  {/* Payment Status Pill */}
                  <span
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 ${
                      isPaid
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {isPaid ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
                    <span>{isPaid ? 'Paid' : 'Pending'}</span>
                  </span>

                  {/* Interactive toggle for host demo simulation */}
                  {room.status !== 'confirmed' && (
                    <button
                      type="button"
                      onClick={() => handleToggleMember(member.id)}
                      className="text-[11px] font-bold text-primary hover:underline px-2 py-1"
                      title="Simulate payment status toggle"
                    >
                      {isPaid ? 'Mark Unpaid' : 'Simulate Pay'}
                    </button>
                  )}

                  {/* Reminder button */}
                  {!isPaid && !member.isHost && (
                    <button
                      type="button"
                      onClick={() => handleReminder(member)}
                      className="p-1.5 rounded-xl text-brandText-muted hover:text-primary hover:bg-primary-50 transition-colors"
                      title="Send payment reminder"
                    >
                      <Send className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Pending Invitations (Clearly isolated and not charged) */}
        {pendingMembers.length > 0 && (
          <div className="space-y-2 pt-2 border-t border-dashed border-border/80">
            <span className="text-[11px] font-bold uppercase tracking-wider text-brandText-muted block">
              Pending Invitations (Not counted in payable total until accepted)
            </span>
            <div className="space-y-2">
              {pendingMembers.map((member) => (
                <div
                  key={member.id}
                  className="p-3 rounded-2xl border border-dashed border-border bg-gray-50/60 flex items-center justify-between text-xs"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-full bg-gray-200 flex items-center justify-center text-[11px] font-bold text-brandText-secondary">
                      {member.name.charAt(0)}
                    </div>
                    <div>
                      <span className="font-semibold text-brandText block">{member.name}</span>
                      <span className="text-[11px] text-brandText-muted block">{member.email}</span>
                    </div>
                  </div>
                  <span className="text-[11px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                    Invitation Sent • Pending
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Cost Breakdown Transparency Accordion */}
        <div className="p-4 rounded-2xl bg-gray-50 border border-border/80 space-y-2 text-xs text-brandText-secondary">
          <div className="flex justify-between">
            <span>Ticket Passes Subtotal ({seatCount} participant{seatCount > 1 ? 's' : ''}):</span>
            <span className="font-semibold text-brandText">{formatCurrency(seatSubtotal)}</span>
          </div>
          <div className="flex justify-between">
            <span>Convenience & Booking Fee (₹45 / pass):</span>
            <span className="font-semibold text-brandText">{formatCurrency(convenienceFee)}</span>
          </div>
          <div className="flex justify-between">
            <span>Integrated GST @ 18%:</span>
            <span className="font-semibold text-brandText">{formatCurrency(gst)}</span>
          </div>
          <div className="flex justify-between pt-2 border-t border-border/60 text-sm font-black text-brandText">
            <span>Grand Total:</span>
            <span className="text-primary">{formatCurrency(bookingTotal)}</span>
          </div>
        </div>

        {/* Final Host Checkout Action */}
        <div className="pt-2">
          {room.status === 'confirmed' ? (
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-center space-y-1">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-800 flex items-center justify-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                Squad Booking Confirmed & Verified!
              </span>
              <p className="text-xs text-emerald-700">
                Individual digital passes and verified QR codes are ready in the room header.
              </p>
            </div>
          ) : (
            <button
              type="button"
              disabled={isProcessing}
              onClick={() => setCheckoutModalOpen(true)}
              className="w-full py-4 rounded-2xl bg-primary hover:bg-primary-hover disabled:bg-gray-300 text-white font-extrabold text-sm shadow-lg shadow-primary/25 transition-all flex items-center justify-center gap-2"
            >
              <Sparkles className="w-4 h-4" />
              <span>
                {paymentMode === 'pay_for_everyone'
                  ? `Pay for Everyone & Confirm (${formatCurrency(bookingTotal)})`
                  : remainingDue === 0
                  ? `All Shares Collected • Confirm Passes (${formatCurrency(bookingTotal)})`
                  : `Proceed to Squad Checkout (${formatCurrency(bookingTotal)})`}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Simulated Checkout Modal */}
      {checkoutModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => !isProcessing && setCheckoutModalOpen(false)}
          />

          <div className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-border p-6 z-10 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
                  <CreditCard className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-brandText">Squad Booking Checkout</h3>
                  <p className="text-xs text-brandText-secondary">{room.name}</p>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <div className="p-4 rounded-2xl bg-gray-50 border border-border space-y-2 text-xs">
                <div className="flex justify-between font-bold text-brandText">
                  <span>Selected Event:</span>
                  <span className="truncate max-w-[220px] text-right">{selectedEvent?.title}</span>
                </div>
                <div className="flex justify-between text-brandText-secondary">
                  <span>Payment Mode:</span>
                  <span className="font-semibold text-brandText">
                    {paymentMode === 'pay_for_everyone' ? 'Pay for Everyone (Creator Pays Full)' : 'Split Payment (Equally Shared)'}
                  </span>
                </div>
                <div className="flex justify-between text-brandText-secondary">
                  <span>Eligible Attendees:</span>
                  <span>{eligibleCount} Squad Guests</span>
                </div>
                <div className="flex justify-between text-brandText-secondary">
                  <span>Assigned Seats:</span>
                  <span>{room.seats.map((s) => s.id).join(', ') || 'General Admission'}</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-border font-extrabold text-sm text-brandText">
                  <span>Total Payable:</span>
                  <span className="text-primary">{formatCurrency(bookingTotal)}</span>
                </div>
              </div>

              {/* Payment Methods */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-brandText mb-1.5">
                  Demo Payment Gateway Selection
                </label>
                <div className="space-y-2">
                  <label className="flex items-center gap-3 p-3 rounded-2xl border border-border hover:bg-gray-50 cursor-pointer">
                    <input
                      type="radio"
                      name="paymentMethodSelect"
                      checked={selectedPaymentMethod === 'upi-demo'}
                      onChange={() => setSelectedPaymentMethod('upi-demo')}
                      className="accent-primary"
                    />
                    <div>
                      <span className="text-xs font-bold text-brandText block">UPI Auto-Collect (Demo Gateway)</span>
                      <span className="text-[11px] text-brandText-secondary">Instant settlement simulation via UPI VPA IDs</span>
                    </div>
                  </label>

                  <label className="flex items-center gap-3 p-3 rounded-2xl border border-border hover:bg-gray-50 cursor-pointer">
                    <input
                      type="radio"
                      name="paymentMethodSelect"
                      checked={selectedPaymentMethod === 'card-demo'}
                      onChange={() => setSelectedPaymentMethod('card-demo')}
                      className="accent-primary"
                    />
                    <div>
                      <span className="text-xs font-bold text-brandText block">Creator Payment Card (Demo)</span>
                      <span className="text-[11px] text-brandText-secondary">Host card settles grand total in full</span>
                    </div>
                  </label>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-amber-50 text-[11px] text-amber-900 leading-relaxed border border-amber-200">
                <strong>Demonstration Flow:</strong> This is a frontend demonstration. No real bank accounts are charged. Clicking Confirm completes the simulation, marks the squad booking Confirmed, and issues passes for all attendees.
              </div>
            </div>

            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => setCheckoutModalOpen(false)}
                className="flex-1 py-3 rounded-2xl bg-gray-100 hover:bg-gray-200 text-xs font-bold text-brandText transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isProcessing}
                onClick={handleFinalCheckout}
                className="flex-1 py-3 rounded-2xl bg-primary hover:bg-primary-hover disabled:bg-gray-300 text-white text-xs font-bold shadow-md shadow-primary/20 transition-all flex items-center justify-center gap-1.5"
              >
                {isProcessing ? (
                  <span>Processing Payment...</span>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Confirm & Generate Passes</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
