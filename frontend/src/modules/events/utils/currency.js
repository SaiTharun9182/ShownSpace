/**
 * Currency and Pricing Utilities (INR)
 */

export function formatCurrency(amount) {
  if (amount === undefined || amount === null) return '₹0';
  if (amount === 0) return 'Free';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0
  }).format(amount);
}

export function calculateBreakdown(basePrice, quantity) {
  const subtotal = (basePrice || 0) * (quantity || 1);
  if (subtotal === 0) {
    return {
      subtotal: 0,
      serviceFee: 0,
      gst: 0,
      grandTotal: 0
    };
  }

  // 4% platform convenience fee (simulated)
  const serviceFee = Math.round(subtotal * 0.04);
  // 18% GST on the service fee only
  const gst = Math.round(serviceFee * 0.18);
  const grandTotal = subtotal + serviceFee + gst;

  return {
    subtotal,
    serviceFee,
    gst,
    grandTotal
  };
}
