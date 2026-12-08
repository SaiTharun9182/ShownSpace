/**
 * Tendy & Trendy Tickets High-Resolution Movie Ticket Canvas Image Generator
 * Renders an authentic cinema admission ticket with perforated stub,
 * QR code, barcode, poster art, and cinema seat/audi specs,
 * then exports it as a crystal-clear PNG image for instant download.
 */

import { formatCurrency } from './currency';

/**
 * Safely loads an image with crossOrigin fallback
 */
function loadImageSafe(url) {
  return new Promise((resolve) => {
    if (!url) {
      resolve(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => {
      // Fallback without crossOrigin or resolve null
      const imgFallback = new Image();
      imgFallback.onload = () => resolve(imgFallback);
      imgFallback.onerror = () => resolve(null);
      imgFallback.src = url;
    };
    img.src = url;
    // Timeout safeguard after 2.5s
    setTimeout(() => resolve(null), 2500);
  });
}

/**
 * Draws rounded rectangle path
 */
function roundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

/**
 * Draws realistic barcode lines
 */
function drawBarcode(ctx, x, y, width, height, serial) {
  ctx.save();
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(x - 6, y - 6, width + 12, height + 24);

  // Pseudo-random deterministic bar pattern based on serial
  const seed = serial || 'CINEPLUS-10023';
  let curX = x;
  const barColor = '#ffffff';

  ctx.fillStyle = barColor;
  for (let i = 0; i < 48; i++) {
    const charCode = seed.charCodeAt(i % seed.length) + i;
    const barW = (charCode % 3) + 1.5;
    const spaceW = ((charCode >> 1) % 3) + 1.2;

    if (curX + barW <= x + width) {
      ctx.fillRect(curX, y, barW, height);
    }
    curX += barW + spaceW;
    if (curX >= x + width) break;
  }

  // Serial label below barcode
  ctx.fillStyle = '#94a3b8';
  ctx.font = '10px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`* ${seed.substring(0, 16).toUpperCase()} *`, x + width / 2, y + height + 14);
  ctx.restore();
}

/**
 * Draws a stylized QR code with corner finder squares
 */
function drawQRCode(ctx, x, y, size, text) {
  ctx.save();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x, y, size, size);

  ctx.fillStyle = '#0f172a';
  // Border of QR container
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, size, size);

  const drawFinder = (fx, fy) => {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(fx, fy, 22, 22);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(fx + 4, fy + 4, 14, 14);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(fx + 7, fy + 7, 8, 8);
  };

  // 3 standard QR finder marks
  drawFinder(x + 4, y + 4);
  drawFinder(x + size - 26, y + 4);
  drawFinder(x + 4, y + size - 26);

  // Internal data dots (deterministic pattern)
  const hashStr = text || 'CP-TICKET';
  ctx.fillStyle = '#0f172a';
  const cols = 9;
  const dotSize = (size - 16) / cols;

  for (let r = 0; r < cols; r++) {
    for (let c = 0; c < cols; c++) {
      // Avoid finder areas
      if ((r < 3 && c < 3) || (r < 3 && c >= cols - 3) || (r >= cols - 3 && c < 3)) {
        continue;
      }
      const charCode = hashStr.charCodeAt((r * cols + c) % hashStr.length);
      if ((charCode + r + c) % 2 === 0) {
        ctx.fillRect(x + 8 + c * dotSize, y + 8 + r * dotSize, dotSize - 1, dotSize - 1);
      }
    }
  }

  ctx.restore();
}

/**
 * Main Ticket Canvas Renderer
 */
export async function renderMovieTicketCanvas(ticketData) {
  const { event = {}, booking = {} } = ticketData;

  const width = 1200;
  const height = 580;
  const stubX = 870; // Perforation line position

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  // 1. Base Ticket Shape with rounded corners
  ctx.save();
  roundRect(ctx, 0, 0, width, height, 26);
  ctx.clip();

  // Dark obsidian cinema gradient background
  const bgGrad = ctx.createLinearGradient(0, 0, width, height);
  bgGrad.addColorStop(0, '#0a0d14');
  bgGrad.addColorStop(0.5, '#121826');
  bgGrad.addColorStop(1, '#0e121b');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Subtle film grain / luxury accent texture lines
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)';
  ctx.lineWidth = 1;
  for (let i = -width; i < width * 2; i += 40) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + height, height);
    ctx.stroke();
  }

  // 2. Poster Art Background (blurred vignette on left)
  const posterUrl = event.posterUrl || event.bannerUrl;
  const posterImg = await loadImageSafe(posterUrl);

  if (posterImg) {
    ctx.save();
    // Backdrop blur effect
    ctx.globalAlpha = 0.18;
    ctx.drawImage(posterImg, 0, 0, 870, height);
    ctx.restore();

    // Actual sharp poster card on the left
    ctx.save();
    const px = 42;
    const py = 75;
    const pw = 200;
    const ph = 295;

    roundRect(ctx, px, py, pw, ph, 14);
    ctx.clip();
    ctx.drawImage(posterImg, px, py, pw, ph);

    // Subtle dark gradient on poster bottom
    const pGrad = ctx.createLinearGradient(px, py + ph - 80, px, py + ph);
    pGrad.addColorStop(0, 'rgba(0,0,0,0)');
    pGrad.addColorStop(1, 'rgba(0,0,0,0.85)');
    ctx.fillStyle = pGrad;
    ctx.fillRect(px, py + ph - 80, pw, 80);
    ctx.restore();

    // Poster border
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 215, 0, 0.35)';
    ctx.lineWidth = 2;
    roundRect(ctx, 42, 75, 200, 295, 14);
    ctx.stroke();
    ctx.restore();
  } else {
    // Cinema clapper graphic fallback
    ctx.save();
    roundRect(ctx, 42, 75, 200, 295, 14);
    const fbGrad = ctx.createLinearGradient(42, 75, 242, 370);
    fbGrad.addColorStop(0, '#1e293b');
    fbGrad.addColorStop(1, '#0f172a');
    ctx.fillStyle = fbGrad;
    ctx.fill();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#C99A43';
    ctx.font = 'bold 36px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🎬', 142, 210);
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText('TENDY & TRENDY', 142, 245);
    ctx.restore();
  }

  // 3. Top Cinema Brand Header Banner (Main Ticket)
  const goldGrad = ctx.createLinearGradient(0, 0, stubX, 0);
  goldGrad.addColorStop(0, '#C99A43');
  goldGrad.addColorStop(0.5, '#C99A43');
  goldGrad.addColorStop(1, '#E2B85C');

  // Top header bar
  ctx.fillStyle = 'rgba(201, 154, 67, 0.14)';
  ctx.fillRect(0, 0, stubX, 52);
  ctx.fillStyle = goldGrad;
  ctx.fillRect(0, 50, stubX, 2);

  // Logo & Cinema text
  ctx.fillStyle = '#C99A43';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('★  TENDY & TRENDY TICKETS  ★', 42, 32);

  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('PREMIUM MOVIE & EVENT ADMISSION PASS', stubX - 35, 32);

  // 4. Movie / Event Title & Category
  const titleX = 265;
  const titleY = 110;

  // Category Tag
  ctx.save();
  const categoryName = (event.category?.name || 'FEATURE PRESENTATION').toUpperCase();
  ctx.fillStyle = 'rgba(201, 154, 67, 0.16)';
  ctx.strokeStyle = '#C99A43';
  ctx.lineWidth = 1;
  roundRect(ctx, titleX, 75, ctx.measureText(categoryName).width + 36, 26, 13);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#E2B85C';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`• ${categoryName}`, titleX + 10, 92);
  ctx.restore();

  // Experience Badge: Dolby Atmos / IMAX
  ctx.save();
  const certBadge = event.ageRestriction || 'U/A 16+';
  const badgeX = titleX + ctx.measureText(categoryName).width + 50;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.lineWidth = 1;
  roundRect(ctx, badgeX, 75, 80, 26, 6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#f1f5f9';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(certBadge, badgeX + 40, 92);
  ctx.restore();

  // Sound/Format Tech Pill
  ctx.save();
  const soundX = badgeX + 90;
  ctx.fillStyle = 'rgba(59, 130, 246, 0.18)';
  ctx.strokeStyle = '#3b82f6';
  ctx.lineWidth = 1;
  roundRect(ctx, soundX, 75, 120, 26, 6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#60a5fa';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('DOLBY ATMOS 4K', soundX + 60, 92);
  ctx.restore();

  // Event Title (Wrap if needed)
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 28px sans-serif';
  ctx.textAlign = 'left';
  const fullTitle = event.title || 'Sunburn Reloaded: Neon Horizon Arena 2026';

  if (fullTitle.length > 32) {
    const words = fullTitle.split(' ');
    let line1 = '';
    let line2 = '';
    for (const w of words) {
      if ((line1 + w).length < 28) line1 += w + ' ';
      else line2 += w + ' ';
    }
    ctx.fillText(line1.trim(), titleX, titleY + 28);
    ctx.fillText(line2.trim(), titleX, titleY + 62);
  } else {
    ctx.fillText(fullTitle, titleX, titleY + 32);
  }

  // 5. Cinema Specifications Grid (Date, Audi, Seats, Tier, Attendee)
  const gridY = 220;

  const renderDataCell = (label, value, sub, x, y) => {
    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(label.toUpperCase(), x, y);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText(value, x, y + 20);

    if (sub) {
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '12px sans-serif';
      ctx.fillText(sub, x, y + 36);
    }
  };

  // Row 1: DATE & SHOWTIME | AUDITORIUM & SCREEN
  const showDate = booking.selectedDate || event.dateTime || 'Today • 5:00 PM';
  renderDataCell('Date & Showtime', showDate, 'Entry gates open 45m prior', titleX, gridY);

  const audiName = 'AUDI 03 (SCREEN 1)';
  renderDataCell('Cinema Hall / Screen', audiName, 'Dolby Laser Projection', titleX + 270, gridY);

  // Row 2: SEATS / TIER | VENUE LOCATION
  const tierLabel = `${booking.quantity || 1}x ${booking.ticketTier?.name || booking.ticketTierName || 'VIP Zone'}`;
  const seatNums = booking.selectedSeats && booking.selectedSeats.length > 0
    ? `Seats: ${booking.selectedSeats.join(', ')}`
    : `Row D: Premium Reserved`;

  renderDataCell('Seat Allocation', tierLabel, seatNums, titleX, gridY + 65);

  const venueName = event.venue || 'GMC Balayogi Stadium';
  const venueCity = `${event.neighborhood ? event.neighborhood + ', ' : ''}${event.city || 'Hyderabad'}`;
  renderDataCell('Cinema / Venue', venueName, venueCity, titleX + 270, gridY + 65);

  // Row 3: ATTENDEE & BOOKING REF
  const attendeeName = booking.attendee?.fullName || booking.attendeeName || 'Veera Reddy';
  renderDataCell('Ticket Bearer', attendeeName, booking.attendee?.email || 'veera.reddy@ziniworld.demo', titleX, gridY + 130);

  const bookingRef = booking.bookingReference || 'ZW-EVT-LIVE';
  renderDataCell('Booking Reference ID', `#${bookingRef}`, 'Stored in Live Database', titleX + 270, gridY + 130);

  // 6. Bottom Security Advisory Strip
  ctx.fillStyle = 'rgba(15, 23, 42, 0.7)';
  ctx.fillRect(42, height - 70, stubX - 60, 42);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
  ctx.lineWidth = 1;
  roundRect(ctx, 42, height - 70, stubX - 60, 42, 8);
  ctx.stroke();

  ctx.fillStyle = '#10b981';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('✔  VERIFIED & CONFIRMED', 56, height - 44);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '11px sans-serif';
  ctx.fillText('Present this digital pass at the entrance scanner turnstile for immediate seamless entry.', 230, height - 44);

  // 7. Perforated Stub Section (Right Side: stubX to width)
  // Darker luxury stub background
  ctx.fillStyle = '#0b0f19';
  ctx.fillRect(stubX, 0, width - stubX, height);

  // Subtle stub texture
  ctx.fillStyle = 'rgba(255, 255, 255, 0.02)';
  for (let y = 0; y < height; y += 8) {
    ctx.fillRect(stubX, y, width - stubX, 2);
  }

  // Stub Header
  ctx.fillStyle = 'rgba(245, 158, 11, 0.15)';
  ctx.fillRect(stubX, 0, width - stubX, 52);
  ctx.fillStyle = goldGrad;
  ctx.fillRect(stubX, 50, width - stubX, 2);

  ctx.fillStyle = '#C99A43';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('★  TEAR STUB  ★', stubX + (width - stubX) / 2, 32);

  // Big Admit Count Badge
  const stubCenterX = stubX + (width - stubX) / 2;
  const admitBoxY = 75;

  ctx.save();
  ctx.fillStyle = 'rgba(201, 154, 67, 0.14)';
  ctx.strokeStyle = '#C99A43';
  ctx.lineWidth = 1.5;
  roundRect(ctx, stubCenterX - 95, admitBoxY, 190, 52, 12);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#C99A43';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('OFFICIAL ADMISSION', stubCenterX, admitBoxY + 20);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'black 22px sans-serif';
  ctx.fillText(`ADMIT ${booking.quantity || 1} PASS${(booking.quantity || 1) > 1 ? 'ES' : ''}`, stubCenterX, admitBoxY + 42);
  ctx.restore();

  // QR Code Center in Stub
  const qrSize = 135;
  const qrX = stubCenterX - qrSize / 2;
  const qrY = 145;
  drawQRCode(ctx, qrX, qrY, qrSize, bookingRef);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '10px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('GATE QR CODE • SCAN HERE', stubCenterX, qrY + qrSize + 16);

  // Barcode in Stub
  const bcWidth = 190;
  const bcHeight = 44;
  const bcX = stubCenterX - bcWidth / 2;
  const bcY = qrY + qrSize + 28;
  drawBarcode(ctx, bcX, bcY, bcWidth, bcHeight, bookingRef);

  // Price Settled Pill
  const priceY = bcY + bcHeight + 42;
  ctx.save();
  ctx.fillStyle = 'rgba(16, 185, 129, 0.15)';
  ctx.strokeStyle = '#10b981';
  ctx.lineWidth = 1;
  roundRect(ctx, stubCenterX - 95, priceY, 190, 36, 18);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#10b981';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'center';
  const totalStr = formatCurrency(booking.grandTotal || 0);
  ctx.fillText(`TOTAL: ${totalStr} PAID`, stubCenterX, priceY + 23);
  ctx.restore();

  // Cinema Turnstile notice at bottom of stub
  ctx.fillStyle = '#64748b';
  ctx.font = '10px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('NON-REFUNDABLE ONCE SCANNED', stubCenterX, height - 20);

  ctx.restore(); // End base clipping

  // 8. NOTCHES & PERFORATION (Crucial for realistic movie ticket effect!)
  // Semi-circle cutout punch-holes at top & bottom on stubX
  const notchRadius = 22;

  // Cut top notch
  ctx.save();
  ctx.fillStyle = '#f5f6f8'; // Match webpage outer background
  ctx.beginPath();
  ctx.arc(stubX, 0, notchRadius, 0, Math.PI);
  ctx.fill();
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Cut bottom notch
  ctx.beginPath();
  ctx.arc(stubX, height, notchRadius, Math.PI, 0);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Dashed Perforation Line between notches
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.lineWidth = 2.5;
  ctx.setLineDash([8, 8]);
  ctx.beginPath();
  ctx.moveTo(stubX, notchRadius + 4);
  ctx.lineTo(stubX, height - notchRadius - 4);
  ctx.stroke();
  ctx.restore();

  // Outer border with gold/slate gradient
  ctx.save();
  ctx.strokeStyle = 'rgba(245, 158, 11, 0.4)';
  ctx.lineWidth = 2;
  roundRect(ctx, 1, 1, width - 2, height - 2, 26);
  ctx.stroke();
  ctx.restore();

  return canvas;
}

/**
 * Triggers instant download of the high-res movie ticket PNG image
 */
export async function downloadMovieTicketImage(ticketData) {
  const canvas = await renderMovieTicketCanvas(ticketData);
  const bookingRef = ticketData.booking?.bookingReference || 'TICKET';
  const fileName = `Tendy-Trendy-MovieTicket-${bookingRef}.png`;

  return new Promise((resolve) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        resolve(false);
        return;
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => {
        URL.revokeObjectURL(url);
        resolve(true);
      }, 500);
    }, 'image/png');
  });
}
