import { authHeaders } from './authNotificationService';

const API_BASE_URL = import.meta.env.VITE_EVENTS_API_BASE_URL || '/events-api';

async function handleResponse(res, fallbackMessage) {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.message || fallbackMessage || `Request failed (${res.status})`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

export const nightlifeService = {
  async discover(params = {}) {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([key, val]) => {
      if (val !== undefined && val !== null && val !== '' && val !== 'all') {
        qs.append(key, String(val));
      }
    });
    const res = await fetch(`${API_BASE_URL}/api/nightlife/discover?${qs.toString()}`, {
      headers: authHeaders()
    });
    return handleResponse(res, 'Unable to load Parties & Nightlife venues from server');
  },

  async searchArtists(q, city) {
    const qs = new URLSearchParams();
    if (q) qs.append('q', q);
    if (city && city !== 'all') qs.append('city', city);
    const res = await fetch(`${API_BASE_URL}/api/nightlife/artists/search?${qs.toString()}`, {
      headers: authHeaders()
    });
    return handleResponse(res, 'Unable to search artists & DJs');
  },

  async getVenueDetails(slugOrId) {
    const res = await fetch(`${API_BASE_URL}/api/nightlife/venues/${encodeURIComponent(slugOrId)}`, {
      headers: authHeaders()
    });
    return handleResponse(res, 'Venue not found');
  },

  async toggleVenueSave(venueId, saved) {
    const res = await fetch(`${API_BASE_URL}/api/nightlife/venues/${encodeURIComponent(venueId)}/save`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ saved })
    });
    return handleResponse(res, 'Failed to update venue save');
  },

  async getEventDetails(slugOrId) {
    const res = await fetch(`${API_BASE_URL}/api/nightlife/events/${encodeURIComponent(slugOrId)}`, {
      headers: authHeaders()
    });
    return handleResponse(res, 'Nightlife event not found');
  },

  async updateEventSchedule(eventId, updates) {
    const res = await fetch(`${API_BASE_URL}/api/nightlife/events/${encodeURIComponent(eventId)}`, {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify(updates)
    });
    return handleResponse(res, 'Failed to update schedule');
  },

  async calculateQuote(payload) {
    const res = await fetch(`${API_BASE_URL}/api/nightlife/quote`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(payload)
    });
    return handleResponse(res, 'Failed to calculate server price quote');
  },

  async acquireHold(payload) {
    const res = await fetch(`${API_BASE_URL}/api/nightlife/holds`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(payload)
    });
    return handleResponse(res, 'Unable to hold inventory');
  },

  async releaseHold(holdToken) {
    if (!holdToken) return;
    await fetch(`${API_BASE_URL}/api/nightlife/holds/release`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ holdToken })
    }).catch(() => {});
  },

  async createOrder(payload) {
    const res = await fetch(`${API_BASE_URL}/api/nightlife/orders`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(payload)
    });
    return handleResponse(res, 'Failed to create nightlife booking order');
  },

  async authorizeSandboxPayment(razorpayOrderId) {
    const res = await fetch(`${API_BASE_URL}/api/nightlife/payments/sandbox-authorize`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ razorpayOrderId })
    });
    return handleResponse(res, 'Sandbox payment authorization failed');
  },

  async verifyPayment(payload) {
    const res = await fetch(`${API_BASE_URL}/api/nightlife/payments/verify`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(payload)
    });
    return handleResponse(res, 'Payment verification failed');
  },

  async getBookingDetails(bookingReference) {
    const res = await fetch(`${API_BASE_URL}/api/nightlife/bookings/${encodeURIComponent(bookingReference)}`, {
      headers: authHeaders()
    });
    return handleResponse(res, 'Booking not found');
  },

  async cancelBooking(bookingReference, reason) {
    const res = await fetch(`${API_BASE_URL}/api/nightlife/bookings/${encodeURIComponent(bookingReference)}/cancel`, {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify({ reason })
    });
    return handleResponse(res, 'Failed to cancel booking');
  },

  async staffLookup(q) {
    const res = await fetch(`${API_BASE_URL}/api/nightlife/staff/lookup?q=${encodeURIComponent(q)}`, {
      headers: authHeaders()
    });
    return handleResponse(res, 'Pass lookup failed');
  },

  async staffCheckIn(payload) {
    const res = await fetch(`${API_BASE_URL}/api/nightlife/staff/check-in`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(payload)
    });
    return handleResponse(res, 'Check-in failed');
  },

  async getVenueReviews(venueId) {
    const res = await fetch(`${API_BASE_URL}/api/nightlife/venues/${encodeURIComponent(venueId)}/reviews`, {
      headers: authHeaders()
    });
    return handleResponse(res, 'Unable to load venue reviews');
  },

  async getEventReviews(eventId) {
    const res = await fetch(`${API_BASE_URL}/api/nightlife/events/${encodeURIComponent(eventId)}/reviews`, {
      headers: authHeaders()
    });
    return handleResponse(res, 'Unable to load event reviews');
  },

  async checkReviewEligibility(bookingReference) {
    const res = await fetch(`${API_BASE_URL}/api/nightlife/bookings/${encodeURIComponent(bookingReference)}/review-eligibility`, {
      headers: authHeaders()
    });
    return handleResponse(res, 'Unable to verify review eligibility');
  },

  async submitReview(bookingReference, payload) {
    const res = await fetch(`${API_BASE_URL}/api/nightlife/bookings/${encodeURIComponent(bookingReference)}/review`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(payload)
    });
    return handleResponse(res, 'Failed to submit review');
  },

  async reportReview(reviewId, reason) {
    const res = await fetch(`${API_BASE_URL}/api/nightlife/reviews/${reviewId}/report`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ reason })
    });
    return handleResponse(res, 'Failed to report review');
  },

  async getSuggestions({ q, city } = {}) {
    const qs = new URLSearchParams();
    if (q) qs.append('q', q);
    if (city && city !== 'all') qs.append('city', city);
    const res = await fetch(`${API_BASE_URL}/api/nightlife/suggestions?${qs.toString()}`, {
      headers: authHeaders()
    });
    return handleResponse(res, 'Unable to load search suggestions');
  },

  async getSponsoredListings({ placement, city } = {}) {
    const qs = new URLSearchParams();
    if (placement) qs.append('placement', placement);
    if (city && city !== 'all') qs.append('city', city);
    const res = await fetch(`${API_BASE_URL}/api/nightlife/sponsored-listings?${qs.toString()}`, {
      headers: authHeaders()
    });
    return handleResponse(res, 'Unable to load sponsored listings');
  },

  async recordSponsoredClick(listingId) {
    const res = await fetch(`${API_BASE_URL}/api/nightlife/sponsored-listings/${encodeURIComponent(listingId)}/click`, {
      method: 'POST',
      headers: authHeaders()
    });
    return handleResponse(res, 'Unable to record click');
  },

  async getStaffVenues() {
    const res = await fetch(`${API_BASE_URL}/api/nightlife/staff/venues`, {
      headers: authHeaders()
    });
    const data = await handleResponse(res, 'Unable to load assigned gate venues');
    return Array.isArray(data) ? data : (data.venues || []);
  },

  // ── Organizer Venue & Event Management ───────────────────────────────────
  async getOrganizerVenues() {
    const res = await fetch(`${API_BASE_URL}/api/nightlife/organizer/venues`, { headers: authHeaders() });
    const data = await handleResponse(res, 'Unable to load your venues');
    return Array.isArray(data) ? data : (data.venues || []);
  },

  async createOrganizerVenue(payload) {
    const res = await fetch(`${API_BASE_URL}/api/nightlife/organizer/venues`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(payload)
    });
    return handleResponse(res, 'Failed to create venue');
  },

  async updateOrganizerVenue(venueId, payload) {
    const res = await fetch(`${API_BASE_URL}/api/nightlife/organizer/venues/${encodeURIComponent(venueId)}`, {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify(payload)
    });
    return handleResponse(res, 'Failed to update venue');
  },

  async createOrganizerEvent(venueId, payload) {
    const res = await fetch(`${API_BASE_URL}/api/nightlife/organizer/venues/${encodeURIComponent(venueId)}/events`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(payload)
    });
    return handleResponse(res, 'Failed to create event');
  },

  async cancelOrganizerEvent(eventId, reason) {
    const res = await fetch(`${API_BASE_URL}/api/nightlife/organizer/events/${encodeURIComponent(eventId)}/cancel`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ reason })
    });
    return handleResponse(res, 'Failed to cancel event');
  },

  async upsertOrganizerTier(eventId, payload) {
    const res = await fetch(`${API_BASE_URL}/api/nightlife/organizer/events/${encodeURIComponent(eventId)}/tiers`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(payload)
    });
    return handleResponse(res, 'Failed to save ticket tier');
  },

  async deleteOrganizerTier(eventId, tierId) {
    const res = await fetch(`${API_BASE_URL}/api/nightlife/organizer/events/${encodeURIComponent(eventId)}/tiers/${encodeURIComponent(tierId)}`, {
      method: 'DELETE',
      headers: authHeaders()
    });
    return handleResponse(res, 'Cannot remove ticket tier');
  },

  async upsertOrganizerTable(eventId, payload) {
    const res = await fetch(`${API_BASE_URL}/api/nightlife/organizer/events/${encodeURIComponent(eventId)}/tables`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(payload)
    });
    return handleResponse(res, 'Failed to save table category');
  },

  async deleteOrganizerTable(eventId, tableId) {
    const res = await fetch(`${API_BASE_URL}/api/nightlife/organizer/events/${encodeURIComponent(eventId)}/tables/${encodeURIComponent(tableId)}`, {
      method: 'DELETE',
      headers: authHeaders()
    });
    return handleResponse(res, 'Cannot remove table category');
  },

  async getVenueStaff(venueId) {
    const res = await fetch(`${API_BASE_URL}/api/nightlife/organizer/venues/${encodeURIComponent(venueId)}/staff`, {
      headers: authHeaders()
    });
    const data = await handleResponse(res, 'Unable to load venue staff assignments');
    return Array.isArray(data) ? data : (data.assignments || []);
  },

  async assignVenueStaff(venueId, payload) {
    const res = await fetch(`${API_BASE_URL}/api/nightlife/organizer/venues/${encodeURIComponent(venueId)}/staff`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(payload)
    });
    return handleResponse(res, 'Failed to assign gate staff');
  },

  async removeVenueStaff(venueId, staffMobile) {
    const res = await fetch(`${API_BASE_URL}/api/nightlife/organizer/venues/${encodeURIComponent(venueId)}/staff/${encodeURIComponent(staffMobile)}`, {
      method: 'DELETE',
      headers: authHeaders()
    });
    return handleResponse(res, 'Failed to remove gate staff');
  },

  async getOrganizerAnalytics() {
    const res = await fetch(`${API_BASE_URL}/api/nightlife/organizer/analytics`, { headers: authHeaders() });
    return handleResponse(res, 'Unable to load organizer analytics');
  },

  // ── Admin Operations & Moderation ────────────────────────────────────────
  async getPendingVenues() {
    const res = await fetch(`${API_BASE_URL}/api/nightlife/admin/venues?status=PENDING_APPROVAL`, { headers: authHeaders() });
    const data = await handleResponse(res, 'Unable to load pending venues');
    return Array.isArray(data) ? data : (data.venues || []);
  },

  async reviewVenueApproval(venueId, { decision, reason }) {
    const action = decision === 'APPROVED' ? 'approve' : 'reject';
    const res = await fetch(`${API_BASE_URL}/api/nightlife/admin/venues/${encodeURIComponent(venueId)}/${action}`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ reason })
    });
    return handleResponse(res, 'Failed to update venue approval status');
  },

  async getModerationReviews() {
    const res = await fetch(`${API_BASE_URL}/api/nightlife/admin/reviews?status=QUEUE`, { headers: authHeaders() });
    const data = await handleResponse(res, 'Unable to load review moderation queue');
    return Array.isArray(data) ? data : (data.reviews || []);
  },

  async moderateReview(reviewId, { action, reason }) {
    const status = action === 'APPROVE' ? 'APPROVED' : 'REJECTED';
    const res = await fetch(`${API_BASE_URL}/api/nightlife/admin/reviews/${encodeURIComponent(reviewId)}/moderate`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ status, reason: reason || '' })
    });
    return handleResponse(res, 'Failed to moderate review');
  },

  async getAdminSponsoredListings() {
    const res = await fetch(`${API_BASE_URL}/api/nightlife/admin/sponsored-listings`, { headers: authHeaders() });
    const data = await handleResponse(res, 'Unable to load sponsored listings');
    return Array.isArray(data) ? data : (data.listings || []);
  },

  async upsertSponsoredListing(payload) {
    const res = await fetch(`${API_BASE_URL}/api/nightlife/admin/sponsored-listings`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(payload)
    });
    return handleResponse(res, 'Failed to save sponsored listing');
  },

  async deleteSponsoredListing(id) {
    const res = await fetch(`${API_BASE_URL}/api/nightlife/admin/sponsored-listings/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: authHeaders()
    });
    return handleResponse(res, 'Failed to delete sponsored listing');
  },

  async confirmManualRefund(bookingReference, payload) {
    const res = await fetch(`${API_BASE_URL}/api/nightlife/admin/refunds/${encodeURIComponent(bookingReference)}/confirm`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(payload || {})
    });
    return handleResponse(res, 'Failed to confirm refund');
  },

  async getAdminAuditLogs() {
    const res = await fetch(`${API_BASE_URL}/api/nightlife/admin/audit-logs`, { headers: authHeaders() });
    const data = await handleResponse(res, 'Unable to load audit logs');
    return Array.isArray(data) ? data : (data.logs || []);
  }
};

