import React from 'react';
import { useNavigate } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { useStore } from '../../store/useStore';
import { resolveTheatre } from '../../services/api';
import {
  CheckCircle2,
  Ticket,
  QrCode,
  MapPin,
  Calendar,
  Clock,
  Navigation,
  Compass,
  Printer,
  X,
  Sparkles,
} from 'lucide-react';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';

export const ETicketModal: React.FC = () => {
  const navigate = useNavigate();
  const {
    confirmedBooking,
    setConfirmedBooking,
    setCompanionDrawerOpen,
    setSelectedTheatre,
  } = useStore();
  const [hubError, setHubError] = React.useState<string | null>(null);

  if (!confirmedBooking) return null;

  const handleOpenCompanion = async () => {
    setHubError(null);
    try {
      // use the real theatre record (booking.showId is a SHOW id, not a theatre id)
      const theatre = await resolveTheatre({ id: confirmedBooking.theatreId, name: confirmedBooking.theatreName });
      setSelectedTheatre(theatre);
      setCompanionDrawerOpen(true);
    } catch (e: any) {
      setHubError(e.message || 'Could not open the travel hub.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/90 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-md bg-[#120d13]/95 border border-[#f4c86d]/30 rounded-3xl p-6 shadow-[0_0_35px_rgba(0,0,0,0.45)] overflow-y-auto max-h-[92vh]">
        
        {/* Close Button */}
        <button
          onClick={() => setConfirmedBooking(null)}
          className="absolute top-5 right-5 p-2 rounded-xl text-[#bfb29b] hover:text-white hover:bg-[#f4c86d]/10 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Success Header */}
        <div className="text-center mb-5">
          <div className="w-14 h-14 rounded-2xl bg-[#f4c86d]/10 border border-[#f4c86d]/40 flex items-center justify-center text-[#f7d98a] mx-auto mb-2 shadow-lg shadow-[#f4c86d]/10">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <span className="text-[11px] font-bold uppercase tracking-widest text-[#f7d98a]">
            Booking Confirmed
          </span>
          <h2 className="text-2xl font-extrabold text-white mt-0.5">Your Digital Pass</h2>
          <p className="text-xs text-slate-400">Booking ID: <span className="font-mono font-bold text-[#f7d98a]">{confirmedBooking.bookingCode}</span></p>
        </div>

        {/* Realistic Cinema Ticket Cut-out Card */}
        <div className="relative bg-gradient-to-b from-[#171a22] to-[#10141b] border border-[#f4c86d]/20 rounded-2xl p-5 shadow-xl overflow-hidden mb-5">
          
          {/* Top Notch Circles */}
          <div className="absolute -left-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-[#120d13] border border-[#f4c86d]/20" />
          <div className="absolute -right-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-[#120d13] border border-[#f4c86d]/20" />

          {/* Ticket Header */}
          <div className="flex items-start justify-between gap-3 pb-4 border-b border-dashed border-[#f4c86d]/20">
            <div>
              <span className="text-[10px] font-bold text-[#f7d98a] uppercase tracking-wider block">
                {confirmedBooking.format || 'Cinema Screen'}
              </span>
              <h3 className="text-lg font-bold text-white leading-tight">
                {confirmedBooking.movieTitle}
              </h3>
              <p className="text-xs text-slate-400 mt-1 flex items-center gap-1">
                <MapPin className="w-3 h-3 text-slate-500" />
                {confirmedBooking.theatreName}
              </p>
            </div>
            
            <Badge variant="primary" size="sm" className="font-bold">
              CONFIRMED
            </Badge>
          </div>

          {/* Ticket Body Info */}
          <div className="grid grid-cols-2 gap-3 py-4 border-b border-dashed border-[#f4c86d]/20 text-xs">
            <div>
              <span className="text-[10px] text-slate-500 uppercase font-semibold block">Date & Time</span>
              <span className="font-bold text-slate-200 mt-0.5 block">
                {confirmedBooking.showDate} • {confirmedBooking.showTime?.slice(0, 5)}
              </span>
            </div>

            <div>
              <span className="text-[10px] text-slate-500 uppercase font-semibold block">Seats Assigned</span>
              <span className="font-extrabold text-[#f7d98a] mt-0.5 block text-sm">
                {confirmedBooking.seatNumbers}
              </span>
            </div>

            <div>
              <span className="text-[10px] text-slate-500 uppercase font-semibold block">Auditorium</span>
              <span className="font-medium text-slate-200 mt-0.5 block">
                {confirmedBooking.screenName || 'Audi 1'}
              </span>
            </div>

            <div>
              <span className="text-[10px] text-slate-500 uppercase font-semibold block">Guest Name</span>
              <span className="font-medium text-slate-200 mt-0.5 block">
                {confirmedBooking.customerName}
              </span>
            </div>
          </div>

          {/* QR Code and Barcode Representation */}
          <div className="pt-4 flex items-center justify-between">
            {/* Scannable QR code */}
            <div className="p-2 bg-white rounded-xl shadow-md">
              <QRCodeSVG value={confirmedBooking.qrCodeData || confirmedBooking.bookingCode} size={80} />
            </div>

            <div className="text-right">
              <span className="text-[10px] text-slate-500 uppercase font-semibold block">Total Paid</span>
              <span className="text-xl font-extrabold text-white">
                ₹{confirmedBooking.totalAmount?.toFixed(2)}
              </span>
              <span className="text-[10px] text-emerald-400 block font-medium mt-0.5">
                Scan pass at cinema turnstile
              </span>
            </div>
          </div>

        </div>

        {/* In-Tab Pre-Show Companion Callout */}
        <div className="p-3.5 bg-gradient-to-r from-[#1f1b1d]/80 via-[#171a22] to-[#2a1d10]/80 border border-[#f4c86d]/20 rounded-2xl mb-4 space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-white">
            <Compass className="w-4 h-4 text-[#f7d98a]" />
            <span>Pre-Show Logistics Companion</span>
          </div>
          <p className="text-[11px] text-slate-300 leading-relaxed">
            Monitor real-time transit traffic, driving ETA, and 2 km hyper-local showtime weather directly in this tab before heading out!
          </p>
          <Button
            size="sm"
            variant="outline"
            onClick={handleOpenCompanion}
            className="w-full text-xs font-bold border-[#f4c86d]/30 hover:bg-[#f4c86d]/10 text-[#f7d98a] hover:text-white"
          >
            <Navigation className="w-3.5 h-3.5 mr-1" />
            <span>Open Travel & Weather Companion</span>
          </Button>
          {hubError && <p className="text-[11px] text-[#f7d98a]">{hubError}</p>}
        </div>

        {/* Footer Actions */}
        <div className="flex items-center gap-2">
          <Button
            size="md"
            variant="secondary"
            onClick={() => window.print()}
            className="flex-1 text-xs"
          >
            <Printer className="w-3.5 h-3.5 mr-1.5" />
            Print Pass
          </Button>

          <Button
            size="md"
            variant="primary"
            onClick={() => {
              setConfirmedBooking(null);
              navigate('/bookings');
            }}
            className="flex-1 text-xs"
          >
            My Bookings
          </Button>
        </div>

      </div>
    </div>
  );
};
