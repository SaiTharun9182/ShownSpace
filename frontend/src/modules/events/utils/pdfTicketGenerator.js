import QRCode from 'qrcode';

/**
 * Generates a downloadable PDF digital pass (valid PDF 1.4 binary with embedded high-DPI ticket layout)
 * and renders QR codes locally via `qrcode` without external third-party image calls.
 */
function base64ToUint8Array(base64) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function buildSinglePagePdfFromJpeg(jpegBytes, imgWidth, imgHeight) {
  const pageWidth = 595.28; // A4 portrait width in pt
  const margin = 24;
  const drawWidth = pageWidth - margin * 2;
  const drawHeight = (drawWidth * imgHeight) / imgWidth;
  const pageHeight = Math.max(drawHeight + margin * 2, 420);

  const enc = new TextEncoder();
  const chunks = [];
  const offsets = [];
  let bytePos = 0;

  const pushStr = (s) => {
    const b = enc.encode(s);
    chunks.push(b);
    bytePos += b.length;
  };
  const pushBytes = (b) => {
    chunks.push(b);
    bytePos += b.length;
  };

  pushStr('%PDF-1.4\n');

  // 1: Catalog
  offsets[1] = bytePos;
  pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  // 2: Pages
  offsets[2] = bytePos;
  pushStr('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');

  // 3: Page
  offsets[3] = bytePos;
  pushStr(
    `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth.toFixed(2)} ${pageHeight.toFixed(2)}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`
  );

  // 4: Image XObject
  offsets[4] = bytePos;
  pushStr(
    `4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${imgWidth} /Height ${imgHeight} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`
  );
  pushBytes(jpegBytes);
  pushStr('\nendstream\nendobj\n');

  // 5: Content stream
  const contentStr = `q\n${drawWidth.toFixed(2)} 0 0 ${drawHeight.toFixed(2)} ${margin.toFixed(2)} ${(pageHeight - margin - drawHeight).toFixed(2)} cm\n/Im0 Do\nQ\n`;
  offsets[5] = bytePos;
  pushStr(`5 0 obj\n<< /Length ${contentStr.length} >>\nstream\n${contentStr}endstream\nendobj\n`);

  const xrefPos = bytePos;
  pushStr('xref\n0 6\n0000000000 65535 f \n');
  for (let i = 1; i <= 5; i++) {
    pushStr(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  }
  pushStr(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`);

  return new Blob(chunks, { type: 'application/pdf' });
}

function loadImage(url) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines = 3) {
  const words = String(text || '').split(' ');
  let line = '';
  let currY = y;
  let lines = 0;
  for (let i = 0; i < words.length; i++) {
    const testLine = line + words[i] + ' ';
    if (ctx.measureText(testLine).width > maxWidth && i > 0) {
      ctx.fillText(line.trim(), x, currY);
      line = words[i] + ' ';
      currY += lineHeight;
      lines++;
      if (lines >= maxLines - 1) break;
    } else {
      line = testLine;
    }
  }
  if (line.trim()) {
    ctx.fillText(line.trim(), x, currY);
    currY += lineHeight;
  }
  return currY;
}

export async function downloadNightlifePassPdf({ booking, pass, event, venue }) {
  const width = 1040;
  const height = 1360;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  // Clean light Show & Space card sheet
  ctx.fillStyle = '#F8F6F0';
  ctx.fillRect(0, 0, width, height);

  // Main white ticket container
  ctx.fillStyle = '#101F35';
  ctx.beginPath();
  ctx.roundRect(40, 40, width - 80, height - 80, 32);
  ctx.fill();
  ctx.strokeStyle = '#C99A43';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Midnight navy brand header with the Show & Space logo
  ctx.fillStyle = '#071326';
  ctx.beginPath();
  ctx.roundRect(40, 40, width - 80, 160, [32, 32, 0, 0]);
  ctx.fill();

  const brandBanner = await loadImage('/images/show-and-space-logo.png');
  if (brandBanner) {
    ctx.drawImage(brandBanner, 66, 58, 172, 115);
  }
  ctx.fillStyle = '#E2B85C';
  ctx.font = 'bold 23px Inter, Arial, sans-serif';
  ctx.fillText('PARTIES & NIGHTLIFE PASS', 325, 105);
  ctx.font = '16px Inter, Arial, sans-serif';
  ctx.fillStyle = '#F8F6F0';
  ctx.fillText(`Booking Ref: ${booking.bookingReference}   |   Pass ID: ${pass?.id || 'PRIMARY'}`, 325, 140);

  // Event & Venue Header
  let y = 225;
  ctx.fillStyle = '#C99A43';
  ctx.font = 'bold 16px Inter, Arial, sans-serif';
  ctx.fillText((pass?.passType || booking.bookingType || 'ADMISSION PASS').replace(/_/g, ' '), 80, y);

  y += 38;
  ctx.fillStyle = '#F8F6F0';
  ctx.font = 'bold 32px Inter, Arial, sans-serif';
  y = wrapText(ctx, event?.title || booking.eventTitle, 80, y, 600, 40, 2);

  y += 14;
  ctx.fillStyle = '#C4CBD5';
  ctx.font = '20px Inter, Arial, sans-serif';
  ctx.fillText(`${venue?.name || booking.venue} (${venue?.locality || ''}, ${venue?.city || booking.attendeeCity || ''})`, 80, y);

  // QR Code Box on Top Right (generated locally via qrcode library)
  const qrData = pass?.qrToken || booking.bookingReference;
  let qrImg = null;
  try {
    const qrDataUrl = await QRCode.toDataURL(String(qrData), { width: 240, margin: 1 });
    qrImg = await loadImage(qrDataUrl);
  } catch {
    qrImg = null;
  }
  ctx.fillStyle = '#152842';
  ctx.beginPath();
  ctx.roundRect(720, 200, 240, 280, 20);
  ctx.fill();
  ctx.strokeStyle = '#C99A43';
  ctx.stroke();
  if (qrImg) {
    ctx.drawImage(qrImg, 740, 215, 200, 200);
  }
  ctx.fillStyle = '#F8F6F0';
  ctx.font = 'bold 13px monospace';
  ctx.fillText(qrData.slice(0, 24), 735, 445);
  ctx.fillStyle = '#C4CBD5';
  ctx.font = '12px Inter, Arial, sans-serif';
  ctx.fillText(`Admits: ${pass?.totalEntitlements || booking.guestCount || 1} guest(s)`, 735, 466);

  // Details Grid
  y = Math.max(y + 50, 520);
  const drawDetailRow = (label, value, colX, rowY) => {
    ctx.fillStyle = '#AEBBD0';
    ctx.font = 'bold 14px Inter, Arial, sans-serif';
    ctx.fillText(label.toUpperCase(), colX, rowY);
    ctx.fillStyle = '#F8F6F0';
    ctx.font = 'bold 20px Inter, Arial, sans-serif';
    ctx.fillText(String(value || '—'), colX, rowY + 28);
  };

  drawDetailRow('Pass Holder', pass?.passHolderName || booking.attendeeName, 80, y);
  drawDetailRow('Event Date & Doors', `${event?.eventDate || booking.eventDate} • Doors ${event?.doorsOpenTime || ''} (${event?.timezone || 'Asia/Kolkata'})`, 480, y);

  y += 80;
  drawDetailRow('Booking Tier / Table', pass?.tierOrTableName || booking.ticketTierName || booking.tableCategoryName, 80, y);
  drawDetailRow('Guest Count', `${booking.guestCount || booking.quantity || 1} Guest(s)`, 480, y);

  y += 80;
  drawDetailRow('Entry Cutoff', event?.entryCutoffTime ? `${event.entryCutoffTime} (${event.timezone || 'IST'})` : 'Standard Venue Cutoff', 80, y);
  drawDetailRow('Online Total Paid', `INR ${booking.grandTotal}`, 480, y);

  if (booking.minimumSpendAtVenue && Number(booking.minimumSpendAtVenue) > 0) {
    y += 80;
    drawDetailRow('Table Reservation Fee (Paid)', `INR ${booking.tableReservationFee || 0}`, 80, y);
    drawDetailRow('Min. Spend Payable at Venue', `INR ${booking.minimumSpendAtVenue}`, 480, y);
  }

  // Artist Set Times
  y += 90;
  ctx.fillStyle = '#152842';
  ctx.beginPath();
  ctx.roundRect(80, y, width - 160, 175, 20);
  ctx.fill();
  ctx.strokeStyle = '#C99A43';
  ctx.stroke();

  ctx.fillStyle = '#F8F6F0';
  ctx.font = 'bold 18px Inter, Arial, sans-serif';
  ctx.fillText('Artist Lineup & Set Times', 105, y + 36);

  const perfs = event?.performances || [];
  let py = y + 70;
  if (perfs.length === 0) {
    ctx.fillStyle = '#C4CBD5';
    ctx.font = '16px Inter, Arial, sans-serif';
    ctx.fillText('Resident lineup as per venue evening schedule.', 105, py);
  } else {
    perfs.slice(0, 3).forEach((p) => {
      ctx.fillStyle = '#C99A43';
      ctx.font = 'bold 16px Inter, Arial, sans-serif';
      const timeStr = `${String(p.setStartTime).slice(11, 16)} - ${String(p.setEndTime).slice(11, 16)}`;
      ctx.fillText(timeStr, 105, py);
      ctx.fillStyle = '#F8F6F0';
      ctx.font = '16px Inter, Arial, sans-serif';
      ctx.fillText(`${p.artistName} — ${p.setTitle || 'Live Set'}`, 245, py);
      py += 32;
    });
  }

  // Entry Rules & Cancellation Policy
  y += 205;
  ctx.fillStyle = '#152842';
  ctx.beginPath();
  ctx.roundRect(80, y, width - 160, 180, 20);
  ctx.fill();

  ctx.fillStyle = '#E2B85C';
  ctx.font = 'bold 16px Inter, Arial, sans-serif';
  ctx.fillText('Venue Entry Rules, Dress Code & Cancellation Policy', 105, y + 36);

  ctx.fillStyle = '#F8F6F0';
  ctx.font = '15px Inter, Arial, sans-serif';
  let ry = y + 66;
  ry = wrapText(ctx, `Age & Entry: ${venue?.ageEligibility || event?.ageEligibility || '21+ Only'}. ${venue?.dressCode || ''}`, 105, ry, width - 210, 22, 2);
  ry = wrapText(ctx, `Rules: ${event?.rules || venue?.entryPolicy || 'Present valid photo ID at gate.'}`, 105, ry + 4, width - 210, 22, 2);
  wrapText(ctx, `Policy: ${booking.cancellationPolicySnapshot || venue?.cancellationPolicy || 'Standard venue refund terms apply.'}`, 105, ry + 4, width - 210, 22, 2);

  // Convert canvas to JPEG -> PDF Blob
  const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
  const base64 = dataUrl.split(',')[1];
  const jpegBytes = base64ToUint8Array(base64);
  const pdfBlob = buildSinglePagePdfFromJpeg(jpegBytes, width, height);

  const url = URL.createObjectURL(pdfBlob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${booking.bookingReference}-${pass?.id || 'pass'}.pdf`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Generates and downloads a standard RFC 5545 .ics calendar file for an event booking.
 */
export function downloadIcsCalendarEvent({ booking, event, venue }) {
  const dateStr = (event?.eventDate || booking?.eventDate || '2026-11-15').replace(/-/g, '');
  const toIcsTime = (hhmm, fallback = '200000') => {
    if (!hhmm) return fallback;
    const match = String(hhmm).match(/(\d{1,2}):(\d{2})/);
    if (!match) return fallback;
    const hh = match[1].padStart(2, '0');
    const mm = match[2].padStart(2, '0');
    return `${hh}${mm}00`;
  };
  const startDt = `${dateStr}T${toIcsTime(event?.doorsOpenTime || event?.startTime, '200000')}`;
  const endDt = `${dateStr}T${toIcsTime(event?.endTime, '235900')}`;
  const uid = `${booking?.bookingReference || Date.now()}@ziniworld.events`;
  const summary = (event?.title || booking?.eventTitle || 'Tendy & Trendy Tickets Nightlife Event').replace(/[,;]/g, ' ');
  const location = [venue?.name || booking?.venue, venue?.address || venue?.locality, venue?.city || booking?.attendeeCity]
    .filter(Boolean)
    .join(', ')
    .replace(/[,;]/g, ' - ');
  const desc = [
    `Booking Reference: ${booking?.bookingReference || ''}`,
    `Tier/Table: ${booking?.ticketTierName || booking?.tableCategoryName || 'General Admission'}`,
    `Guests: ${booking?.guestCount || booking?.quantity || 1}`,
    venue?.ageEligibility ? `Entry Policy: ${venue.ageEligibility}` : null
  ]
    .filter(Boolean)
    .join('\\n');

  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Tendy & Trendy Tickets//Parties & Nightlife//EN',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').split('.')[0]}Z`,
    `DTSTART;TZID=Asia/Kolkata:${startDt}`,
    `DTEND;TZID=Asia/Kolkata:${endDt}`,
    `SUMMARY:${summary}`,
    `LOCATION:${location}`,
    `DESCRIPTION:${desc}`,
    'END:VEVENT',
    'END:VCALENDAR'
  ].join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${booking?.bookingReference || 'event'}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

