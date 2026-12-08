import { authHeaders } from './authNotificationService';

const API_BASE_URL = import.meta.env.VITE_EVENTS_API_BASE_URL || '/events-api';

async function request(path, options = {}, fallback = 'Event Organiser request failed') {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: authHeaders(options.headers || {}),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.message || fallback);
    error.status = response.status;
    error.data = data;
    throw error;
  }
  return data;
}

const json = (method, body) => ({ method, body: JSON.stringify(body) });

export const eventOrganiserApi = {
  getCategories: () => request('/api/event-organiser/categories', {}, 'Unable to load event categories'),
  getVenues: (params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '' && value !== 'all') query.set(key, String(value));
    });
    return request(`/api/event-organiser/venues${query.size ? `?${query}` : ''}`, {}, 'Unable to load venues');
  },
  getVenue: (slug) => request(`/api/event-organiser/venues/${encodeURIComponent(slug)}`, {}, 'Venue not found'),
  getAvailability: (venueId, from, to, timeSlot) => {
    const query = new URLSearchParams({ from, to, timeSlot });
    return request(`/api/event-organiser/venues/${encodeURIComponent(venueId)}/availability?${query}`, {}, 'Unable to load venue availability');
  },
  quote: (payload) => request('/api/event-organiser/quotes', json('POST', payload), 'Unable to calculate booking quote'),
  createBooking: (payload) => request('/api/event-organiser/bookings', json('POST', payload), 'Unable to submit booking request'),
  getMyBookings: () => request('/api/event-organiser/bookings/mine', {}, 'Sign in to view your bookings'),
  cancelBooking: (id, reason = 'Cancelled by customer') => request(`/api/event-organiser/bookings/${encodeURIComponent(id)}/cancel`, json('PATCH', { reason }), 'Unable to cancel booking'),
  rescheduleBooking: (id, eventDate, timeSlot) => request(`/api/event-organiser/bookings/${encodeURIComponent(id)}/reschedule`, json('POST', { eventDate, timeSlot }), 'Unable to reschedule booking'),
  createEnquiry: (payload) => request('/api/event-organiser/enquiries', json('POST', payload), 'Unable to send enquiry'),
  getAdminBookings: () => request('/api/event-organiser/admin/bookings', {}, 'Unable to load organizer bookings'),
  getAdminEnquiries: () => request('/api/event-organiser/admin/enquiries', {}, 'Unable to load enquiries'),
  updateBooking: (id, changes) => request(`/api/event-organiser/organizer/bookings/${encodeURIComponent(id)}`, json('PATCH', changes), 'Unable to update booking'),
  updateEnquiry: (id, changes) => request(`/api/event-organiser/admin/enquiries/${encodeURIComponent(id)}`, json('PATCH', changes), 'Unable to update enquiry'),
  createCategory: (payload) => request('/api/event-organiser/admin/categories', json('POST', payload), 'Unable to create category'),
  updateCategory: (id, changes) => request(`/api/event-organiser/admin/categories/${encodeURIComponent(id)}`, json('PATCH', changes), 'Unable to update category'),
  deleteCategory: (id) => request(`/api/event-organiser/admin/categories/${encodeURIComponent(id)}`, { method: 'DELETE' }, 'Unable to delete category'),
  createVenue: (payload) => request('/api/event-organiser/organizer/venues', json('POST', payload), 'Unable to create venue'),
  updateVenue: (id, changes) => request(`/api/event-organiser/organizer/venues/${encodeURIComponent(id)}`, json('PATCH', changes), 'Unable to update venue'),
  deleteVenue: (id) => request(`/api/event-organiser/admin/venues/${encodeURIComponent(id)}`, { method: 'DELETE' }, 'Unable to delete venue'),
  createPaymentOrder: (bookingId) => request(`/api/event-organiser/bookings/${encodeURIComponent(bookingId)}/payment-order`, json('POST', {}), 'Unable to create payment order'),
  authorizeSandboxPayment: (bookingId) => request(`/api/event-organiser/bookings/${encodeURIComponent(bookingId)}/sandbox-authorize`, json('POST', {}), 'Sandbox payment failed'),
  verifyPayment: (payload) => request('/api/event-organiser/payments/verify', json('POST', payload), 'Payment verification failed'),
};

export function filterEventOrganiserVenues(venues, filters = {}) {
  const filtered = venues.filter((venue) => {
    if (filters.category && !venue.categorySlugs?.includes(filters.category)) return false;
    if (filters.subType && venue.eventTypes?.length && !venue.eventTypes.includes(filters.subType)) return false;
    if (filters.city && venue.city?.toLowerCase() !== filters.city.toLowerCase()) return false;
    if (filters.area && !venue.area?.toLowerCase().includes(filters.area.toLowerCase())) return false;
    if (filters.minCapacity && venue.capacity < Number(filters.minCapacity)) return false;
    if (filters.minBudget && venue.startingPrice < Number(filters.minBudget)) return false;
    if (filters.maxBudget && venue.startingPrice > Number(filters.maxBudget)) return false;
    if (filters.type && venue.type !== filters.type) return false;
    if (filters.ac && String(venue.ac) !== filters.ac) return false;
    if (filters.parking && String(venue.parking) !== filters.parking) return false;
    if (filters.catering && venue.catering !== filters.catering && venue.catering !== 'both') return false;
    if (filters.decoration && String(venue.decoration) !== filters.decoration) return false;
    if (filters.minRating && venue.rating < Number(filters.minRating)) return false;
    if (filters.search) {
      const haystack = `${venue.name} ${venue.area} ${venue.city} ${venue.description}`.toLowerCase();
      if (!haystack.includes(filters.search.toLowerCase())) return false;
    }
    return true;
  });
  if (filters.sort === 'price-low') filtered.sort((a, b) => a.startingPrice - b.startingPrice);
  else if (filters.sort === 'price-high') filtered.sort((a, b) => b.startingPrice - a.startingPrice);
  else if (filters.sort === 'rating') filtered.sort((a, b) => b.rating - a.rating);
  else filtered.sort((a, b) => b.popularity - a.popularity);
  return filtered;
}

export function getVenueAvailability(venueId, bookings, date, timeSlot) {
  return !bookings.some((booking) => booking.venueId === venueId && booking.eventDate === date &&
    (!timeSlot || booking.timeSlot === timeSlot) && !['Cancelled', 'Rejected', 'Completed'].includes(booking.status));
}

export function getEventOrganiserPrice(venue, guestCount, addOns = []) {
  const venuePrice = venue?.packages?.[0]?.price ?? venue?.startingPrice ?? 0;
  const extrasPrice = addOns.reduce((sum, addOn) => sum + Number(addOn.price || 0), 0);
  const serviceFee = Math.round((venuePrice + extrasPrice) * 0.05);
  return { venuePrice, extrasPrice, serviceFee, total: venuePrice + extrasPrice + serviceFee, guestCount };
}
