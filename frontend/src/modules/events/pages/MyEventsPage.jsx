import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Heart,
  Calendar,
  ArrowRight,
  Ticket,
  CheckCircle2,
  Clock,
  XCircle,
  QrCode,
  FileText,
  MapPin,
  RefreshCw,
  AlertCircle,
  X,
  TrendingUp,
  DollarSign,
  RotateCcw,
  ShieldCheck,
  Navigation,
  Compass,
  Sparkles,
  Layers,
  Info,
  Users,
  ExternalLink,
  ListOrdered,
  Share2,
  Armchair,
  Star,
  Download,
  PartyPopper
} from 'lucide-react';
import { useAppStore } from '../store/appStore';
import { useRoomsStore } from '../store/roomsStore';
import { MOCK_EVENTS } from '../data/events';
import { EventGrid } from '../components/events/EventGrid';
import { EmptyState } from '../components/common/EmptyState';
import { ViewToggle } from '../components/events/ViewToggle';
import { bookingPaymentService } from '../services/bookingPaymentService';
import { eventsService } from '../services/eventsService';
import { nightlifeService } from '../services/nightlifeService';
import { formatCurrency } from '../utils/currency';
import { downloadNightlifePassPdf, downloadIcsCalendarEvent } from '../utils/pdfTicketGenerator';
import NightlifeQrCode from '../components/nightlife/NightlifeQrCode';
import { MovieTicketCard } from '../components/booking/MovieTicketCard';
import { EventCompanionHub } from '../components/companion/EventCompanionHub';
import { CancellationRefundModal } from '../components/booking/CancellationRefundModal';
import { RefundPolicyModal } from '../components/booking/RefundPolicyModal';
import { SquadTrackingModal } from '../components/booking/SquadTrackingModal';
import { RateExperienceModal } from '../components/nightlife/RateExperienceModal';

export function MyEventsPage() {
  const { wishlist, viewMode, demoUser, addToast } = useAppStore();
  const { rooms } = useRoomsStore();

  const [activeTab, setActiveTab] = useState('bookings'); // 'bookings' | 'wishlist'
  const [bookingFilterType, setBookingFilterType] = useState('all'); // 'all' | 'individual' | 'squad' | 'nightlife'
  const [lifecycleFilter, setLifecycleFilter] = useState('all'); // 'all' | 'upcoming' | 'completed' | 'cancelled'
  const [nlCancelTarget, setNlCancelTarget] = useState(null);
  const [nlCancelling, setNlCancelling] = useState(false);
  const [bookings, setBookings] = useState([]);
  const [paymentSummary, setPaymentSummary] = useState(null);
  const [allEvents, setAllEvents] = useState(MOCK_EVENTS);
  const [loadingBookings, setLoadingBookings] = useState(true);
  const [selectedReceipt, setSelectedReceipt] = useState(null);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [activeSquadMemberId, setActiveSquadMemberId] = useState(null);
  const [ticketModalTab, setTicketModalTab] = useState('both'); // 'ticket' | 'travel' | 'both'
  const [cancellationBooking, setCancellationBooking] = useState(null);
  const [trackingSquadBooking, setTrackingSquadBooking] = useState(null);
  const [policyModalOpen, setPolicyModalOpen] = useState(false);
  const [ratingBooking, setRatingBooking] = useState(null);

  const savedEvents = allEvents.filter((e) => wishlist.includes(e.id));

  const formatBookingTimestamp = (timestamp) => {
    if (!timestamp) return '';
    try {
      const d = new Date(timestamp);
      if (isNaN(d.getTime())) return timestamp;
      return d.toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      });
    } catch (e) {
      return timestamp;
    }
  };

  const isRecentlyBooked = (timestamp) => {
    if (!timestamp) return false;
    try {
      const d = new Date(timestamp);
      if (isNaN(d.getTime())) return false;
      const diffHours = (Date.now() - d.getTime()) / (1000 * 60 * 60);
      return diffHours >= 0 && diffHours < 4; // Booked within last 4 hours
    } catch (e) {
      return false;
    }
  };

  const loadBookings = async () => {
    setLoadingBookings(true);
    try {
      // 1. Fetch all bookings from backend database & live events & payment summary
      const [serverBookings, liveEvents, summary] = await Promise.all([
        bookingPaymentService.getMyBookings(),
        eventsService.getAllEvents().catch(() => MOCK_EVENTS),
        bookingPaymentService.getPaymentDashboardSummary()
      ]);

      const localBookings = bookingPaymentService.getLocalBookings();
      const currentRooms = useRoomsStore.getState().rooms || [];

      // Merge and deduplicate by bookingReference
      const bookingMap = new Map();

      // A. Add local bookings (instant device cache)
      (localBookings || []).forEach((b) => {
        if (b && b.bookingReference) {
          bookingMap.set(b.bookingReference, b);
        }
      });

      // B. Overlay server bookings (Spring Boot database)
      (serverBookings || []).forEach((b) => {
        if (b && b.bookingReference) {
          bookingMap.set(b.bookingReference, b);
        }
      });

      // C. Ingest Confirmed & Cancelled Squad Rooms from roomsStore
      currentRooms.forEach((room) => {
        if (room.status === 'confirmed' || room.status === 'cancelled' || room.confirmedBooking) {
          const bookingRef = room.confirmedBooking?.bookingReference || `ZW-SB-${room.code}`;
          const roomEvt = (liveEvents || []).find((e) => e.id === room.selectedEventId) || MOCK_EVENTS.find((e) => e.id === room.selectedEventId);
          const hostMember = room.members?.find((m) => m.isHost) || room.members?.[0];
          const isCancelled = room.status === 'cancelled' || room.confirmedBooking?.bookingStatus === 'CANCELLED';

          if (bookingMap.has(bookingRef)) {
            const existing = bookingMap.get(bookingRef);
            bookingMap.set(bookingRef, {
              ...existing,
              isSquadBooking: true,
              roomId: room.id,
              roomName: room.name,
              roomCode: room.code,
              members: room.members,
              seats: room.seats && room.seats.length > 0 ? room.seats.map((s) => `Seat ${s.id}`) : existing.seats,
              paymentMode: room.paymentMode || existing.paymentMode
            });
          } else {
            bookingMap.set(bookingRef, {
              id: `squad-${room.id}`,
              bookingReference: bookingRef,
              eventId: room.selectedEventId,
              eventTitle: roomEvt?.title || room.name,
              eventDate: roomEvt?.dateTime || room.showtime || 'Upcoming Show',
              venue: roomEvt?.venue || room.venue || 'Hyderabad Venue',
              ticketTierName: 'Squad Group Pass',
              unitPrice: Math.round((room.confirmedBooking?.totalPaid || room.totalAmount || 2307) / (room.members?.length || 1)),
              quantity: room.members?.length || 1,
              subtotal: room.confirmedBooking?.totalPaid || room.totalAmount || 2307,
              grandTotal: room.confirmedBooking?.totalPaid || room.totalAmount || 2307,
              attendeeName: hostMember?.name || 'Squad Host',
              attendeeEmail: hostMember?.email || 'host@ziniworld.demo',
              attendeePhone: '9876543210',
              attendeeCity: 'Hyderabad',
              bookingStatus: isCancelled ? 'CANCELLED' : 'CONFIRMED',
              paymentStatus: isCancelled ? 'REFUNDED' : 'SUCCESS',
              paymentMode: room.paymentMode || 'split_payment',
              isSquadBooking: true,
              roomId: room.id,
              roomName: room.name,
              roomCode: room.code,
              members: room.members,
              seats: room.seats ? room.seats.map((s) => `Seat ${s.id}`) : [],
              createdAt: new Date(room.createdAt || Date.now()).toISOString(),
              confirmedAt: room.confirmedBooking?.confirmedAt || new Date(room.createdAt || Date.now()).toISOString(),
              canCancel: !isCancelled,
              cancellationHoursRemaining: 24,
              refundReference: room.confirmedBooking?.refundReference,
              refundAmount: room.confirmedBooking?.refundAmount || (room.confirmedBooking?.totalPaid || 2307)
            });
          }
        }
      });

      // Sort strictly by timestamp descending (newest first)
      const sorted = Array.from(bookingMap.values()).sort((a, b) => {
        const timeA = new Date(a.confirmedAt || a.createdAt || a.savedAt || 0).getTime();
        const timeB = new Date(b.confirmedAt || b.createdAt || b.savedAt || 0).getTime();
        return timeB - timeA;
      });

      setBookings(sorted);
      setPaymentSummary(summary);
      if (liveEvents && liveEvents.length > 0) {
        setAllEvents(liveEvents);
      }
    } catch (err) {
      console.warn('Could not fetch bookings from database:', err);
    } finally {
      setLoadingBookings(false);
    }
  };

  useEffect(() => {
    loadBookings();
  }, [demoUser?.email, rooms]);

  const handleCancelBooking = (bookingToCancel) => {
    if (bookingToCancel.bookingDomain === 'NIGHTLIFE') {
      setNlCancelTarget(bookingToCancel);
      return;
    }
    setCancellationBooking(bookingToCancel);
  };

  const confirmNightlifeCancellation = async () => {
    if (!nlCancelTarget) return;
    setNlCancelling(true);
    try {
      const res = await nightlifeService.cancelBooking(nlCancelTarget.bookingReference, 'Customer requested cancellation');
      addToast({
        title: 'Nightlife Booking Cancelled',
        message: `Refund ${res.refundStatus}: ₹${res.refundAmount}`,
        type: 'success'
      });
      setNlCancelTarget(null);
      loadBookings();
    } catch (err) {
      addToast({ title: 'Cancellation Blocked', message: err.message, type: 'error' });
    } finally {
      setNlCancelling(false);
    }
  };

  // Categorize bookings for filters
  const squadBookings = bookings.filter(
    (b) => b.isSquadBooking || b.roomId || (b.bookingReference && (b.bookingReference.startsWith('ZW-SB-') || b.bookingReference.startsWith('ZW-ROOM-') || b.bookingReference.startsWith('CP-ROOM-')))
  );
  const nightlifeBookings = bookings.filter((b) => b.bookingDomain === 'NIGHTLIFE');
  const individualBookings = bookings.filter((b) => !squadBookings.includes(b) && b.bookingDomain !== 'NIGHTLIFE');

  const domainFiltered =
    bookingFilterType === 'squad'
      ? squadBookings
      : bookingFilterType === 'nightlife'
      ? nightlifeBookings
      : bookingFilterType === 'individual'
      ? individualBookings
      : bookings;

  const todayIso = new Date().toISOString().slice(0, 10);
  const displayedBookings = domainFiltered.filter((b) => {
    if (lifecycleFilter === 'all') return true;
    const isCancelled = b.bookingStatus === 'CANCELLED';
    if (lifecycleFilter === 'cancelled') return isCancelled;
    if (isCancelled) return false;
    const isPastDate = b.eventDate && /^\d{4}-\d{2}-\d{2}$/.test(b.eventDate) && b.eventDate < todayIso;
    if (lifecycleFilter === 'completed') return b.bookingStatus === 'COMPLETED' || isPastDate;
    return !isPastDate && b.bookingStatus !== 'COMPLETED';
  });

  return (
    <div className="space-y-6 pb-16 max-w-6xl mx-auto">
      {/* Header Banner */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-border/80 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Ticket className="w-5 h-5 text-primary" />
            <span className="text-xs font-bold uppercase tracking-wider text-primary">
              Personalized Dashboard
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-brandText tracking-tight">
            My Events & Passes
          </h1>
          <p className="text-xs sm:text-sm text-brandText-secondary leading-relaxed">
            Manage your booked passes, squad group tickets, live tracking, and refund requests in one place.
          </p>
        </div>

        {/* Tab Toggle Pills & Policy Button */}
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setPolicyModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border border-border bg-gray-50 hover:bg-gray-100 text-brandText transition-all shadow-2xs"
          >
            <AlertCircle className="w-4 h-4 text-primary" />
            <span>24h Refund Policy</span>
          </button>

          <div className="flex items-center gap-2 bg-gray-100 p-1 rounded-2xl">
            <button
              type="button"
              onClick={() => setActiveTab('bookings')}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                activeTab === 'bookings'
                  ? 'bg-white text-brandText shadow-sm'
                  : 'text-brandText-secondary hover:text-brandText'
              }`}
            >
              <Ticket className="w-4 h-4 text-primary" />
              <span>All Bookings ({bookings.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('wishlist')}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                activeTab === 'wishlist'
                  ? 'bg-white text-brandText shadow-sm'
                  : 'text-brandText-secondary hover:text-brandText'
              }`}
            >
              <Heart className="w-4 h-4 text-rose-500 fill-rose-500" />
              <span>Saved Wishlist ({savedEvents.length})</span>
            </button>
          </div>
        </div>
      </div>

      {/* TAB 1: MY BOOKINGS FROM DATABASE */}
      {activeTab === 'bookings' && (
        <div className="space-y-6">
          {/* REAL-TIME PAYMENT & REFUND DASHBOARD METRICS WIDGET */}
          {paymentSummary && (
            <div className="bg-gradient-to-br from-gray-900 via-[#131927] to-[#1e1428] text-white p-6 sm:p-7 rounded-3xl border border-white/10 shadow-xl space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/10">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-primary/20 border border-primary/40 flex items-center justify-center text-primary">
                    <TrendingUp className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-base sm:text-lg font-black tracking-tight text-white">
                        Payment & Refunds Real-Time Dashboard
                      </h2>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                        Live H2 DB
                      </span>
                    </div>
                    <p className="text-xs text-zinc-400">
                      Real-time financial reconciliation & automatic seat inventory restoration.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-start sm:self-auto">
                  <button
                    type="button"
                    onClick={loadBookings}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-white/10 hover:bg-white/20 text-zinc-200 transition-colors border border-white/10"
                    title="Refresh Live Metrics"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${loadingBookings ? 'animate-spin' : ''}`} />
                    <span>Sync</span>
                  </button>
                </div>
              </div>

              {/* 4 Dashboard Metric Cards */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                {/* Gross Bookings */}
                <div className="bg-white/5 border border-white/10 rounded-2xl p-4 space-y-1 hover:border-white/20 transition-colors">
                  <div className="flex items-center justify-between text-zinc-400 text-xs">
                    <span>Gross Volume</span>
                    <DollarSign className="w-4 h-4 text-amber-400" />
                  </div>
                  <div className="text-xl sm:text-2xl font-black text-white">
                    {formatCurrency(paymentSummary.grossTotal || 0)}
                  </div>
                  <div className="text-[10px] text-zinc-400">
                    {paymentSummary.totalBookings || 0} Total Orders Generated
                  </div>
                </div>

                {/* Net Settled Total */}
                <div className="bg-white/5 border border-white/10 rounded-2xl p-4 space-y-1 hover:border-emerald-500/40 transition-colors">
                  <div className="flex items-center justify-between text-zinc-400 text-xs">
                    <span>Net Settled</span>
                    <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  </div>
                  <div className="text-xl sm:text-2xl font-black text-emerald-400">
                    {formatCurrency(paymentSummary.netSettledTotal || 0)}
                  </div>
                  <div className="text-[10px] text-emerald-300/80">
                    {paymentSummary.confirmedBookings || 0} Confirmed Passes
                  </div>
                </div>

                {/* Total Refunded */}
                <div className="bg-white/5 border border-white/10 rounded-2xl p-4 space-y-1 hover:border-rose-500/40 transition-colors">
                  <div className="flex items-center justify-between text-zinc-400 text-xs">
                    <span>100% Refunded</span>
                    <RotateCcw className="w-4 h-4 text-rose-400" />
                  </div>
                  <div className="text-xl sm:text-2xl font-black text-rose-400">
                    {formatCurrency(paymentSummary.totalRefunded || 0)}
                  </div>
                  <div className="text-[10px] text-rose-300/80">
                    {paymentSummary.cancelledBookings || 0} Cancelled & Funds Returned
                  </div>
                </div>

                {/* Active Refund Windows */}
                <div className="bg-white/5 border border-white/10 rounded-2xl p-4 space-y-1 hover:border-primary/40 transition-colors">
                  <div className="flex items-center justify-between text-zinc-400 text-xs">
                    <span>Active 24h Windows</span>
                    <Clock className="w-4 h-4 text-primary-light" />
                  </div>
                  <div className="text-xl sm:text-2xl font-black text-amber-300">
                    {paymentSummary.activeRefundWindows || 0} Passes
                  </div>
                  <div className="text-[10px] text-amber-200/80">
                    Within 24-hr Full Refund Grace
                  </div>
                </div>
              </div>

              {/* Policy Explanation Note */}
              <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 text-xs text-zinc-300 flex items-start gap-2.5">
                <Info className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-semibold text-white">
                    Cancellation & Refund Effect on Dashboard & Capacity:
                  </p>
                  <p className="text-zinc-300 text-[11px] leading-relaxed">
                    When individual or squad bookings are cancelled within 24h, status transitions to <code className="bg-rose-950/60 text-rose-300 px-1.5 py-0.5 rounded font-mono">CANCELLED</code> / <code className="bg-purple-950/60 text-purple-300 px-1.5 py-0.5 rounded font-mono">REFUNDED</code>, 100% funds are moved from Net Settled to Total Refunded, and reserved seats across all attendees are restored back to the live event inventory.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Sub-Filters: All vs Individual vs Squad Bookings */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-1">
            <div className="flex items-center gap-2 bg-gray-100 p-1 rounded-2xl">
              <button
                type="button"
                onClick={() => setBookingFilterType('all')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  bookingFilterType === 'all'
                    ? 'bg-white text-brandText shadow-sm'
                    : 'text-brandText-secondary hover:text-brandText'
                }`}
              >
                All Bookings ({bookings.length})
              </button>

              <button
                type="button"
                onClick={() => setBookingFilterType('individual')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                  bookingFilterType === 'individual'
                    ? 'bg-white text-brandText shadow-sm'
                    : 'text-brandText-secondary hover:text-brandText'
                }`}
              >
                <Ticket className="w-3.5 h-3.5 text-primary" />
                <span>Individual ({individualBookings.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setBookingFilterType('squad')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                  bookingFilterType === 'squad'
                    ? 'bg-white text-brandText shadow-sm'
                    : 'text-brandText-secondary hover:text-brandText'
                }`}
              >
                <Users className="w-3.5 h-3.5 text-amber-500" />
                <span>Squad & Group ({squadBookings.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setBookingFilterType('nightlife')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                  bookingFilterType === 'nightlife'
                    ? 'bg-white text-primary shadow-sm'
                    : 'text-brandText-secondary hover:text-brandText'
                }`}
              >
                <PartyPopper className="w-3.5 h-3.5 text-primary" />
                <span>Nightlife ({nightlifeBookings.length})</span>
              </button>
            </div>

            <button
              type="button"
              onClick={loadBookings}
              className="text-xs text-primary font-bold flex items-center gap-1 hover:underline self-end sm:self-auto"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingBookings ? 'animate-spin' : ''}`} />
              <span>Refresh Records</span>
            </button>
          </div>

          {/* Lifecycle Sub-Tabs: All | Upcoming | Completed | Cancelled */}
          <div className="flex flex-wrap items-center gap-1.5 px-1">
            {[
              { id: 'all', label: 'All Statuses' },
              { id: 'upcoming', label: 'Upcoming' },
              { id: 'completed', label: 'Completed' },
              { id: 'cancelled', label: 'Cancelled & Refunded' }
            ].map((lf) => (
              <button
                key={lf.id}
                type="button"
                onClick={() => setLifecycleFilter(lf.id)}
                className={`px-3 py-1 rounded-full text-[11px] font-bold border transition-colors ${
                  lifecycleFilter === lf.id
                    ? 'bg-gray-900 text-white border-gray-900'
                    : 'bg-white text-brandText-secondary border-border hover:bg-gray-50'
                }`}
              >
                {lf.label}
              </button>
            ))}
          </div>

          {loadingBookings ? (
            <div className="p-12 text-center bg-white rounded-3xl border border-border/80 shadow-card">
              <RefreshCw className="w-6 h-6 text-primary animate-spin mx-auto mb-2" />
              <p className="text-xs text-brandText-secondary">Loading your tickets from H2 database & Squad Rooms...</p>
            </div>
          ) : displayedBookings.length === 0 ? (
            <EmptyState
              title={bookingFilterType === 'squad' ? 'No squad bookings yet' : 'No event bookings yet'}
              description={
                bookingFilterType === 'squad'
                  ? 'You do not have any confirmed squad group reservations. Create a booking room with friends to coordinate tickets and split fares!'
                  : 'You do not have any reservations in the database. Explore upcoming concerts, comedy shows, and workshops to book your passes.'
              }
              actionLabel={bookingFilterType === 'squad' ? 'Create a Booking Room' : 'Browse Events'}
              onAction={() => window.location.assign(bookingFilterType === 'squad' ? '/rooms' : '/events')}
              icon={bookingFilterType === 'squad' ? Users : Ticket}
            />
          ) : (
            <div className="space-y-4">
              {displayedBookings.map((booking) => {
                const isConfirmed = booking.bookingStatus === 'CONFIRMED';
                const isCancelled = booking.bookingStatus === 'CANCELLED';
                const bookingTimestamp = booking.confirmedAt || booking.createdAt || booking.savedAt;
                const isRecent = isRecentlyBooked(bookingTimestamp);
                const isSquad = Boolean(booking.isSquadBooking || booking.roomId || (booking.bookingReference && booking.bookingReference.startsWith('ZW-SB-')));
                const members = booking.members || [];

                return (
                  <div
                    key={booking.id || booking.bookingReference}
                    className={`p-6 bg-white rounded-3xl border shadow-card flex flex-col md:flex-row md:items-center justify-between gap-6 transition-all ${
                      isSquad
                        ? 'border-amber-400/80 bg-gradient-to-r from-white via-white to-amber-50/20'
                        : isRecent
                        ? 'border-amber-400/80 ring-2 ring-amber-400/20'
                        : 'border-border/80'
                    }`}
                  >
                    {/* Left: Event & Details */}
                    <div className="space-y-2.5 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded-full bg-primary-50 text-primary border border-primary/20">
                          {booking.bookingReference}
                        </span>

                        {isSquad && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-gradient-to-r from-amber-500 to-amber-600 text-black shadow-2xs">
                            <Users className="w-3 h-3 text-black" />
                            <span>SQUAD PASS • {booking.roomName || 'Group Room'}</span>
                          </span>
                        )}

                        <span
                          className={`text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full flex items-center gap-1 ${
                            isConfirmed
                              ? 'bg-emerald-100 text-emerald-800'
                              : isCancelled
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {isConfirmed ? (
                            <CheckCircle2 className="w-3 h-3" />
                          ) : isCancelled ? (
                            <XCircle className="w-3 h-3" />
                          ) : (
                            <Clock className="w-3 h-3" />
                          )}
                          <span>{booking.bookingStatus}</span>
                        </span>

                        {isRecent && !isSquad && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black bg-gradient-to-r from-amber-400 to-amber-500 text-black shadow-xs animate-pulse">
                            <Sparkles className="w-3 h-3 text-black" />
                            JUST BOOKED
                          </span>
                        )}

                        {bookingTimestamp && (
                          <span className="text-[11px] font-mono text-brandText-secondary flex items-center gap-1 bg-gray-50 px-2 py-0.5 rounded-md border border-border/60">
                            <Clock className="w-3 h-3 text-primary" />
                            <span>Booked: {formatBookingTimestamp(bookingTimestamp)}</span>
                          </span>
                        )}
                      </div>

                      {/* Attendee / Squad summary */}
                      {isSquad ? (
                        <div className="space-y-1">
                          <div className="text-[11px] text-brandText-secondary flex flex-wrap items-center gap-2">
                            <span>Room Code: <strong className="font-mono text-primary">{booking.roomCode || 'SQUAD'}</strong></span>
                            <span>•</span>
                            <span>Payment Mode: <strong className="text-brandText">{booking.paymentMode === 'pay_for_everyone' ? 'Pay for Everyone (Creator Paid Full)' : 'Split Payment (Equally Shared)'}</strong></span>
                          </div>

                          {/* Member preview stack */}
                          {members.length > 0 && (
                            <div className="flex flex-wrap items-center gap-1.5 pt-1">
                              <span className="text-[11px] font-semibold text-brandText-secondary">
                                {members.length} Squad Guests:
                              </span>
                              {members.map((m, idx) => (
                                <span
                                  key={m.id || idx}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] bg-gray-100 text-brandText font-medium border border-border/50"
                                >
                                  <span>{m.name}</span>
                                  {m.isHost && (
                                    <span className="text-[8px] bg-amber-200 text-amber-900 font-bold px-1 rounded">Host</span>
                                  )}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="text-[11px] text-brandText-muted">
                          Attendee: <strong className="text-brandText">{booking.attendeeName}</strong> ({booking.attendeeEmail})
                        </div>
                      )}

                      <h3 className="text-lg font-black text-brandText">{booking.eventTitle}</h3>

                      <div className="flex flex-wrap items-center gap-4 text-xs text-brandText-secondary">
                        <div className="flex items-center gap-1.5 font-semibold text-brandText">
                          <Calendar className="w-4 h-4 text-primary" />
                          <span>{booking.eventDate || 'Upcoming Show'}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <MapPin className="w-4 h-4 text-brandText-muted" />
                          <span>{booking.venue || 'Hyderabad Venue'}</span>
                        </div>
                        <div>
                          Tier: <strong className="text-brandText">{booking.quantity}x {booking.ticketTierName || (isSquad ? 'Squad Group Pass' : 'General Admission')}</strong>
                        </div>
                      </div>

                      {booking.seats && booking.seats.length > 0 && (
                        <div className="text-xs text-brandText-secondary flex items-center gap-1.5">
                          <span>Assigned Seats:</span>
                          <span className="font-mono font-bold text-primary bg-primary-50 px-2 py-0.5 rounded border border-primary/20">
                            {Array.isArray(booking.seats) ? booking.seats.join(', ') : booking.seats}
                          </span>
                        </div>
                      )}

                      {booking.bookingDomain === 'NIGHTLIFE' && (
                        <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px]">
                          <span className="px-2 py-0.5 rounded-full bg-primary-50 text-primary font-bold">
                            Parties & Nightlife • {booking.guestCount || booking.quantity} Guest(s)
                          </span>
                          {booking.tableCategoryName && (
                            <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 font-semibold">
                              Table: {booking.tableCategoryName} (Min. Spend at Venue: {formatCurrency(booking.minimumSpendAtVenue || 0)})
                            </span>
                          )}
                          {booking.existingReview && (
                            <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold inline-flex items-center gap-1">
                              <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                              You rated this experience: {booking.existingReview.rating}/5
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Right: Payment, QR & Action buttons */}
                    <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 border-t md:border-t-0 md:border-l border-border/80 pt-4 md:pt-0 md:pl-6">
                      <div className="text-right">
                        <span className="text-[10px] uppercase font-bold text-brandText-muted block">
                          Total Paid
                        </span>
                        <span className="text-xl font-black text-brandText block">
                          {formatCurrency(booking.grandTotal)}
                        </span>
                        {isSquad && (
                          <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full inline-block mt-0.5">
                            {formatCurrency(Math.round(booking.grandTotal / (booking.quantity || 1)))} / person
                          </span>
                        )}
                        {booking.receiptNumber && (
                          <span className="text-[10px] font-mono text-emerald-700 block">
                            Receipt: {booking.receiptNumber}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-col gap-2 w-full sm:w-auto">
                        {isConfirmed && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setTicketModalTab('both');
                                setActiveSquadMemberId(booking.members?.[0]?.id || null);
                                setSelectedTicket(booking);
                              }}
                              className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-black font-extrabold text-xs flex items-center justify-center gap-1.5 shadow-sm transition-all hover:scale-[1.02]"
                            >
                              <Ticket className="w-3.5 h-3.5 text-black" />
                              <span>{isSquad ? 'View Squad Passes' : 'View Movie Ticket'}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setTicketModalTab('travel');
                                setSelectedTicket(booking);
                              }}
                              className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs flex items-center justify-center gap-1.5 shadow-sm transition-all hover:scale-[1.02]"
                            >
                              <Navigation className="w-3.5 h-3.5 text-white" />
                              <span>Venue Route & Maps</span>
                            </button>
                          </>
                        )}

                        {/* Squad Live Milestone Tracker Button */}
                        {isSquad && (
                          <button
                            type="button"
                            onClick={() => setTrackingSquadBooking(booking)}
                            className="px-3 py-1.5 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-800 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                          >
                            <ListOrdered className="w-3.5 h-3.5 text-sky-600" />
                            <span>Track Squad Status</span>
                          </button>
                        )}

                        {/* Open Squad Room Direct Link */}
                        {isSquad && booking.roomId && (
                          <Link
                            to={`/rooms/${booking.roomId}`}
                            className="px-3 py-1.5 rounded-xl border border-border bg-gray-50 hover:bg-gray-100 text-xs font-semibold text-brandText flex items-center justify-center gap-1.5 transition-colors"
                          >
                            <ExternalLink className="w-3.5 h-3.5 text-primary" />
                            <span>Open Squad Room</span>
                          </Link>
                        )}

                        {isConfirmed && booking.bookingDomain === 'NIGHTLIFE' && booking.passes?.length > 0 && (
                          <button
                            type="button"
                            onClick={() =>
                              downloadNightlifePassPdf({
                                booking,
                                pass: booking.passes[0],
                                event: { title: booking.eventTitle, eventDate: booking.eventDate, timezone: booking.eventTimezone },
                                venue: { name: booking.venue, cancellationPolicy: booking.cancellationPolicySnapshot }
                              })
                            }
                            className="px-3.5 py-1.5 rounded-xl bg-gray-900 hover:bg-black text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>Download PDF Pass</span>
                          </button>
                        )}

                        {booking.bookingDomain === 'NIGHTLIFE' && booking.reviewEligible && (
                          <button
                            type="button"
                            onClick={() => setRatingBooking(booking)}
                            className="px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-black font-extrabold text-xs flex items-center justify-center gap-1.5 shadow-sm"
                          >
                            <Star className="w-3.5 h-3.5 fill-black" />
                            <span>{booking.existingReview ? 'Edit review' : 'Rate your experience'}</span>
                          </button>
                        )}

                        {booking.receipt && (
                          <button
                            type="button"
                            onClick={() => setSelectedReceipt(booking.receipt)}
                            className="px-3 py-1.5 rounded-xl border border-border bg-gray-50 hover:bg-gray-100 text-xs font-semibold text-brandText flex items-center justify-center gap-1.5 transition-colors"
                          >
                            <FileText className="w-3.5 h-3.5 text-primary" />
                            <span>View Receipt</span>
                          </button>
                        )}

                        {isConfirmed && booking.canCancel !== false && (
                          <button
                            type="button"
                            onClick={() => handleCancelBooking(booking)}
                            className="px-3 py-1.5 rounded-xl border border-rose-200 bg-rose-50/50 hover:bg-rose-100/70 text-rose-700 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors shadow-2xs"
                          >
                            <XCircle className="w-3.5 h-3.5 text-rose-600" />
                            <span>{isSquad ? 'Cancel Squad (24h)' : 'Cancel & Refund (24h)'}</span>
                          </button>
                        )}

                        {isConfirmed && booking.canCancel === false && (
                          <button
                            type="button"
                            onClick={() => setPolicyModalOpen(true)}
                            className="px-3 py-1.5 rounded-xl border border-gray-200 bg-gray-50 hover:bg-gray-100 text-gray-600 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                          >
                            <AlertCircle className="w-3.5 h-3.5 text-gray-600" />
                            <span>Refund Policy</span>
                          </button>
                        )}

                        {isCancelled && (
                          <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-[10px] space-y-1.5">
                            <span className="text-rose-700 font-extrabold block font-mono">
                              REFUND {booking.refundStatus || 'INITIATED'}
                            </span>
                            <div className="flex items-center gap-1 text-[9px] font-bold">
                              <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">Requested</span>
                              <span>→</span>
                              <span className={`px-1.5 py-0.5 rounded ${booking.refundStatus === 'PROCESSING' || booking.refundStatus === 'CONFIRMED' ? 'bg-emerald-100 text-emerald-800' : 'bg-white text-brandText-muted'}`}>Processing</span>
                              <span>→</span>
                              <span className={`px-1.5 py-0.5 rounded ${booking.refundStatus === 'CONFIRMED' ? 'bg-emerald-600 text-white' : 'bg-white text-brandText-muted'}`}>Confirmed</span>
                            </div>
                            <span className="text-brandText-secondary block truncate max-w-[170px] font-mono">
                              {booking.refundReference || 'RFND-PROCESSED'}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: SAVED WISHLIST */}
      {activeTab === 'wishlist' && (
        <div className="space-y-4">
          {savedEvents.length > 0 && (
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-semibold text-brandText-secondary">
                {savedEvents.length} Saved Event{savedEvents.length > 1 ? 's' : ''}
              </span>
              <ViewToggle />
            </div>
          )}

          {savedEvents.length === 0 ? (
            <EmptyState
              title="Your wishlist is empty"
              description="You haven't saved any events yet. Explore upcoming music concerts, comedy nights, and workshops, then tap the heart icon to save them here."
              actionLabel="Discover Events Now"
              onAction={() => window.location.assign('/events')}
              icon={Heart}
            />
          ) : (
            <EventGrid events={savedEvents} viewMode={viewMode} />
          )}
        </div>
      )}

      {/* Payment Receipt Modal */}
      {selectedReceipt && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/75 backdrop-blur-sm custom-scrollbar-light">
          <div className="min-h-full flex items-start sm:items-center justify-center p-4 sm:p-6 py-8">
            <div
              className="fixed inset-0"
              onClick={() => setSelectedReceipt(null)}
            />
            <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border border-border p-6 z-10 space-y-4 my-auto animate-in fade-in zoom-in-95">
              <div className="flex items-center justify-between pb-3 border-b border-border">
                <div className="flex items-center gap-2">
                  <FileText className="w-5 h-5 text-primary" />
                  <h3 className="text-base font-extrabold text-brandText">Payment Receipt</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedReceipt(null)}
                  className="p-1.5 rounded-xl hover:bg-gray-100 text-brandText-secondary transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-4 rounded-2xl bg-gray-50 border border-border text-xs font-mono space-y-2">
                <div className="flex justify-between">
                  <span className="text-brandText-muted">Receipt Number:</span>
                  <span className="font-bold text-brandText">{selectedReceipt.receiptNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-brandText-muted">Booking Reference:</span>
                  <span className="font-bold text-brandText">{selectedReceipt.bookingReference}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-brandText-muted">Transaction Reference:</span>
                  <span className="font-bold text-brandText">{selectedReceipt.transactionReference}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-brandText-muted">Customer Name:</span>
                  <span className="font-bold text-brandText">{selectedReceipt.customerName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-brandText-muted">Event:</span>
                  <span className="font-bold text-brandText truncate max-w-[180px]">{selectedReceipt.eventTitle}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-brandText-muted">Pass Tier:</span>
                  <span className="font-bold text-brandText">{selectedReceipt.quantity}x {selectedReceipt.ticketTier}</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-border text-sm font-bold">
                  <span>Total Amount Paid:</span>
                  <span className="text-emerald-700">{formatCurrency(selectedReceipt.amountPaid)}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => window.print()}
                className="w-full py-3 rounded-2xl bg-primary text-white text-xs font-bold hover:bg-primary-hover shadow-xs"
              >
                Print Receipt
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Official Movie / Squad Ticket & Travel Companion Modal */}
      {selectedTicket && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/85 backdrop-blur-md custom-scrollbar">
          <div className="min-h-full flex items-start justify-center p-3 sm:p-6 py-6 sm:py-10">
            <div
              className="fixed inset-0"
              onClick={() => setSelectedTicket(null)}
            />
            <div className="relative w-full max-w-4xl z-10 space-y-4 my-auto">
              {/* Sticky Top Header Navigation */}
              <div className="sticky top-2 z-30 bg-[#121622]/95 backdrop-blur-md border border-white/10 rounded-2xl p-2.5 sm:p-3 flex flex-wrap items-center justify-between gap-3 shadow-2xl">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-xl bg-amber-500/20 text-amber-300 border border-amber-500/30">
                    {selectedTicket.bookingReference}
                  </span>

                  {selectedTicket.isSquadBooking && (
                    <span className="text-xs font-bold px-2.5 py-1 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 text-black flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-black" />
                      <span>{selectedTicket.roomName || 'Squad Room'}</span>
                    </span>
                  )}

                  <div className="flex items-center gap-1 bg-black/40 p-1 rounded-xl border border-white/10">
                    <button
                      type="button"
                      onClick={() => setTicketModalTab('ticket')}
                      className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                        ticketModalTab === 'ticket'
                          ? 'bg-amber-500 text-black shadow-xs'
                          : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      🎟️ {selectedTicket.isSquadBooking ? 'Squad Passes' : 'Movie Pass Only'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setTicketModalTab('travel')}
                      className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                        ticketModalTab === 'travel'
                          ? 'bg-amber-500 text-black shadow-xs'
                          : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      🗺️ Venue Route & Maps
                    </button>
                    <button
                      type="button"
                      onClick={() => setTicketModalTab('both')}
                      className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                        ticketModalTab === 'both'
                          ? 'bg-amber-500 text-black shadow-xs'
                          : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      ✨ Pass + Maps (All Features)
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {selectedTicket.isSquadBooking && (
                    <button
                      type="button"
                      onClick={() => {
                        setTrackingSquadBooking(selectedTicket);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 text-xs font-bold flex items-center gap-1 border border-sky-500/30 transition-colors"
                    >
                      <ListOrdered className="w-3.5 h-3.5" />
                      <span>Live Tracker</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setSelectedTicket(null)}
                    className="px-3.5 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold flex items-center gap-1.5 border border-white/20 transition-colors shadow-xs"
                    title="Close Ticket Modal"
                  >
                    <X className="w-4 h-4" />
                    <span>Close</span>
                  </button>
                </div>
              </div>

              {/* Squad Member Switcher Tab (If Squad Booking) */}
              {selectedTicket.isSquadBooking && selectedTicket.members?.length > 0 && (
                <div className="bg-[#181d2a]/95 backdrop-blur-md border border-white/10 rounded-2xl p-3.5 space-y-2 shadow-lg">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-extrabold text-amber-400 flex items-center gap-1.5">
                      <Users className="w-4 h-4" />
                      <span>Squad Guest Passes ({selectedTicket.members.length} Confirmed)</span>
                    </span>
                    <span className="text-[11px] text-zinc-400">
                      Click any member to preview individual admit pass & assigned seat
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-1">
                    {selectedTicket.members.map((m, idx) => {
                      const currentActiveId = activeSquadMemberId || selectedTicket.members[0]?.id;
                      const isSelected = currentActiveId === (m.id || idx);
                      const memberSeat = selectedTicket.seats?.[idx] || (m.assignedSeat ? `Seat ${m.assignedSeat}` : null);

                      return (
                        <button
                          key={m.id || idx}
                          type="button"
                          onClick={() => setActiveSquadMemberId(m.id || idx)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 border ${
                            isSelected
                              ? 'bg-amber-500 text-black border-amber-400 shadow-md scale-102'
                              : 'bg-black/40 text-zinc-300 border-white/10 hover:bg-white/10'
                          }`}
                        >
                          <img
                            src={m.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${m.name}`}
                            alt={m.name}
                            className="w-4 h-4 rounded-full object-cover"
                          />
                          <span>{m.name}</span>
                          {memberSeat && (
                            <span className={`text-[9px] font-mono px-1 rounded ${isSelected ? 'bg-black/20 text-black' : 'bg-white/10 text-zinc-300'}`}>
                              {memberSeat}
                            </span>
                          )}
                          {m.isHost && (
                            <span className={`text-[9px] font-extrabold px-1 rounded ${isSelected ? 'bg-black text-amber-400' : 'bg-amber-500/20 text-amber-400'}`}>
                              Host
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {(() => {
                const matchedEvent = allEvents.find(
                  (e) => e.id === selectedTicket.eventId || e.title === selectedTicket.eventTitle
                ) || {
                  id: selectedTicket.eventId,
                  title: selectedTicket.eventTitle,
                  venue: selectedTicket.venue,
                  dateTime: selectedTicket.eventDate,
                  city: 'Hyderabad',
                  category: { name: 'Live Event' },
                  posterUrl: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=800&q=80'
                };

                // If squad booking with members, resolve active attendee
                const activeMember = selectedTicket.isSquadBooking && selectedTicket.members?.length > 0
                  ? selectedTicket.members.find((m, idx) => (m.id || idx) === (activeSquadMemberId || selectedTicket.members[0]?.id)) || selectedTicket.members[0]
                  : null;

                const memberIndex = activeMember
                  ? selectedTicket.members.findIndex((m) => m.name === activeMember.name)
                  : 0;

                const resolvedSeat = activeMember
                  ? (selectedTicket.seats?.[memberIndex] || (activeMember.assignedSeat ? [`Seat ${activeMember.assignedSeat}`] : []))
                  : selectedTicket.seats;

                const normalizedBooking = {
                  bookingReference: selectedTicket.bookingReference,
                  quantity: 1, // Single admission pass for the selected bearer
                  ticketTier: {
                    name: selectedTicket.isSquadBooking ? 'Squad Admission Pass' : (selectedTicket.ticketTierName || 'General Admission'),
                    price: selectedTicket.unitPrice
                  },
                  attendee: {
                    fullName: activeMember ? activeMember.name : selectedTicket.attendeeName,
                    email: activeMember ? (activeMember.email || `${activeMember.name.toLowerCase().replace(/\s+/g, '.')}@ziniworld.demo`) : selectedTicket.attendeeEmail,
                    phone: selectedTicket.attendeePhone
                  },
                  grandTotal: selectedTicket.isSquadBooking
                    ? Math.round(selectedTicket.grandTotal / (selectedTicket.quantity || 1))
                    : selectedTicket.grandTotal,
                  receiptNumber: selectedTicket.receiptNumber,
                  transactionReference: selectedTicket.transactionReference,
                  selectedSeats: Array.isArray(resolvedSeat) ? resolvedSeat : (resolvedSeat ? [resolvedSeat] : []),
                  selectedDate: selectedTicket.eventDate
                };

                return (
                  <div className="space-y-6">
                    {(ticketModalTab === 'ticket' || ticketModalTab === 'both') && (
                      selectedTicket.bookingDomain === 'NIGHTLIFE' && selectedTicket.passes?.length > 0 ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {selectedTicket.passes.map((pass) => (
                            <div key={pass.id} className="bg-white rounded-3xl p-5 border border-border shadow-xl space-y-3">
                              <div className="flex items-start justify-between gap-3">
                                <div>
                                  <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-primary-50 text-primary">
                                    {pass.passType?.replace(/_/g, ' ')}
                                  </span>
                                  <h4 className="text-sm font-extrabold text-brandText mt-1.5">{pass.passHolderName}</h4>
                                  <p className="text-xs text-brandText-secondary">{pass.tierOrTableName}</p>
                                  <p className="text-[11px] font-semibold text-emerald-700 mt-1">
                                    Admits {pass.totalEntitlements} • Checked in: {pass.checkedInCount}
                                  </p>
                                </div>
                                <NightlifeQrCode value={pass.qrToken} size={96} />
                              </div>
                              <div className="flex gap-2">
                                <button
                                  type="button"
                                  onClick={() => downloadNightlifePassPdf({
                                    booking: selectedTicket,
                                    pass,
                                    event: { title: selectedTicket.eventTitle, eventDate: selectedTicket.eventDate, timezone: selectedTicket.eventTimezone },
                                    venue: { name: selectedTicket.venue, cancellationPolicy: selectedTicket.cancellationPolicySnapshot }
                                  })}
                                  className="flex-1 py-2 rounded-xl bg-gray-900 text-white text-xs font-bold"
                                >
                                  Download PDF
                                </button>
                                <button
                                  type="button"
                                  onClick={() => downloadIcsCalendarEvent({
                                    booking: selectedTicket,
                                    event: { title: selectedTicket.eventTitle, eventDate: selectedTicket.eventDate },
                                    venue: { name: selectedTicket.venue }
                                  })}
                                  className="px-3 py-2 rounded-xl border border-border text-xs font-bold text-brandText"
                                >
                                  .ICS
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <MovieTicketCard
                          event={matchedEvent}
                          booking={normalizedBooking}
                          onOpenReceipt={
                            selectedTicket.receipt
                              ? () => {
                                  const r = selectedTicket.receipt;
                                  setSelectedTicket(null);
                                  setSelectedReceipt(r);
                                }
                              : null
                          }
                          showActions={true}
                        />
                      )
                    )}

                    {(ticketModalTab === 'travel' || ticketModalTab === 'both') && (
                      <EventCompanionHub
                        event={matchedEvent}
                        booking={normalizedBooking}
                      />
                    )}
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      {/* Squad Live Milestone Tracker Modal */}
      <SquadTrackingModal
        isOpen={!!trackingSquadBooking}
        onClose={() => setTrackingSquadBooking(null)}
        booking={trackingSquadBooking}
        onViewPasses={(b) => {
          setTicketModalTab('both');
          setActiveSquadMemberId(b.members?.[0]?.id || null);
          setSelectedTicket(b);
        }}
        onOpenMaps={(b) => {
          setTicketModalTab('travel');
          setSelectedTicket(b);
        }}
        onCancelBooking={(b) => {
          setCancellationBooking(b);
        }}
      />

      {/* Cancellation & Refund Modal */}
      <CancellationRefundModal
        isOpen={!!cancellationBooking}
        booking={cancellationBooking}
        onClose={() => setCancellationBooking(null)}
        onSuccess={() => {
          loadBookings();
        }}
        onOpenPolicy={() => {
          setCancellationBooking(null);
          setPolicyModalOpen(true);
        }}
      />

      {/* Refund Policy Modal */}
      <RefundPolicyModal
        isOpen={policyModalOpen}
        onClose={() => setPolicyModalOpen(false)}
      />

      {/* Rate Your Experience Modal */}
      <RateExperienceModal
        isOpen={!!ratingBooking}
        booking={ratingBooking}
        onClose={() => setRatingBooking(null)}
        onSubmitted={() => {
          loadBookings();
        }}
      />

      {/* Nightlife Cancellation Confirmation Modal */}
      {nlCancelTarget && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-border">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-brandText">Cancel Nightlife Booking?</h3>
              <button type="button" onClick={() => setNlCancelTarget(null)} className="p-1.5 rounded-lg hover:bg-gray-100">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-3.5 rounded-2xl bg-gray-50 border border-border text-xs space-y-1.5">
              <p className="font-bold text-brandText">{nlCancelTarget.eventTitle}</p>
              <p className="text-brandText-secondary">Ref: <span className="font-mono">{nlCancelTarget.bookingReference}</span> • Paid {formatCurrency(nlCancelTarget.grandTotal)}</p>
              <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-2 mt-2">
                <strong>Venue Cancellation Policy:</strong> {nlCancelTarget.cancellationPolicySnapshot || 'Full refund eligible within venue cutoff window.'}
              </p>
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => setNlCancelTarget(null)} className="flex-1 py-2.5 rounded-xl border border-border text-xs font-bold">
                Keep Pass
              </button>
              <button type="button" disabled={nlCancelling} onClick={confirmNightlifeCancellation} className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold disabled:opacity-50">
                {nlCancelling ? 'Cancelling...' : 'Confirm Cancel & Refund'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
