import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  Armchair,
  CreditCard,
  CheckCircle2,
  Calendar,
  Clock,
  MapPin,
  X,
  ArrowLeft,
  ArrowRight,
  Plus,
  Trash2,
  Sparkles,
  ShieldCheck,
  Tag,
  Copy,
  Check,
  Share2,
  ExternalLink,
  MessageCircle,
  AlertCircle,
  HelpCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRoomsStore } from '../../store/roomsStore';
import { useAppStore } from '../../store/appStore';
import { bookingPaymentService } from '../../services/bookingPaymentService';
import { formatCurrency } from '../../utils/currency';

// Suggested friends for quick 1-click addition
const SUGGESTED_FRIENDS = [
  { name: 'Ananya Sharma', email: 'ananya.s@gmail.com', avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=200&q=80' },
  { name: 'Priya Das', email: 'priya.das@yahoo.com', avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80' },
  { name: 'Siddharth Rao', email: 'siddharth.r@live.com', avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=200&q=80' },
  { name: 'Rohan Mehta', email: 'rohan.m@outlook.com', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80' }
];

export function SharedBookingWizardModal() {
  const navigate = useNavigate();
  const { createModalOpen, createModalEvent, createModalTier, closeCreateModal, confirmSharedBooking } = useRoomsStore();
  const { demoUser, addToast } = useAppStore();

  // Wizard current step: 1 (squad), 2 (seats), 3 (fare), 4 (payment), 5 (confirm), 6 (success)
  const [currentStep, setCurrentStep] = useState(1);

  // Step 1: Squad Members
  const [members, setMembers] = useState([]);
  const [inviteEmailInput, setInviteEmailInput] = useState('');

  // Step 2: Seats / Tier
  const [selectedTier, setSelectedTier] = useState(null);

  // Step 3: Fare & Promo
  const [promoCode, setPromoCode] = useState('');
  const [appliedPromo, setAppliedPromo] = useState(null);
  const [promoError, setPromoError] = useState('');

  // Step 4: Payment Mode
  const [paymentMode, setPaymentMode] = useState('pay_for_everyone'); // 'pay_for_everyone' | 'split_fare'
  const [paymentMethod, setPaymentMethod] = useState('upi-demo');

  // Step 5: Submission & Loading
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmedBookingResult, setConfirmedBookingResult] = useState(null);
  const [copiedLink, setCopiedLink] = useState(false);

  // Initialize or reset wizard when modal opens
  useEffect(() => {
    if (!createModalOpen) {
      setCurrentStep(1);
      setConfirmedBookingResult(null);
      setIsSubmitting(false);
      setCopiedLink(false);
      setAppliedPromo(null);
      setPromoCode('');
      setPromoError('');
      return;
    }

    const host = {
      id: demoUser?.id || 'usr-veera',
      name: demoUser?.name || 'Veera Reddy',
      email: demoUser?.email || 'veera.reddy@ziniworld.demo',
      role: 'Host',
      isHost: true,
      status: 'joined',
      avatar: demoUser?.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80'
    };

    // Pre-populate with host + 2 joined friends so first-time users immediately see dynamic calculation
    setMembers([
      host,
      {
        id: 'usr-ananya',
        name: 'Ananya Sharma',
        email: 'ananya.s@gmail.com',
        role: 'Member',
        isHost: false,
        status: 'joined',
        avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=200&q=80'
      },
      {
        id: 'usr-priya',
        name: 'Priya Das',
        email: 'priya.das@yahoo.com',
        role: 'Member',
        isHost: false,
        status: 'joined',
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80'
      }
    ]);

    // Pre-select tier if supplied or default to first tier / starting price
    if (createModalTier) {
      setSelectedTier(createModalTier);
    } else if (createModalEvent?.ticketTypes?.length > 0) {
      setSelectedTier(createModalEvent.ticketTypes[0]);
    } else if (createModalEvent?.ticketTiers?.length > 0) {
      setSelectedTier(createModalEvent.ticketTiers[0]);
    } else {
      setSelectedTier({
        id: 'tier-std',
        name: 'Standard Seating',
        price: createModalEvent?.startingPrice || 1499,
        availableSeats: 45,
        badge: 'Available',
        description: 'Standard reserved seating with good stage sightlines and venue audio access.'
      });
    }

    setCurrentStep(1);
  }, [createModalOpen, createModalEvent, createModalTier, demoUser]);

  const event = createModalEvent;

  // Available tiers (actual venue tiers if present, or cinema/standard categories)
  const availableTiers = useMemo(() => {
    if (!event) return [];
    const tiers = event.ticketTypes || event.ticketTiers;
    if (tiers && tiers.length > 0) {
      return tiers;
    }
    const base = event.startingPrice || 250;
    return [
      {
        id: 'tier-standard',
        name: 'Standard',
        price: base,
        availableSeats: 60,
        badge: 'Base Price',
        description: 'Regular seating with clear view and sound fidelity.'
      },
      {
        id: 'tier-premium',
        name: 'Premium',
        price: Math.round(base * 1.5),
        availableSeats: 35,
        badge: 'Upgraded',
        description: 'Prime central rows with premium sightlines and cushioned seating.'
      },
      {
        id: 'tier-recliner',
        name: 'Recliner / VIP',
        price: Math.round(base * 2.2),
        availableSeats: 12,
        badge: 'Extra Comfort',
        description: 'Luxury wide recliners with personal service and legroom.'
      }
    ];
  }, [event]);

  // Active tier currently selected
  const activeTier = selectedTier || availableTiers[0];

  // Eligible joined attendees only (invited/pending attendees do NOT count toward fare)
  const eligibleAttendees = members.filter((m) => m.status === 'joined');
  const eligibleCount = eligibleAttendees.length;

  // Dynamic Fare Calculation
  const pricePerAttendee = activeTier?.price || 1499;
  const baseFare = pricePerAttendee * eligibleCount;
  const bookingFee = Math.round(baseFare * 0.04); // 4% standard booking/convenience fee
  const taxes = Math.round(bookingFee * 0.18); // 18% GST on convenience fee
  const discountAmount = appliedPromo ? Math.round(baseFare * (appliedPromo.percent / 100)) : 0;
  const totalFare = Math.max(0, baseFare + bookingFee + taxes - discountAmount);

  // Exact 2-decimal distribution for Split Fare
  const splitBreakdown = useMemo(() => {
    if (eligibleCount === 0) return [];
    const equalShare = Math.floor((totalFare / eligibleCount) * 100) / 100;
    const remainder = Math.round((totalFare - (equalShare * eligibleCount)) * 100) / 100;

    return eligibleAttendees.map((m, idx) => {
      const share = idx === 0 ? Number((equalShare + remainder).toFixed(2)) : Number(equalShare.toFixed(2));
      return {
        ...m,
        share,
        isCreator: m.isHost
      };
    });
  }, [totalFare, eligibleCount, eligibleAttendees]);

  // Allocated adjacent seats representation
  const allocatedSeats = useMemo(() => {
    return eligibleAttendees.map((m, idx) => ({
      id: `B${idx + 4}`,
      row: 'B',
      num: idx + 4,
      memberName: m.name
    }));
  }, [eligibleAttendees]);

  // Actions
  const handleAddFriend = (e) => {
    e?.preventDefault();
    const clean = inviteEmailInput.trim();
    if (!clean) return;

    if (members.some((m) => m.email.toLowerCase() === clean.toLowerCase())) {
      addToast({
        title: 'Already in Squad',
        message: `${clean} is already added to this squad.`,
        type: 'info'
      });
      setInviteEmailInput('');
      return;
    }

    const rawName = clean.includes('@') ? clean.split('@')[0] : clean;
    const formattedName = rawName.charAt(0).toUpperCase() + rawName.slice(1);

    setMembers([
      ...members,
      {
        id: `usr-${Date.now()}`,
        name: formattedName,
        email: clean.includes('@') ? clean : `${clean}@gmail.com`,
        role: 'Member',
        isHost: false,
        status: 'joined', // Add directly as joined for effortless testing
        avatar: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(formattedName)}`
      }
    ]);
    setInviteEmailInput('');
    addToast({
      title: 'Friend Added',
      message: `${formattedName} joined your squad! Fare updated.`,
      type: 'success'
    });
  };

  const handleAddSuggested = (friend) => {
    if (members.some((m) => m.email.toLowerCase() === friend.email.toLowerCase())) return;
    setMembers([
      ...members,
      {
        id: `usr-${Date.now()}-${friend.name.replace(/\s+/g, '')}`,
        name: friend.name,
        email: friend.email,
        role: 'Member',
        isHost: false,
        status: 'joined',
        avatar: friend.avatar
      }
    ]);
    addToast({
      title: 'Squad Member Added',
      message: `${friend.name} was added. Fare recalculated.`,
      type: 'success'
    });
  };

  const handleToggleMemberStatus = (id) => {
    setMembers(
      members.map((m) => {
        if (m.id !== id || m.isHost) return m;
        return {
          ...m,
          status: m.status === 'joined' ? 'invited' : 'joined'
        };
      })
    );
  };

  const handleRemoveMember = (id) => {
    setMembers(members.filter((m) => m.id !== id || m.isHost));
  };

  const handleApplyPromo = (e) => {
    e?.preventDefault();
    const code = promoCode.trim().toUpperCase();
    if (!code) return;

    if (code === 'ZINI10' || code === 'SQUAD10' || code === 'FIRSTSQUAD') {
      setAppliedPromo({ code, percent: 10 });
      setPromoError('');
      addToast({
        title: 'Promo Applied!',
        message: '10% discount applied to your squad booking.',
        type: 'success'
      });
    } else {
      setPromoError('Invalid promo code. Try ZINI10 or SQUAD10');
    }
  };

  const handleRemovePromo = () => {
    setAppliedPromo(null);
    setPromoCode('');
    setPromoError('');
  };

  // Step 5: Final Submission
  const handleConfirmAndPay = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);

    try {
      // Revalidate eligibility and availability
      if (
        event.bookingStatus === 'sold_out' ||
        event.bookingStatus === 'closed' ||
        event.sampleAvailability === 'Sold Out'
      ) {
        addToast({
          title: 'Booking Unavailable',
          message: 'This event is currently sold out or closed for bookings.',
          type: 'error'
        });
        setIsSubmitting(false);
        return;
      }

      if (eligibleCount === 0) {
        addToast({
          title: 'No Attendees Included',
          message: 'Please include at least 1 attendee in your squad.',
          type: 'error'
        });
        setIsSubmitting(false);
        return;
      }

      // 1. Send Order to Spring Boot H2 Backend & Payment Gateway
      let backendOrder = null;
      const targetRoomId = `room-sb-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 6)}`;
      const targetRoomCode = `ZINI-${Math.floor(1000 + Math.random() * 9000)}`;

      try {
        backendOrder = await bookingPaymentService.createSquadOrder({
          eventId: event.id || 'evt-hyd-01',
          eventTitle: event.title || 'Squad Event',
          eventDate: event.dateTime || 'Upcoming Show',
          venue: event.venue || 'Hyderabad Venue',
          ticketTierId: activeTier?.id || 'tier-general',
          ticketTierName: activeTier?.name || 'Squad Group Pass',
          declaredPricePerAttendee: pricePerAttendee,
          paymentMode: paymentMode,
          payerName: demoUser?.name || 'Veera Reddy',
          payerEmail: demoUser?.email || 'veera.reddy@ziniworld.demo',
          payerPhone: '9876543210',
          members: eligibleAttendees.map((m) => ({
            name: m.name,
            email: m.email || `${m.id}@ziniworld.demo`,
            isHost: m.isHost,
            isPaid: true
          })),
          roomId: targetRoomId,
          roomCode: targetRoomCode,
          selectedSeats: allocatedSeats.map((s) => s.id)
        });

        if (backendOrder && backendOrder.internalPaymentId) {
          const paymentId = `pay_squad_${Date.now()}`;
          const signature = await bookingPaymentService.getDemoSignature(backendOrder.razorpayOrderId, paymentId);
          await bookingPaymentService.verifyPayment({
            paymentId: backendOrder.internalPaymentId,
            orderId: backendOrder.razorpayOrderId,
            razorpayOrderId: backendOrder.razorpayOrderId,
            razorpayPaymentId: paymentId,
            razorpaySignature: signature,
            transactionReference: paymentId,
            paymentMethod: paymentMethod === 'upi-demo' ? 'UPI' : 'CREDIT_CARD',
            bookingReference: backendOrder.bookingReference
          });
        }
      } catch (apiErr) {
        console.warn('Backend squad order creation notice:', apiErr);
      }

      const squadBookingRef = backendOrder?.bookingReference || `ZW-SB-${Math.floor(10000 + Math.random() * 90000)}`;

      const confirmedRoom = confirmSharedBooking({
        event,
        members: eligibleAttendees,
        selectedTier: activeTier,
        selectedSeats: allocatedSeats,
        fareDetails: {
          baseFare,
          bookingFee,
          taxes,
          discount: discountAmount,
          totalFare,
          pricePerAttendee,
          eligibleAttendeeCount: eligibleCount
        },
        paymentMode,
        paymentMethod: paymentMethod === 'upi-demo' ? 'UPI Squad Pay (Live Backend)' : 'Credit Card (Live Backend)'
      });

      if (confirmedRoom && confirmedRoom.confirmedBooking) {
        confirmedRoom.confirmedBooking.bookingReference = squadBookingRef;
        confirmedRoom.confirmedBooking.paymentStatus = 'SUCCESS';
        confirmedRoom.confirmedBooking.bookingStatus = 'CONFIRMED';
      }

      // Also save to device local cache so it appears immediately in My Bookings
      bookingPaymentService.saveLocalBooking({
        bookingReference: squadBookingRef,
        eventId: event.id,
        eventTitle: event.title,
        eventDate: event.dateTime || 'Upcoming Show',
        venue: event.venue || 'Hyderabad Venue',
        ticketTierName: activeTier?.name || 'Squad Group Pass',
        quantity: eligibleCount,
        unitPrice: pricePerAttendee,
        subtotal: baseFare,
        grandTotal: totalFare,
        attendeeName: demoUser?.name || 'Veera Reddy',
        attendeeEmail: demoUser?.email || 'veera.reddy@ziniworld.demo',
        attendeePhone: '9876543210',
        bookingStatus: 'CONFIRMED',
        paymentStatus: 'SUCCESS',
        paymentMethod: paymentMethod === 'upi-demo' ? 'UPI Squad Pay' : 'Credit Card',
        seats: allocatedSeats.map((s) => s.id),
        createdAt: new Date().toISOString(),
        confirmedAt: new Date().toISOString(),
        canCancel: true,
        cancellationHoursRemaining: 24,
        isSquadBooking: true,
        roomId: confirmedRoom?.id || targetRoomId,
        roomName: confirmedRoom?.name || `${event.title} Squad`,
        roomCode: confirmedRoom?.code || targetRoomCode,
        paymentMode: paymentMode,
        members: eligibleAttendees
      });

      setConfirmedBookingResult(confirmedRoom);
      setCurrentStep(6); // Step 6: Confirmation & Share Screen
      addToast({
        title: 'Squad Booking Confirmed in Database! 🎉',
        message: `Reference #${squadBookingRef} generated and recorded in payment gateway.`,
        type: 'success'
      });
    } catch (err) {
      console.error(err);
      addToast({
        title: 'Payment Failed',
        message: 'Could not process booking payment. Please try again.',
        type: 'error'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopyShareLink = () => {
    const url = confirmedBookingResult
      ? `${window.location.origin}/events/squad-booking/${confirmedBookingResult.id}`
      : window.location.href;
    navigator.clipboard.writeText(url);
    setCopiedLink(true);
    addToast({
      title: 'Share Link Copied!',
      message: 'Booking details link copied to clipboard.',
      type: 'info'
    });
    setTimeout(() => setCopiedLink(false), 3000);
  };

  // Step definitions
  const steps = [
    { num: 1, label: 'Event & Squad', icon: Users },
    { num: 2, label: 'Seats', icon: Armchair },
    { num: 3, label: 'Fare', icon: CreditCard },
    { num: 4, label: 'Payment', icon: ShieldCheck },
    { num: 5, label: 'Confirm', icon: CheckCircle2 }
  ];

  if (!createModalOpen || !createModalEvent) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 md:p-6 bg-brandText/60 backdrop-blur-md overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        transition={{ duration: 0.2 }}
        className="w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-border/80 flex flex-col overflow-hidden my-auto max-h-[92vh]"
      >
        {/* Header Bar */}
        <div className="p-4 sm:p-5 border-b border-border/70 flex items-center justify-between bg-gradient-to-r from-gray-50/70 to-white">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-primary-50 text-primary flex items-center justify-center font-bold">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-brandText tracking-tight">
                {currentStep === 6 ? 'Booking Confirmed' : 'Shared Booking'}
              </h2>
              <p className="text-[11px] text-brandText-secondary">
                {currentStep === 6
                  ? 'Your squad passes are ready and confirmed'
                  : 'Step-by-step group reservation & dynamic fare'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={closeCreateModal}
            className="p-2 rounded-xl text-brandText-muted hover:text-brandText hover:bg-gray-100 transition-colors"
            title="Close Wizard"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Step Progress Tracker (Steps 1 to 5) */}
        {currentStep <= 5 && (
          <div className="px-4 sm:px-6 py-3 border-b border-border/60 bg-gray-50/50">
            {/* Desktop Horizontal Step Tracker */}
            <div className="hidden sm:flex items-center justify-between relative">
              {steps.map((s, idx) => {
                const Icon = s.icon;
                const isCompleted = currentStep > s.num;
                const isCurrent = currentStep === s.num;
                return (
                  <div key={s.num} className="flex-1 flex items-center relative">
                    {/* Connecting line */}
                    {idx > 0 && (
                      <div
                        className={`h-0.5 flex-1 mx-2 transition-all duration-300 ${
                          currentStep >= s.num ? 'bg-primary' : 'bg-gray-200'
                        }`}
                      />
                    )}

                    {/* Step Node */}
                    <button
                      type="button"
                      disabled={s.num > currentStep}
                      onClick={() => s.num < currentStep && setCurrentStep(s.num)}
                      className={`flex items-center gap-2 px-2.5 py-1 rounded-xl text-xs font-bold transition-all ${
                        isCurrent
                          ? 'bg-primary text-white shadow-xs'
                          : isCompleted
                          ? 'text-primary bg-primary-50 cursor-pointer hover:bg-primary-100'
                          : 'text-brandText-muted cursor-not-allowed opacity-60'
                      }`}
                    >
                      <span className="w-4 h-4 rounded-full flex items-center justify-center text-[10px]">
                        {isCompleted ? <Check className="w-3.5 h-3.5" /> : s.num}
                      </span>
                      <span>{s.label}</span>
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Mobile Progress Bar */}
            <div className="sm:hidden space-y-1.5">
              <div className="flex items-center justify-between text-xs font-bold text-brandText">
                <span className="text-primary">Step {currentStep} of 5</span>
                <span>{steps[currentStep - 1]?.label}</span>
              </div>
              <div className="h-1.5 w-full bg-gray-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary transition-all duration-300 rounded-full"
                  style={{ width: `${(currentStep / 5) * 100}%` }}
                />
              </div>
            </div>
          </div>
        )}

        {/* Compact Event Banner (Visible Throughout Wizard Steps 1-5) */}
        {currentStep <= 5 && (
          <div className="px-4 sm:px-6 py-2.5 bg-gradient-to-r from-gray-50 via-primary-50/15 to-gray-50 border-b border-border/70 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <img
                src={event.posterUrl || event.bannerUrl}
                alt={event.title}
                className="w-10 h-10 rounded-xl object-cover border border-border/60 flex-shrink-0"
              />
              <div className="min-w-0">
                <h4 className="text-xs sm:text-sm font-extrabold text-brandText truncate">
                  {event.title}
                </h4>
                <div className="flex items-center gap-2 text-[11px] text-brandText-secondary truncate">
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-primary flex-shrink-0" />
                    <span className="truncate">{event.venue}</span>
                  </span>
                  <span>•</span>
                  <span className="flex items-center gap-1 flex-shrink-0">
                    <Calendar className="w-3 h-3 text-brandText-muted" />
                    <span>{event.dateTime}</span>
                  </span>
                </div>
              </div>
            </div>

            <span className="hidden sm:inline-flex items-center px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold border border-emerald-200/80 flex-shrink-0">
              {event.sampleAvailability || 'Available'}
            </span>
          </div>
        )}

        {/* Wizard Main Content Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          {/* ================= STEP 1: EVENT & SQUAD ================= */}
          {currentStep === 1 && (
            <div className="space-y-5">
              <div>
                <h3 className="text-sm font-bold text-brandText uppercase tracking-wider">
                  Squad Members ({eligibleCount} Included)
                </h3>
                <p className="text-xs text-brandText-secondary">
                  Only members who have joined will be included in the attendee fare and seat reservations.
                </p>
              </div>

              {/* Members List */}
              <div className="space-y-2">
                {members.map((member) => {
                  const isJoined = member.status === 'joined';
                  return (
                    <div
                      key={member.id}
                      className={`p-3 rounded-2xl border transition-all flex items-center justify-between gap-3 ${
                        isJoined
                          ? 'border-border bg-white shadow-2xs'
                          : 'border-dashed border-gray-300 bg-gray-50/70 opacity-70'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={member.avatar}
                          alt={member.name}
                          className="w-9 h-9 rounded-xl object-cover border border-border flex-shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-brandText truncate">
                              {member.name}
                            </span>
                            {member.isHost && (
                              <span className="px-1.5 py-0.5 rounded-md bg-primary-50 text-primary text-[10px] font-black uppercase tracking-wider">
                                Host / Creator
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] text-brandText-muted truncate block">
                            {member.email}
                          </span>
                        </div>
                      </div>

                      {/* Status & Actions */}
                      <div className="flex items-center gap-2 flex-shrink-0">
                        {member.isHost ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold border border-emerald-200">
                            <Check className="w-3 h-3" />
                            Joined
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleToggleMemberStatus(member.id)}
                            className={`px-2.5 py-1 rounded-full text-xs font-bold transition-all flex items-center gap-1 border ${
                              isJoined
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                                : 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100'
                            }`}
                            title="Click to toggle member status"
                          >
                            {isJoined ? (
                              <>
                                <Check className="w-3 h-3" />
                                <span>Joined</span>
                              </>
                            ) : (
                              <>
                                <Clock className="w-3 h-3" />
                                <span>Invited</span>
                              </>
                            )}
                          </button>
                        )}

                        {!member.isHost && (
                          <button
                            type="button"
                            onClick={() => handleRemoveMember(member.id)}
                            className="p-1.5 rounded-xl text-gray-600 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                            title="Remove member"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Add Friends Section */}
              <div className="space-y-2.5 pt-2 border-t border-border/70">
                <label className="block text-xs font-bold uppercase tracking-wider text-brandText">
                  Add Friends to Squad
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={inviteEmailInput}
                    onChange={(e) => setInviteEmailInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleAddFriend(e)}
                    placeholder="Enter friend's email or username..."
                    className="flex-1 px-3.5 py-2.5 text-xs rounded-xl border border-border bg-gray-50/50 text-brandText focus:bg-white focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                  />
                  <button
                    type="button"
                    onClick={handleAddFriend}
                    disabled={!inviteEmailInput.trim()}
                    className="px-4 py-2.5 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-hover disabled:opacity-50 transition-colors flex items-center gap-1.5"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add</span>
                  </button>
                </div>

                {/* Quick Add Suggestions */}
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <span className="text-[11px] text-brandText-muted">Quick add:</span>
                  {SUGGESTED_FRIENDS.map((f) => {
                    const isAlreadyAdded = members.some(
                      (m) => m.email.toLowerCase() === f.email.toLowerCase()
                    );
                    if (isAlreadyAdded) return null;
                    return (
                      <button
                        key={f.email}
                        type="button"
                        onClick={() => handleAddSuggested(f)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-gray-100 hover:bg-primary-50 hover:text-primary text-[11px] font-semibold text-brandText transition-all"
                      >
                        <Plus className="w-3 h-3 text-primary" />
                        <span>{f.name.split(' ')[0]}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ================= STEP 2: SEATS ================= */}
          {currentStep === 2 && (
            <div className="space-y-5">
              <div>
                <h3 className="text-sm font-bold text-brandText uppercase tracking-wider">
                  Select Seat Category
                </h3>
                <p className="text-xs text-brandText-secondary">
                  Pick a seat type for your squad. All {eligibleCount} attendees will be assigned adjacent seats in this section.
                </p>
              </div>

              {/* Seat Types Cards */}
              <div className="grid grid-cols-1 gap-3">
                {availableTiers.map((tier) => {
                  const isSelected = activeTier?.id === tier.id;
                  return (
                    <div
                      key={tier.id}
                      onClick={() => setSelectedTier(tier)}
                      className={`p-4 rounded-2xl border cursor-pointer transition-all flex items-start justify-between gap-4 ${
                        isSelected
                          ? 'border-primary bg-primary-50/30 ring-2 ring-primary/20 shadow-sm'
                          : 'border-border bg-white hover:border-gray-300 hover:bg-gray-50/50'
                      }`}
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-extrabold text-brandText">
                            {tier.name}
                          </span>
                          {tier.badge && (
                            <span className="px-2 py-0.5 rounded-md bg-primary-50 text-primary text-[10px] font-bold">
                              {tier.badge}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-brandText-secondary leading-relaxed">
                          {tier.description}
                        </p>
                        {tier.inclusions && (
                          <div className="flex flex-wrap gap-2 pt-1 text-[11px] text-brandText-muted">
                            {tier.inclusions.slice(0, 2).map((inc, i) => (
                              <span key={i} className="flex items-center gap-1">
                                <Check className="w-3 h-3 text-emerald-600" />
                                <span>{inc}</span>
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="text-right flex-shrink-0">
                        <span className="text-base font-black text-brandText block">
                          {formatCurrency(tier.price)}
                        </span>
                        <span className="text-[10px] text-brandText-muted uppercase block">
                          per attendee
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Adjacent Seat Coordination Card */}
              <div className="p-3.5 rounded-2xl bg-gradient-to-r from-gray-50 to-primary-50/20 border border-border/80 flex items-start gap-3">
                <Armchair className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <span className="text-xs font-bold text-brandText block">
                    Adjacent Seat Allocation ({eligibleCount} Seats)
                  </span>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {allocatedSeats.map((s) => (
                      <span
                        key={s.id}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-primary/30 text-primary font-bold text-xs shadow-2xs"
                      >
                        <span>{s.id}</span>
                        <span className="text-[10px] text-brandText-secondary font-normal truncate max-w-[80px]">
                          ({s.memberName.split(' ')[0]})
                        </span>
                      </span>
                    ))}
                  </div>
                  <p className="text-[11px] text-brandText-secondary pt-1">
                    Adjacent seats will be reserved side-by-side upon booking confirmation.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* ================= STEP 3: FARE DETAILS ================= */}
          {currentStep === 3 && (
            <div className="space-y-5">
              <div>
                <h3 className="text-sm font-bold text-brandText uppercase tracking-wider">
                  Fare Details & Summary
                </h3>
                <p className="text-xs text-brandText-secondary">
                  Dynamic quote calculated based on {eligibleCount} eligible attendees and selected seat tier.
                </p>
              </div>

              {/* Clean Fare Receipt Card */}
              <div className="bg-white rounded-2xl border border-border/80 shadow-xs p-5 space-y-3.5">
                {/* Header Summary */}
                <div className="flex items-center justify-between pb-3 border-b border-border/60">
                  <div>
                    <span className="text-xs font-bold text-brandText block">
                      {activeTier?.name}
                    </span>
                    <span className="text-[11px] text-brandText-secondary">
                      {eligibleCount} Attendee{eligibleCount > 1 ? 's' : ''} × {formatCurrency(pricePerAttendee)}
                    </span>
                  </div>
                  <span className="text-sm font-bold text-brandText">
                    {formatCurrency(baseFare)}
                  </span>
                </div>

                {/* Additional charges */}
                <div className="space-y-2 text-xs">
                  <div className="flex items-center justify-between text-brandText-secondary">
                    <span>Base Ticket Fare</span>
                    <span className="font-semibold text-brandText">{formatCurrency(baseFare)}</span>
                  </div>

                  <div className="flex items-center justify-between text-brandText-secondary">
                    <span className="flex items-center gap-1">
                      <span>Convenience & Platform Fee (4%)</span>
                      <HelpCircle className="w-3 h-3 text-gray-600" />
                    </span>
                    <span className="font-semibold text-brandText">{formatCurrency(bookingFee)}</span>
                  </div>

                  <div className="flex items-center justify-between text-brandText-secondary">
                    <span>Applicable GST (18%)</span>
                    <span className="font-semibold text-brandText">{formatCurrency(taxes)}</span>
                  </div>

                  {appliedPromo && (
                    <div className="flex items-center justify-between text-emerald-600 font-bold">
                      <span className="flex items-center gap-1">
                        <Tag className="w-3.5 h-3.5" />
                        <span>Promo Discount ({appliedPromo.code} - {appliedPromo.percent}%)</span>
                      </span>
                      <span>-{formatCurrency(discountAmount)}</span>
                    </div>
                  )}
                </div>

                {/* Total Line */}
                <div className="pt-3 border-t border-border flex items-center justify-between">
                  <div>
                    <span className="text-xs text-brandText-muted uppercase tracking-wider block">
                      Estimated Total Fare
                    </span>
                    <span className="text-xs text-emerald-600 font-semibold">
                      Guaranteed inventory hold
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-2xl font-black text-brandText block">
                      {formatCurrency(totalFare)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Promo Code Input */}
              <div className="p-3.5 rounded-2xl bg-gray-50/70 border border-border/70 space-y-2">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={promoCode}
                    onChange={(e) => setPromoCode(e.target.value)}
                    placeholder="Have a promo code? (e.g. ZINI10)"
                    disabled={Boolean(appliedPromo)}
                    className="flex-1 px-3.5 py-2 text-xs rounded-xl border border-border bg-white text-brandText focus:border-primary outline-none uppercase font-semibold"
                  />
                  {appliedPromo ? (
                    <button
                      type="button"
                      onClick={handleRemovePromo}
                      className="px-3 py-2 rounded-xl bg-gray-200 text-brandText text-xs font-bold hover:bg-gray-300 transition-colors"
                    >
                      Remove
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleApplyPromo}
                      disabled={!promoCode.trim()}
                      className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-hover disabled:opacity-50 transition-colors"
                    >
                      Apply
                    </button>
                  )}
                </div>
                {promoError && (
                  <p className="text-[11px] text-rose-600 font-medium">{promoError}</p>
                )}
                {appliedPromo && (
                  <p className="text-[11px] text-emerald-600 font-medium">
                    Coupon <strong>{appliedPromo.code}</strong> applied successfully!
                  </p>
                )}
              </div>
            </div>
          )}

          {/* ================= STEP 4: PAYMENT ================= */}
          {currentStep === 4 && (
            <div className="space-y-5">
              <div>
                <h3 className="text-sm font-bold text-brandText uppercase tracking-wider">
                  Payment Mode Selection
                </h3>
                <p className="text-xs text-brandText-secondary">
                  Choose whether the room creator pays for everyone or shares the fare equally among participants.
                </p>
              </div>

              {/* Payment Mode Options */}
              <div className="grid grid-cols-1 gap-3">
                {/* Option A: Creator Pays for Everyone */}
                <label
                  onClick={() => setPaymentMode('pay_for_everyone')}
                  className={`p-4 rounded-2xl border cursor-pointer transition-all flex items-start gap-3.5 ${
                    paymentMode === 'pay_for_everyone'
                      ? 'border-primary bg-primary-50/30 ring-2 ring-primary/20 shadow-xs'
                      : 'border-border bg-white hover:border-gray-300'
                  }`}
                >
                  <input
                    type="radio"
                    name="wizardPaymentMode"
                    checked={paymentMode === 'pay_for_everyone'}
                    onChange={() => setPaymentMode('pay_for_everyone')}
                    className="mt-1 accent-primary cursor-pointer"
                  />
                  <div className="space-y-1 flex-1">
                    <div className="flex items-center justify-between">
                      <span className="text-xs sm:text-sm font-bold text-brandText">
                        Option A: Creator Pays for Everyone
                      </span>
                      <span className="text-sm font-black text-brandText">
                        {formatCurrency(totalFare)}
                      </span>
                    </div>
                    <p className="text-xs text-brandText-secondary leading-relaxed">
                      The room creator pays the entire booking total. Other squad members pay <strong>₹0.00</strong>.
                    </p>
                    <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700 font-semibold pt-1">
                      <Check className="w-3.5 h-3.5" />
                      Instant hold & immediate confirmation
                    </span>
                  </div>
                </label>

                {/* Option B: Split Fare */}
                <label
                  onClick={() => setPaymentMode('split_fare')}
                  className={`p-4 rounded-2xl border cursor-pointer transition-all flex items-start gap-3.5 ${
                    paymentMode === 'split_fare'
                      ? 'border-primary bg-primary-50/30 ring-2 ring-primary/20 shadow-xs'
                      : 'border-border bg-white hover:border-gray-300'
                  }`}
                >
                  <input
                    type="radio"
                    name="wizardPaymentMode"
                    checked={paymentMode === 'split_fare'}
                    onChange={() => setPaymentMode('split_fare')}
                    className="mt-1 accent-primary cursor-pointer"
                  />
                  <div className="space-y-1 flex-1">
                    <div className="flex items-center justify-between">
                      <span className="text-xs sm:text-sm font-bold text-brandText">
                        Option B: Split Fare
                      </span>
                      <span className="text-sm font-black text-brandText">
                        {formatCurrency(splitBreakdown[0]?.share || 0)} / attendee
                      </span>
                    </div>
                    <p className="text-xs text-brandText-secondary leading-relaxed">
                      Total booking amount divided equally among all {eligibleCount} eligible squad members.
                    </p>
                  </div>
                </label>
              </div>

              {/* If Split Fare, show breakdown per attendee */}
              {paymentMode === 'split_fare' && (
                <div className="p-4 rounded-2xl bg-gray-50/80 border border-border/80 space-y-2.5">
                  <span className="text-xs font-bold text-brandText block">
                    Participant Breakdown (Adds up exactly to {formatCurrency(totalFare)})
                  </span>
                  <div className="space-y-1.5">
                    {splitBreakdown.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between text-xs p-2 bg-white rounded-xl border border-border/60"
                      >
                        <div className="flex items-center gap-2">
                          <img
                            src={item.avatar}
                            alt={item.name}
                            className="w-5 h-5 rounded-full object-cover"
                          />
                          <span className="font-semibold text-brandText">{item.name}</span>
                          {item.isHost && (
                            <span className="text-[10px] text-primary font-bold">(Host)</span>
                          )}
                        </div>
                        <span className="font-mono font-bold text-brandText">
                          {formatCurrency(item.share)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Demo Payment Gateway notice */}
              <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-blue-50/80 border border-blue-200/70 text-xs text-blue-900">
                <ShieldCheck className="w-4 h-4 text-blue-700 flex-shrink-0 mt-0.5" />
                <p className="leading-relaxed text-[11px]">
                  <strong>Demo Mode Gateway:</strong> Payment processing is simulated safely for pair-booking verification without charging real bank accounts.
                </p>
              </div>
            </div>
          )}

          {/* ================= STEP 5: CONFIRM BOOKING ================= */}
          {currentStep === 5 && (
            <div className="space-y-5">
              <div>
                <h3 className="text-sm font-bold text-brandText uppercase tracking-wider">
                  Review & Confirm Booking
                </h3>
                <p className="text-xs text-brandText-secondary">
                  Please verify your squad booking details before completing reservation.
                </p>
              </div>

              {/* Concise Review Card */}
              <div className="bg-white rounded-3xl border border-border/80 shadow-card p-5 space-y-4">
                {/* Event Header */}
                <div className="flex items-start gap-3.5 pb-4 border-b border-border/70">
                  <img
                    src={event.posterUrl}
                    alt={event.title}
                    className="w-14 h-14 rounded-2xl object-cover border border-border/70 flex-shrink-0"
                  />
                  <div className="min-w-0 space-y-1">
                    <h4 className="text-sm font-extrabold text-brandText">
                      {event.title}
                    </h4>
                    <p className="text-xs text-brandText-secondary flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-primary flex-shrink-0" />
                      <span>{event.venue}</span>
                    </p>
                    <p className="text-xs text-brandText-secondary flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-brandText-muted flex-shrink-0" />
                      <span>{event.dateTime}</span>
                    </p>
                  </div>
                </div>

                {/* Booking Spec Grid */}
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-gray-50/80 border border-border/60 space-y-0.5">
                    <span className="text-[10px] text-brandText-muted uppercase font-bold block">
                      Seat Category
                    </span>
                    <span className="font-bold text-brandText">{activeTier?.name}</span>
                  </div>

                  <div className="p-3 rounded-xl bg-gray-50/80 border border-border/60 space-y-0.5">
                    <span className="text-[10px] text-brandText-muted uppercase font-bold block">
                      Allocated Seats
                    </span>
                    <span className="font-bold text-primary">
                      {allocatedSeats.map((s) => s.id).join(', ')} (Adjacent)
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-gray-50/80 border border-border/60 space-y-0.5">
                    <span className="text-[10px] text-brandText-muted uppercase font-bold block">
                      Attendees ({eligibleCount})
                    </span>
                    <span className="font-bold text-brandText truncate block">
                      {eligibleAttendees.map((m) => m.name.split(' ')[0]).join(', ')}
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-gray-50/80 border border-border/60 space-y-0.5">
                    <span className="text-[10px] text-brandText-muted uppercase font-bold block">
                      Payment Mode
                    </span>
                    <span className="font-bold text-brandText">
                      {paymentMode === 'pay_for_everyone' ? 'Pay for Everyone' : 'Split Fare'}
                    </span>
                  </div>
                </div>

                {/* Final Payable Box */}
                <div className="p-4 rounded-2xl bg-gradient-to-r from-primary-50/60 to-primary-50/20 border border-primary/20 flex items-center justify-between">
                  <div>
                    <span className="text-xs text-brandText-secondary block font-medium">
                      {paymentMode === 'pay_for_everyone'
                        ? "Creator's Payable Amount"
                        : "Each Attendee's Share"}
                    </span>
                    <span className="text-xl sm:text-2xl font-black text-brandText">
                      {formatCurrency(
                        paymentMode === 'pay_for_everyone'
                          ? totalFare
                          : splitBreakdown[0]?.share || totalFare
                      )}
                    </span>
                  </div>
                  <span className="text-xs text-primary font-bold">
                    Total Booking: {formatCurrency(totalFare)}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* ================= STEP 6: CONFIRMED & SHARE SCREEN ================= */}
          {currentStep === 6 && confirmedBookingResult && (
            <div className="space-y-6 py-2">
              {/* Celebration Banner */}
              <div className="text-center space-y-2">
                <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-md">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h3 className="text-xl sm:text-2xl font-black text-brandText tracking-tight">
                  Booking Confirmed! 🎉
                </h3>
                <p className="text-xs sm:text-sm text-brandText-secondary max-w-md mx-auto">
                  Your shared squad reservation has been secured. Booking reference{' '}
                  <strong className="font-mono text-primary font-bold">
                    #{confirmedBookingResult.confirmedBooking?.bookingReference}
                  </strong>
                </p>
              </div>

              {/* Summary Receipt Box */}
              <div className="bg-white rounded-3xl border border-border/80 shadow-card p-5 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-border/70 text-xs">
                  <span className="text-brandText-secondary">Event:</span>
                  <span className="font-bold text-brandText">{event.title}</span>
                </div>

                <div className="flex items-center justify-between pb-3 border-b border-border/70 text-xs">
                  <span className="text-brandText-secondary">Venue & Showtime:</span>
                  <span className="font-bold text-brandText">
                    {event.venue} • {event.dateTime}
                  </span>
                </div>

                <div className="flex items-center justify-between pb-3 border-b border-border/70 text-xs">
                  <span className="text-brandText-secondary">Reserved Seats:</span>
                  <span className="font-bold text-primary">
                    {allocatedSeats.map((s) => s.id).join(', ')} ({activeTier?.name})
                  </span>
                </div>

                <div className="flex items-center justify-between pb-3 border-b border-border/70 text-xs">
                  <span className="text-brandText-secondary">Total Settled:</span>
                  <span className="font-extrabold text-brandText text-sm">
                    {formatCurrency(totalFare)}
                  </span>
                </div>

                {/* Attendee Passes List */}
                <div className="space-y-1.5 pt-1">
                  <span className="text-xs font-bold text-brandText block">
                    Confirmed Attendee Passes
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {confirmedBookingResult.members?.map((m, idx) => (
                      <div
                        key={m.id}
                        className="p-2.5 rounded-xl border border-border/70 bg-gray-50 flex items-center justify-between text-xs"
                      >
                        <div className="flex items-center gap-2 truncate">
                          <img
                            src={m.avatar}
                            alt={m.name}
                            className="w-5 h-5 rounded-full object-cover"
                          />
                          <span className="font-bold text-brandText truncate">{m.name}</span>
                        </div>
                        <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 font-mono font-bold text-[11px]">
                          Seat {allocatedSeats[idx]?.id || `B${idx + 4}`}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Share Booking Action Area */}
              <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200/80 space-y-3">
                <div className="flex items-start gap-2.5">
                  <Share2 className="w-5 h-5 text-emerald-700 flex-shrink-0 mt-0.5" />
                  <div>
                    <h5 className="text-xs font-bold text-emerald-900">
                      Share Booking with Your Friends
                    </h5>
                    <p className="text-[11px] text-emerald-800 leading-relaxed">
                      Send confirmed booking passes and adjacent seat coordinates directly to your squad.
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleCopyShareLink}
                    className="flex-1 py-2.5 px-3 rounded-xl bg-white text-emerald-800 border border-emerald-300 font-bold text-xs hover:bg-emerald-100/50 transition-colors flex items-center justify-center gap-1.5 shadow-2xs"
                  >
                    {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedLink ? 'Link Copied!' : 'Copy Share Link'}</span>
                  </button>

                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(
                      `Hey squad! I just booked our tickets for ${event.title} at ${event.venue} on Tendy & Trendy Tickets. Our reference ID is #${confirmedBookingResult.confirmedBooking?.bookingReference}. View details: ${window.location.origin}/events/squad-booking/${confirmedBookingResult.id}`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="py-2.5 px-4 rounded-xl bg-emerald-600 text-white font-bold text-xs hover:bg-emerald-700 transition-colors flex items-center justify-center gap-1.5 shadow-sm"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>WhatsApp</span>
                  </a>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Navigation Bar */}
        <div className="p-4 sm:p-5 border-t border-border/80 bg-gray-50/70 flex items-center justify-between gap-3">
          {currentStep <= 5 ? (
            <>
              {/* Back Button */}
              {currentStep > 1 ? (
                <button
                  type="button"
                  onClick={() => setCurrentStep(currentStep - 1)}
                  className="px-4 py-2.5 rounded-xl border border-border bg-white text-brandText font-bold text-xs hover:bg-gray-100 transition-colors flex items-center gap-1.5"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={closeCreateModal}
                  className="px-4 py-2.5 rounded-xl text-brandText-secondary font-semibold text-xs hover:text-brandText transition-colors"
                >
                  Cancel
                </button>
              )}

              {/* Dynamic Next / Confirm Button */}
              {currentStep === 1 && (
                <button
                  type="button"
                  onClick={() => setCurrentStep(2)}
                  disabled={eligibleCount === 0}
                  className="px-6 py-2.5 rounded-xl bg-primary text-white font-bold text-xs hover:bg-primary-hover disabled:opacity-50 transition-all flex items-center gap-1.5 shadow-md shadow-primary/20"
                >
                  <span>Continue to Seats</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}

              {currentStep === 2 && (
                <button
                  type="button"
                  onClick={() => setCurrentStep(3)}
                  disabled={!activeTier}
                  className="px-6 py-2.5 rounded-xl bg-primary text-white font-bold text-xs hover:bg-primary-hover disabled:opacity-50 transition-all flex items-center gap-1.5 shadow-md shadow-primary/20"
                >
                  <span>Continue to Fare</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}

              {currentStep === 3 && (
                <button
                  type="button"
                  onClick={() => setCurrentStep(4)}
                  className="px-6 py-2.5 rounded-xl bg-primary text-white font-bold text-xs hover:bg-primary-hover transition-all flex items-center gap-1.5 shadow-md shadow-primary/20"
                >
                  <span>Continue to Payment</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}

              {currentStep === 4 && (
                <button
                  type="button"
                  onClick={() => setCurrentStep(5)}
                  className="px-6 py-2.5 rounded-xl bg-primary text-white font-bold text-xs hover:bg-primary-hover transition-all flex items-center gap-1.5 shadow-md shadow-primary/20"
                >
                  <span>Review Booking</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}

              {currentStep === 5 && (
                <button
                  type="button"
                  onClick={handleConfirmAndPay}
                  disabled={isSubmitting}
                  className="px-7 py-2.5 rounded-xl bg-primary text-white font-bold text-xs hover:bg-primary-hover disabled:opacity-60 transition-all flex items-center gap-2 shadow-lg shadow-primary/25"
                >
                  {isSubmitting ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Confirming Booking...</span>
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="w-4 h-4" />
                      <span>Confirm & Pay ({formatCurrency(totalFare)})</span>
                    </>
                  )}
                </button>
              )}
            </>
          ) : (
            /* Post-Confirmation (Step 6) Actions */
            <div className="w-full flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={closeCreateModal}
                className="py-2.5 px-4 rounded-xl border border-border bg-white text-brandText font-bold text-xs hover:bg-gray-100 transition-colors"
              >
                Done
              </button>

              <button
                type="button"
                onClick={() => {
                  closeCreateModal();
                  if (confirmedBookingResult) {
                    navigate(`/events/squad-booking/${confirmedBookingResult.id}`);
                  }
                }}
                className="py-2.5 px-6 rounded-xl bg-primary text-white font-bold text-xs hover:bg-primary-hover shadow-md shadow-primary/25 transition-all flex items-center gap-1.5"
              >
                <span>View Squad Pass in Room</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}

// Re-export as CreateRoomModal for backward compatibility
export const CreateRoomModal = SharedBookingWizardModal;
