import React, { useState } from 'react';
import {
  CheckCircle2,
  QrCode,
  Download,
  Share2,
  Calendar,
  MapPin,
  Clock,
  Armchair,
  Ticket,
  Sparkles,
  ExternalLink,
  ChevronDown,
  Compass,
  Printer,
  FileText,
  X,
  ShieldCheck,
  RotateCcw,
  Navigation,
  ListOrdered
} from 'lucide-react';
import { MOCK_EVENTS } from '../../data/events';
import { formatCurrency } from '../../utils/currency';
import { useAppStore } from '../../store/appStore';
import { eventsService } from '../../services/eventsService';
import { EventCompanionHub } from '../companion/EventCompanionHub';
import { downloadMovieTicketImage } from '../../utils/ticketImageGenerator';
import { CancellationRefundModal } from '../booking/CancellationRefundModal';
import { SquadTrackingModal } from '../booking/SquadTrackingModal';

export function RoomConfirmedView({ room }) {
  const { addToast } = useAppStore();
  const [liveEvent, setLiveEvent] = useState(null);
  const [trackingModalOpen, setTrackingModalOpen] = useState(false);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);

  const selectedEvent = liveEvent || MOCK_EVENTS.find((e) => e.id === room.selectedEventId) || MOCK_EVENTS[0];
  const booking = room.confirmedBooking || {};

  // Fetch live event data with ORM coordinates
  React.useEffect(() => {
    if (room?.selectedEventId) {
      eventsService.getEventBySlug(room.selectedEventId).then((evt) => {
        if (evt) setLiveEvent(evt);
      }).catch((e) => console.warn('Could not load live event for room:', e));
    }
  }, [room?.selectedEventId]);

  const [activeTabMemberId, setActiveTabMemberId] = useState(room.members[0]?.id || '');

  const activeMember = room.members.find((m) => m.id === activeTabMemberId) || room.members[0];
  const assignedSeat = room.seats.find((s) => s.memberId === activeMember?.id);

  const [isDownloading, setIsDownloading] = useState(false);
  const [showReceiptModal, setShowReceiptModal] = useState(false);

  // Generate authentic high-resolution CinePlus Ticket PNG for squad member
  const handleDownloadTicketImage = async () => {
    if (!activeMember || !selectedEvent) return;
    try {
      setIsDownloading(true);
      const squadBooking = {
        bookingReference: `CP-${room.code}-${activeMember.id.slice(-4).toUpperCase()}`,
        selectedDate: selectedEvent.dateTime,
        ticketTier: { name: 'Squad Pass' },
        ticketTierName: 'Squad Pass',
        quantity: 1,
        selectedSeats: assignedSeat ? [`Seat ${assignedSeat.id}`] : ['Row D: Reserved'],
        attendee: {
          fullName: activeMember.name,
          email: activeMember.email || `${activeMember.name.toLowerCase().replace(/\s+/g, '.')}@ziniworld.demo`
        },
        attendeeName: activeMember.name,
        attendeeEmail: activeMember.email || `${activeMember.name.toLowerCase().replace(/\s+/g, '.')}@ziniworld.demo`,
        grandTotal: Math.round((room.totalAmount || 2307) / (room.members?.length || 1)),
        receiptNumber: `RCT-SQD-${room.code}-${activeMember.id.slice(-4).toUpperCase()}`,
        ...booking
      };
      await downloadMovieTicketImage({ event: selectedEvent, booking: squadBooking });
      addToast({
        title: 'Ticket Downloaded (PNG)',
        message: `High-resolution ticket image for ${activeMember.name} downloaded successfully.`,
        type: 'success'
      });
    } catch (err) {
      console.error('Failed to download squad ticket image:', err);
      addToast({
        title: 'Download Failed',
        message: 'Could not generate ticket image. Please try again.',
        type: 'error'
      });
    } finally {
      setIsDownloading(false);
    }
  };

  const handlePrintPass = () => {
    window.print();
  };

  const handleDownloadPass = (memberName) => {
    handleDownloadTicketImage();
  };

  const handleSharePass = (memberName) => {
    navigator.clipboard.writeText(window.location.href);
    addToast({
      title: 'Pass Link Copied',
      message: `Direct pass URL for ${memberName} copied to clipboard.`,
      type: 'info'
    });
  };

  return (
    <div className="space-y-8">
      {/* Celebration Header or Cancellation Banner */}
      {room.status === 'cancelled' || booking.bookingStatus === 'CANCELLED' ? (
        <div className="bg-gradient-to-r from-rose-700 via-rose-800 to-red-900 text-white rounded-3xl p-6 sm:p-8 shadow-xl relative overflow-hidden space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 backdrop-blur-md text-white text-xs font-bold uppercase tracking-wider">
              <RotateCcw className="w-4 h-4 text-rose-200" />
              100% Full Refund Processed
            </span>
            <span className="font-mono text-xs font-bold px-3 py-1 rounded-xl bg-black/30 border border-white/20">
              Ref: {booking.refundReference || 'RFND-SQD-PROCESSED'}
            </span>
          </div>

          <h2 className="text-2xl sm:text-3xl font-black tracking-tight">
            Squad Booking Cancelled
          </h2>

          <p className="text-xs sm:text-sm text-rose-100 leading-relaxed max-w-2xl">
            Booking reference <strong className="font-mono text-white underline">#{booking.bookingReference || room.code}</strong> was cancelled within the 24-hour grace window. 100% funds ({formatCurrency(booking.refundAmount || booking.totalPaid || 2307)}) have been returned to the payer account, and all {room.members?.length || 1} seats were restored to live event inventory.
          </p>

          <div className="pt-2 flex items-center gap-3">
            <button
              type="button"
              onClick={() => setTrackingModalOpen(true)}
              className="px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white font-bold text-xs flex items-center gap-1.5 transition-colors border border-white/20"
            >
              <ListOrdered className="w-3.5 h-3.5" />
              <span>View Milestone Tracker</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="bg-gradient-to-r from-emerald-600 via-teal-700 to-cyan-800 text-white rounded-3xl p-6 sm:p-8 shadow-xl relative overflow-hidden">
          {/* Subtle decorative circles */}
          <div className="absolute -top-12 -right-12 w-48 h-48 rounded-full bg-white/10 blur-xl pointer-events-none" />

          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="max-w-2xl space-y-3">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 backdrop-blur-md text-white text-xs font-bold uppercase tracking-wider">
                <CheckCircle2 className="w-4 h-4 text-emerald-200" />
                Group Booking Officially Confirmed
              </span>

              <h2 className="text-2xl sm:text-3xl font-black tracking-tight">
                You're All Set for {selectedEvent?.title}!
              </h2>

              <p className="text-xs sm:text-sm text-emerald-100 leading-relaxed">
                Booking Reference <strong className="font-mono text-white underline">#{booking.bookingReference || 'CP-ROOM-98214'}</strong>.
                All {room.members.length} attendee passes have been generated with individual digital QR codes.
              </p>

              <div className="flex flex-wrap items-center gap-4 text-xs text-emerald-100 pt-1">
                <span>Payment: <strong>{booking.paymentMethod || 'UPI Split'}</strong></span>
                <span>•</span>
                <span>Confirmed: <strong>{booking.bookedAt || 'Today'}</strong></span>
                <span>•</span>
                <span>Total Settled: <strong>{formatCurrency(booking.totalPaid || 2307)}</strong></span>
              </div>
            </div>

            {/* Quick Actions in Header */}
            <div className="flex flex-col sm:flex-row md:flex-col gap-2.5 flex-shrink-0">
              <button
                type="button"
                onClick={() => setTrackingModalOpen(true)}
                className="px-4 py-2.5 rounded-xl bg-white/20 hover:bg-white/30 text-white font-extrabold text-xs flex items-center justify-center gap-1.5 border border-white/25 transition-all shadow-sm"
              >
                <ListOrdered className="w-4 h-4 text-emerald-200" />
                <span>Live Status Tracker</span>
              </button>

              <button
                type="button"
                onClick={() => setCancelModalOpen(true)}
                className="px-4 py-2.5 rounded-xl bg-rose-500/80 hover:bg-rose-500 text-white font-extrabold text-xs flex items-center justify-center gap-1.5 border border-rose-300/40 transition-all shadow-sm"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Cancel & Refund (24h)</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Member Passes Switcher */}
      <div className="bg-white rounded-3xl border border-border/80 shadow-card p-6 space-y-6">
        <div>
          <h3 className="text-base font-bold text-brandText">Attendee Digital Passes</h3>
          <p className="text-xs text-brandText-secondary">
            Switch between friends to inspect individual e-tickets, seat numbers and QR entry tokens
          </p>
        </div>

        {/* Member Selector Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-border/60 pb-4">
          {room.members.map((member) => {
            const isCurrent = member.id === activeMember?.id;
            const seat = room.seats.find((s) => s.memberId === member.id);

            return (
              <button
                key={member.id}
                type="button"
                onClick={() => setActiveTabMemberId(member.id)}
                className={`px-4 py-2 rounded-2xl text-xs font-bold transition-all flex items-center gap-2 border ${
                  isCurrent
                    ? 'bg-primary text-white border-primary shadow-md shadow-primary/20 scale-102'
                    : 'bg-gray-50 text-brandText border-border hover:bg-gray-100'
                }`}
              >
                <img
                  src={member.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${member.name}`}
                  alt={member.name}
                  className="w-5 h-5 rounded-full object-cover"
                />
                <span>{member.name}</span>
                {seat && (
                  <span className={`text-[10px] font-mono px-1.5 py-0.2 rounded ${isCurrent ? 'bg-white/30 text-white' : 'bg-gray-200 text-brandText'}`}>
                    Seat {seat.id}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Boarding Pass Card */}
        {activeMember && (
          <div id="printable-squad-pass" className="max-w-xl mx-auto bg-gradient-to-br from-gray-900 to-gray-950 text-white rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden border border-gray-800">
            {/* Top Tendy & Trendy Tickets Brand Header */}
            <div className="flex items-center justify-between pb-6 border-b border-dashed border-gray-700">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-primary flex items-center justify-center text-white">
                  <Ticket className="w-4 h-4 fill-white/20" />
                </div>
                <div>
                  <span className="text-sm font-black tracking-tight block">Tendy & Trendy Tickets Pass</span>
                  <span className="text-[9px] uppercase tracking-widest text-gray-400">Shared Room Booking</span>
                </div>
              </div>

              <span className="text-xs font-mono font-bold text-primary bg-primary/20 border border-primary/30 px-2.5 py-1 rounded-full">
                {room.code}
              </span>
            </div>

            {/* Event & Attendee Info */}
            <div className="py-6 space-y-4">
              <div>
                <span className="text-[10px] uppercase font-bold tracking-wider text-rose-400 block">
                  {selectedEvent.category.name}
                </span>
                <h3 className="text-lg sm:text-xl font-extrabold text-white leading-snug">
                  {selectedEvent.title}
                </h3>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                <div>
                  <span className="text-gray-400 block text-[10px] uppercase">Attendee</span>
                  <span className="font-bold text-white">{activeMember.name}</span>
                </div>
                <div>
                  <span className="text-gray-400 block text-[10px] uppercase">Seat Number</span>
                  <span className="font-mono font-extrabold text-primary text-sm">
                    {assignedSeat ? `Row ${assignedSeat.row} • Seat ${assignedSeat.num}` : 'General Entry'}
                  </span>
                </div>
                <div>
                  <span className="text-gray-400 block text-[10px] uppercase">Tier</span>
                  <span className="font-bold text-white">Squad Pass</span>
                </div>
                <div className="sm:col-span-2">
                  <span className="text-gray-400 block text-[10px] uppercase">Venue</span>
                  <span className="font-medium text-gray-200 truncate block">{selectedEvent.venue}</span>
                </div>
                <div>
                  <span className="text-gray-400 block text-[10px] uppercase">Date & Time</span>
                  <span className="font-bold text-white">{selectedEvent.dateTime.split('•')[0]}</span>
                </div>
              </div>
            </div>

            {/* Perforated separator with cutouts */}
            <div className="relative py-3">
              <div className="border-t border-dashed border-gray-700" />
              <div className="absolute -left-10 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-white" />
              <div className="absolute -right-10 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-white" />
            </div>

            {/* QR Code and Verification footer */}
            <div className="pt-4 flex flex-col sm:flex-row items-center justify-between gap-5 text-center sm:text-left">
              {/* Simulated QR Code SVG */}
              <div className="p-3 bg-white rounded-2xl shadow-md flex items-center justify-center flex-shrink-0">
                <svg
                  className="w-24 h-24 text-gray-900"
                  viewBox="0 0 100 100"
                  fill="currentColor"
                >
                  {/* Outer corner 1 */}
                  <rect x="5" y="5" width="25" height="25" rx="3" fill="none" stroke="currentColor" strokeWidth="6" />
                  <rect x="12" y="12" width="11" height="11" />
                  {/* Outer corner 2 */}
                  <rect x="70" y="5" width="25" height="25" rx="3" fill="none" stroke="currentColor" strokeWidth="6" />
                  <rect x="77" y="12" width="11" height="11" />
                  {/* Outer corner 3 */}
                  <rect x="5" y="70" width="25" height="25" rx="3" fill="none" stroke="currentColor" strokeWidth="6" />
                  <rect x="12" y="77" width="11" height="11" />
                  {/* Random QR clusters */}
                  <rect x="42" y="15" width="8" height="8" />
                  <rect x="52" y="25" width="6" height="6" />
                  <rect x="38" y="38" width="16" height="16" />
                  <rect x="65" y="45" width="12" height="12" />
                  <rect x="45" y="65" width="10" height="10" />
                  <rect x="70" y="70" width="15" height="15" />
                  <rect x="25" y="50" width="8" height="8" />
                </svg>
              </div>

              <div className="space-y-1.5 min-w-0">
                <span className="text-[10px] uppercase font-bold tracking-widest text-primary block">
                  Simulated Gate Token
                </span>
                <span className="font-mono text-xs text-gray-300 block truncate">
                  CP-{room.code}-{activeMember.id.slice(-4).toUpperCase()}
                </span>
                <p className="text-[11px] text-gray-400 leading-relaxed">
                  Present this digital QR token at stadium/hall entry gates. Wristbands provided upon initial entry scan.
                </p>
              </div>
            </div>

            {/* Actions */}
            <div className="pt-6 mt-6 border-t border-gray-800 space-y-2.5">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => handleDownloadPass(activeMember.name)}
                  className="flex-1 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-white transition-all flex items-center justify-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Save Pass</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSharePass(activeMember.name)}
                  className="flex-1 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold shadow-md transition-all flex items-center justify-center gap-1.5"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>Share Pass</span>
                </button>
              </div>

              {/* Quick Jump to Squad Travel, Maps & Ride Fares */}
              <button
                type="button"
                onClick={() => {
                  const el = document.getElementById('squad-travel-hub');
                  if (el) el.scrollIntoView({ behavior: 'smooth' });
                }}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-500/20 via-sky-500/20 to-emerald-500/20 hover:from-amber-500/30 hover:to-emerald-500/30 border border-amber-500/40 text-amber-300 hover:text-amber-200 text-xs font-bold transition-all flex items-center justify-center gap-2 shadow-sm"
                id="btn-jump-squad-travel"
              >
                <Compass className="w-4 h-4 text-amber-400" />
                <span>🗺️ View Squad Travel, Live Map & Ride Fares</span>
              </button>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* ACTION BUTTONS (DOWNLOAD TICKET IMAGE, PRINT, RECEIPT)    */}
        {/* ========================================================= */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-border/80">
          {/* Download Ticket Image Button */}
          <button
            type="button"
            onClick={handleDownloadTicketImage}
            disabled={isDownloading}
            className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-black font-black text-xs flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20 transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-75"
            id="btn-download-squad-ticket"
          >
            <Download className={`w-4 h-4 ${isDownloading ? 'animate-bounce' : ''}`} />
            <span>{isDownloading ? 'Generating High-Res Ticket...' : 'Download Ticket Image (PNG)'}</span>
          </button>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            {/* Print Pass Button */}
            <button
              type="button"
              onClick={handlePrintPass}
              className="flex-1 sm:flex-initial px-4 py-3 rounded-2xl bg-white border border-border text-brandText hover:bg-gray-50 text-xs font-bold flex items-center justify-center gap-1.5 shadow-2xs transition-colors"
              id="btn-print-squad-pass"
            >
              <Printer className="w-4 h-4 text-zinc-500" />
              <span>Print Pass</span>
            </button>

            {/* View Receipt Button */}
            <button
              type="button"
              onClick={() => setShowReceiptModal(true)}
              className="flex-1 sm:flex-initial px-4 py-3 rounded-2xl bg-white border border-border text-brandText hover:bg-gray-50 text-xs font-bold flex items-center justify-center gap-1.5 shadow-2xs transition-colors"
              id="btn-view-squad-receipt"
            >
              <FileText className="w-4 h-4 text-primary" />
              <span>View Receipt</span>
            </button>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* SQUAD VENUE & TRAVEL COMPANION HUB (Maps, Weather, Travel Navigation)   */}
      {/* ========================================================================= */}
      <div id="squad-travel-hub" className="scroll-mt-6 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-3 px-1">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 flex-shrink-0">
              <Compass className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-black text-brandText">
                  Squad Travel, Live Map & Ride Hub
                </h3>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 text-[10px] font-extrabold flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
                  <span>{room.members.length} Squad Friends</span>
                </span>
              </div>
              <p className="text-xs text-brandText-secondary">
                Coordinate group transit to {selectedEvent.venue} with live GPS, turn-by-turn navigation, weather, and Uber XL / Ola SUV squad split fares.
              </p>
            </div>
          </div>
        </div>

        <EventCompanionHub
          event={selectedEvent}
          booking={{
            bookingReference: room.code,
            selectedDate: selectedEvent.dateTime,
            quantity: room.members?.length || 4,
            ticketTier: { name: 'Squad Pass' },
            grandTotal: room.totalAmount || 0,
            isSquadRoom: true,
            ...booking
          }}
        />
      </div>

      {/* Official Squad Receipt Modal */}
      {showReceiptModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setShowReceiptModal(false)}
          />

          <div className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-border p-6 z-10 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-primary" />
                <h3 className="text-base font-extrabold text-brandText">Official Squad Booking Receipt</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowReceiptModal(false)}
                className="p-1.5 rounded-xl hover:bg-gray-100 text-brandText-secondary"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 rounded-2xl bg-gray-50 border border-border space-y-2 text-xs font-mono">
              <div className="flex justify-between">
                <span className="text-brandText-muted">Receipt Number:</span>
                <span className="font-bold text-brandText">{booking.receiptNumber || `RCT-SQD-${room.code}`}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-brandText-muted">Booking Reference:</span>
                <span className="font-bold text-brandText">CP-{room.code}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-brandText-muted">Attendee Bearer:</span>
                <span className="font-bold text-brandText">{activeMember?.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-brandText-muted">Event:</span>
                <span className="font-bold text-brandText truncate max-w-[200px]">{selectedEvent.title}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-brandText-muted">Pass Tier:</span>
                <span className="font-bold text-brandText">Squad Pass ({assignedSeat ? `Seat ${assignedSeat.id}` : 'General Entry'})</span>
              </div>
              <div className="flex justify-between">
                <span className="text-brandText-muted">Payment Method:</span>
                <span className="font-bold text-brandText">{booking.paymentMethod || 'UPI Split'}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-border text-sm font-bold">
                <span>Total Settled:</span>
                <span className="text-emerald-700">{formatCurrency(booking.totalPaid || room.totalAmount || 2307)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => window.print()}
              className="w-full py-3 rounded-2xl bg-primary text-white text-xs font-bold hover:bg-primary-hover transition-colors shadow-xs"
            >
              Print Receipt
            </button>
          </div>
        </div>
      )}

      {/* Squad Live Milestone Tracker Modal */}
      <SquadTrackingModal
        isOpen={trackingModalOpen}
        onClose={() => setTrackingModalOpen(false)}
        booking={{
          bookingReference: booking.bookingReference || room.code,
          roomName: room.name,
          roomCode: room.code,
          roomId: room.id,
          eventTitle: selectedEvent?.title,
          eventDate: selectedEvent?.dateTime || room.showtime,
          venue: selectedEvent?.venue || room.venue,
          grandTotal: booking.totalPaid || room.totalAmount || 2307,
          quantity: room.members?.length || 1,
          members: room.members,
          seats: room.seats?.map((s) => `Seat ${s.id}`),
          paymentMode: room.paymentMode || 'split_payment',
          bookingStatus: room.status === 'cancelled' || booking.bookingStatus === 'CANCELLED' ? 'CANCELLED' : 'CONFIRMED',
          refundReference: booking.refundReference,
          refundAmount: booking.refundAmount || booking.totalPaid,
          confirmedAt: booking.confirmedAt || room.createdAt,
          createdAt: room.createdAt
        }}
        onViewPasses={() => {
          const el = document.getElementById('printable-squad-pass');
          if (el) el.scrollIntoView({ behavior: 'smooth' });
        }}
        onOpenMaps={() => {
          const el = document.getElementById('squad-travel-hub');
          if (el) el.scrollIntoView({ behavior: 'smooth' });
        }}
        onCancelBooking={() => {
          setCancelModalOpen(true);
        }}
      />

      {/* Cancellation & Refund Modal */}
      <CancellationRefundModal
        isOpen={cancelModalOpen}
        booking={{
          bookingReference: booking.bookingReference || room.code,
          eventTitle: selectedEvent?.title,
          ticketTierName: 'Squad Group Pass',
          quantity: room.members?.length || 1,
          grandTotal: booking.totalPaid || room.totalAmount || 2307,
          confirmedAt: booking.confirmedAt || room.createdAt,
          createdAt: room.createdAt,
          isSquadBooking: true,
          roomId: room.id,
          roomName: room.name,
          roomCode: room.code
        }}
        onClose={() => setCancelModalOpen(false)}
        onSuccess={() => {
          addToast({
            title: 'Squad Booking Cancelled',
            message: '100% full refund initiated. All reserved seats restored to event stock.',
            type: 'info'
          });
        }}
      />
    </div>
  );
}
