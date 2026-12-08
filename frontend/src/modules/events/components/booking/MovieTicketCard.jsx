import React, { useState } from 'react';
import {
  Download,
  Printer,
  Calendar,
  MapPin,
  Clock,
  Ticket,
  QrCode,
  CheckCircle2,
  ShieldCheck,
  FileText,
  Sparkles,
  Film,
  Armchair,
  Volume2,
  Copy,
  Check
} from 'lucide-react';
import { formatCurrency } from '../../utils/currency';
import { downloadMovieTicketImage } from '../../utils/ticketImageGenerator';

/**
 * MovieTicketCard - Ultra-Realistic Cinema Movie Ticket UI
 * Features perforated tear stub, scalloped edge cutouts, barcode, QR code,
 * cinema audio/screen badges, and one-click PNG image download.
 */
export function MovieTicketCard({
  event,
  booking,
  onOpenReceipt,
  showActions = true,
  className = ''
}) {
  const [isDownloading, setIsDownloading] = useState(false);
  const [copiedRef, setCopiedRef] = useState(false);

  if (!event || !booking) return null;

  const bookingRef = booking.bookingReference || 'ZW-TICKET-DEMO';
  const showDate = booking.selectedDate || event.dateTime || 'Today • 5:00 PM';
  const tierName = booking.ticketTier?.name || booking.ticketTierName || 'General Admission';
  const quantity = booking.quantity || 1;
  const attendeeName = booking.attendee?.fullName || booking.attendeeName || 'Attendee';
  const attendeeEmail = booking.attendee?.email || booking.attendeeEmail || '';
  const venueName = event.venue || 'Cinema Auditorium';
  const venueCity = `${event.neighborhood ? event.neighborhood + ', ' : ''}${event.city || 'Hyderabad'}`;
  const posterUrl = event.posterUrl || event.bannerUrl;

  const handleDownloadImage = async () => {
    try {
      setIsDownloading(true);
      await downloadMovieTicketImage({ event, booking });
    } catch (err) {
      console.error('Failed to download ticket image:', err);
    } finally {
      setIsDownloading(false);
    }
  };

  const handleCopyRef = () => {
    navigator.clipboard?.writeText(bookingRef);
    setCopiedRef(true);
    setTimeout(() => setCopiedRef(false), 2000);
  };

  const handlePrint = () => {
    window.print();
  };

  // Generate realistic fake barcode lines
  const barcodeBars = Array.from({ length: 42 }, (_, i) => {
    const isThick = (i * 7 + 3) % 4 === 0;
    const isMedium = (i * 3 + 1) % 3 === 0;
    return {
      id: i,
      width: isThick ? 'w-1.5' : isMedium ? 'w-1' : 'w-0.5',
      spacing: (i % 2 === 0) ? 'mr-0.5' : 'mr-1'
    };
  });

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Visual Movie Ticket Card */}
      <div
        id="printable-movie-ticket"
        className="relative rounded-3xl bg-[#0b0f19] text-white shadow-2xl border border-amber-500/30 overflow-hidden font-sans transition-all duration-300 hover:shadow-amber-500/10 hover:shadow-3xl"
      >
        {/* Subtle Ambient Background Gradient */}
        <div className="absolute inset-0 bg-gradient-to-br from-amber-500/10 via-transparent to-rose-500/10 pointer-events-none" />

        {/* Ambient Top Glow Line */}
        <div className="h-1.5 w-full bg-gradient-to-r from-amber-500 via-amber-300 to-rose-500" />

        {/* Main Ticket & Stub Responsive Container */}
        <div className="relative flex flex-col lg:flex-row items-stretch">
          {/* ========================================================= */}
          {/* LEFT: MAIN MOVIE TICKET BODY                              */}
          {/* ========================================================= */}
          <div className="flex-1 p-6 sm:p-8 space-y-6">
            {/* Header Cinema Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/10">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-400">
                  <Film className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-[11px] font-black tracking-widest uppercase text-amber-400 block">
                    ★ TENDY & TRENDY TICKETS ★
                  </span>
                  <span className="text-[10px] text-zinc-400 font-semibold tracking-wider uppercase block">
                    Official Movie & Event Admission Pass
                  </span>
                </div>
              </div>

              {/* Verified Gate Entry Badge */}
              <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 text-[11px] font-extrabold shadow-xs">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>CONFIRMED • VALID FOR ENTRY</span>
              </div>
            </div>

            {/* Poster + Title Section */}
            <div className="flex flex-col sm:flex-row gap-5 items-start">
              {/* Poster Art with Cinema Frame */}
              <div className="relative w-full sm:w-36 h-48 sm:h-52 rounded-2xl overflow-hidden border-2 border-amber-500/30 shadow-lg flex-shrink-0 bg-zinc-900 group">
                {posterUrl ? (
                  <img
                    src={posterUrl}
                    alt={event.title}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-zinc-500">
                    <Film className="w-10 h-10 mb-2 text-amber-500/60" />
                    <span className="text-xs font-bold">Tendy & Trendy Tickets</span>
                  </div>
                )}
                {/* Cinema Format Badge on Poster */}
                <div className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-black/80 backdrop-blur-md border border-white/20 text-[9px] font-black text-amber-400 uppercase tracking-wider">
                  4K LASER
                </div>
                {/* Age Rating Badge */}
                <div className="absolute bottom-2 right-2 px-2 py-0.5 rounded-md bg-rose-600/90 text-[10px] font-bold text-white shadow-sm">
                  {event.ageRestriction || 'U/A 16+'}
                </div>
              </div>

              {/* Movie Title & Badges */}
              <div className="space-y-3 flex-1 min-w-0">
                {/* Category & Sound Badges */}
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-md bg-rose-500/20 text-rose-400 border border-rose-500/30 text-[10px] font-bold uppercase tracking-wider">
                    {event.category?.name || 'Feature Presentation'}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-md bg-sky-500/20 text-sky-400 border border-sky-500/30 text-[10px] font-bold uppercase tracking-wider flex items-center gap-1">
                    <Volume2 className="w-3 h-3" />
                    <span>Dolby Atmos 7.1</span>
                  </span>
                  <span className="px-2.5 py-0.5 rounded-md bg-white/10 text-zinc-300 text-[10px] font-semibold">
                    {event.language || 'English, Telugu'}
                  </span>
                </div>

                {/* Movie Title */}
                <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight leading-tight">
                  {event.title}
                </h2>

                {/* Cinema Specs Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2 text-xs">
                  <div className="p-2.5 rounded-xl bg-white/5 border border-white/10">
                    <span className="text-[10px] font-bold uppercase text-amber-400/90 block">
                      Date & Showtime
                    </span>
                    <span className="font-extrabold text-white mt-0.5 block truncate">
                      {showDate}
                    </span>
                  </div>

                  <div className="p-2.5 rounded-xl bg-white/5 border border-white/10">
                    <span className="text-[10px] font-bold uppercase text-amber-400/90 block">
                      Screen / Audi
                    </span>
                    <span className="font-extrabold text-white mt-0.5 block truncate">
                      Audi 03 (Screen 1)
                    </span>
                  </div>

                  <div className="p-2.5 rounded-xl bg-white/5 border border-white/10 col-span-2 sm:col-span-1">
                    <span className="text-[10px] font-bold uppercase text-amber-400/90 block">
                      Passes & Tier
                    </span>
                    <span className="font-extrabold text-white mt-0.5 block truncate">
                      {quantity}x {tierName}
                    </span>
                  </div>
                </div>

                {/* Assigned Seats & Venue Strip */}
                <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-white/[0.03] border border-white/10 text-xs">
                  <div className="flex items-center gap-2">
                    <Armchair className="w-4 h-4 text-amber-400 flex-shrink-0" />
                    <div>
                      <span className="text-[10px] text-zinc-400 uppercase font-bold block">Assigned Seats</span>
                      <span className="font-mono font-bold text-amber-300">
                        {booking.selectedSeats?.length
                          ? booking.selectedSeats.join(', ')
                          : `Row D: Seats 14${quantity > 1 ? ` - ${13 + quantity}` : ''} (VIP)`}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 text-zinc-300 text-[11px] text-right">
                    <MapPin className="w-3.5 h-3.5 text-rose-400 flex-shrink-0" />
                    <span className="truncate max-w-[220px]">
                      {venueName}, {venueCity}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Attendee & Booking Reference Bar */}
            <div className="pt-2 flex flex-wrap items-center justify-between gap-3 text-xs border-t border-white/10">
              <div className="flex items-center gap-4">
                <div>
                  <span className="text-[10px] font-bold uppercase text-zinc-400 block">Ticket Bearer</span>
                  <span className="font-bold text-white block">{attendeeName}</span>
                </div>
                {attendeeEmail && (
                  <div className="hidden sm:block">
                    <span className="text-[10px] font-bold uppercase text-zinc-400 block">Verified Email</span>
                    <span className="font-mono text-zinc-300 block">{attendeeEmail}</span>
                  </div>
                )}
              </div>

              {/* Booking Reference Pill */}
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold uppercase text-zinc-400">Ref:</span>
                <button
                  type="button"
                  onClick={handleCopyRef}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-amber-300 font-mono text-xs font-bold transition-colors"
                  title="Click to copy booking reference"
                >
                  <span>#{bookingRef}</span>
                  {copiedRef ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3 text-zinc-400" />}
                </button>
              </div>
            </div>
          </div>

          {/* ========================================================= */}
          {/* PERFORATED DIVIDER WITH SCALLOPED CUTOUT NOTCHES           */}
          {/* ========================================================= */}
          <div className="relative flex lg:flex-col items-center justify-between lg:justify-center w-full lg:w-0">
            {/* Top Cutout Notch (Desktop) / Left Cutout Notch (Mobile) */}
            <div className="absolute -top-3.5 lg:-top-3.5 lg:left-1/2 lg:-translate-x-1/2 -left-3.5 top-1/2 lg:top-auto -translate-y-1/2 lg:translate-y-0 w-7 h-7 rounded-full bg-[#F5F6F8] border border-zinc-700/80 shadow-inner z-20" />

            {/* Dashed Tear Line */}
            <div className="w-full lg:w-0 lg:h-full border-b-2 lg:border-b-0 lg:border-r-2 border-dashed border-zinc-600/70 relative my-2 lg:my-0">
              {/* Optional scissors badge on divider */}
              <div className="hidden lg:flex absolute top-1/2 -translate-y-1/2 -left-2.5 w-5 h-5 rounded-full bg-zinc-800 border border-zinc-700 items-center justify-center text-[10px] text-zinc-400 z-10">
                ✂
              </div>
            </div>

            {/* Bottom Cutout Notch (Desktop) / Right Cutout Notch (Mobile) */}
            <div className="absolute -bottom-3.5 lg:-bottom-3.5 lg:left-1/2 lg:-translate-x-1/2 -right-3.5 top-1/2 lg:top-auto -translate-y-1/2 lg:translate-y-0 w-7 h-7 rounded-full bg-[#F5F6F8] border border-zinc-700/80 shadow-inner z-20" />
          </div>

          {/* ========================================================= */}
          {/* RIGHT: TICKET STUB (TEAR-OFF SECTION)                     */}
          {/* ========================================================= */}
          <div className="w-full lg:w-72 bg-[#080b12] p-6 sm:p-7 flex flex-col items-center justify-between gap-5 relative overflow-hidden">
            {/* Stub Header */}
            <div className="w-full flex items-center justify-between border-b border-white/10 pb-3">
              <span className="text-[10px] font-black uppercase tracking-widest text-amber-400 flex items-center gap-1">
                <span>★</span>
                <span>ENTRY STUB</span>
              </span>
              <span className="text-[10px] font-mono text-zinc-400">
                AUDI 03
              </span>
            </div>

            {/* Big Admit Badge */}
            <div className="w-full py-2 px-3 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-center">
              <span className="text-[9px] font-extrabold uppercase tracking-widest text-amber-400 block">
                Official Admission
              </span>
              <span className="text-xl font-black text-white tracking-wide">
                ADMIT {quantity} {quantity > 1 ? 'PASSES' : 'PASS'}
              </span>
            </div>

            {/* Verified Entry QR Code Box */}
            <div className="relative p-3 rounded-2xl bg-white border border-white/20 shadow-xl flex flex-col items-center justify-center group">
              <img
                src={`https://api.qrserver.com/v1/create-qr-code/?size=140x140&margin=0&data=${encodeURIComponent(bookingRef)}`}
                alt="Gate Entry QR Code"
                className="w-32 h-32 object-contain"
                onError={(e) => {
                  // Fallback to vector icon if offline
                  e.target.style.display = 'none';
                  e.target.nextSibling.style.display = 'block';
                }}
              />
              <div className="hidden w-32 h-32 text-zinc-900 flex-col items-center justify-center">
                <QrCode className="w-24 h-24 text-zinc-900" />
                <span className="text-[9px] font-mono font-bold mt-1">ENTRY QR</span>
              </div>
              <span className="text-[8px] font-mono font-bold text-zinc-500 uppercase tracking-widest mt-1">
                SCAN AT GATE TURNSTILE
              </span>
            </div>

            {/* Realistic Barcode */}
            <div className="w-full flex flex-col items-center justify-center space-y-1">
              <div className="flex items-center justify-center h-10 w-full px-2 overflow-hidden bg-black/40 rounded-lg border border-white/10 py-1">
                {barcodeBars.map((bar) => (
                  <span
                    key={bar.id}
                    className={`h-full bg-white ${bar.width} ${bar.spacing} inline-block`}
                  />
                ))}
              </div>
              <span className="text-[9px] font-mono font-bold text-zinc-400 tracking-wider">
                * {bookingRef.toUpperCase()} *
              </span>
            </div>

            {/* Total Paid Badge */}
            <div className="w-full py-2 px-3 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-center">
              <span className="text-[9px] font-bold uppercase text-emerald-400/90 block">
                Total Amount Settled
              </span>
              <span className="text-base font-black text-emerald-400 block">
                {formatCurrency(booking.grandTotal)}
              </span>
            </div>
          </div>
        </div>

        {/* Bottom Turnstile Scan Guarantee Banner */}
        <div className="px-6 py-2.5 bg-black/60 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-[10px] text-zinc-400">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
            <span>Digital RFID & Barcode Ticket Protected • 24h Refund Guarantee • Tendy & Trendy Verified</span>
          </div>
          <span className="font-mono text-zinc-500">
            Receipt: {booking.receiptNumber || 'RCT-LIVE-2026'}
          </span>
        </div>
      </div>

      {/* ========================================================= */}
      {/* ACTION BUTTONS (DOWNLOAD MOVIE TICKET IMAGE, PRINT, ETC.)   */}
      {/* ========================================================= */}
      {showActions && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
          {/* Download Ticket Image Button */}
          <button
            type="button"
            onClick={handleDownloadImage}
            disabled={isDownloading}
            className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-black font-black text-xs flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20 transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-75"
          >
            <Download className={`w-4 h-4 ${isDownloading ? 'animate-bounce' : ''}`} />
            <span>{isDownloading ? 'Generating High-Res Ticket...' : 'Download Ticket Image (PNG)'}</span>
          </button>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            {/* Print Button */}
            <button
              type="button"
              onClick={handlePrint}
              className="flex-1 sm:flex-initial px-4 py-3 rounded-2xl bg-white border border-border text-brandText hover:bg-gray-50 text-xs font-bold flex items-center justify-center gap-1.5 shadow-2xs transition-colors"
            >
              <Printer className="w-4 h-4 text-zinc-500" />
              <span>Print Pass</span>
            </button>

            {/* Official Receipt Button */}
            {onOpenReceipt && (
              <button
                type="button"
                onClick={onOpenReceipt}
                className="flex-1 sm:flex-initial px-4 py-3 rounded-2xl bg-white border border-border text-brandText hover:bg-gray-50 text-xs font-bold flex items-center justify-center gap-1.5 shadow-2xs transition-colors"
              >
                <FileText className="w-4 h-4 text-primary" />
                <span>View Receipt</span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
