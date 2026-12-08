import { create } from 'zustand';
import {
  EVENT_ORGANISER_CATEGORIES,
  EVENT_ORGANISER_HIDDEN_CATEGORY_SLUGS,
  EVENT_ORGANISER_SPACE_CATEGORY_SLUGS,
  EVENT_ORGANISER_VENUES
} from '../data/eventOrganiser';
import { eventOrganiserApi } from '../services/eventOrganiserService';

const spaceCategorySlugs = new Set(EVENT_ORGANISER_SPACE_CATEGORY_SLUGS);
const hiddenCategorySlugs = new Set(EVENT_ORGANISER_HIDDEN_CATEGORY_SLUGS);
const spaceCategories = EVENT_ORGANISER_CATEGORIES.filter((category) => spaceCategorySlugs.has(category.slug));
const spaceVenues = EVENT_ORGANISER_VENUES.filter((venue) => venue.categorySlugs.some((slug) => spaceCategorySlugs.has(slug)));
const socialCategory = spaceCategories.find((category) => category.slug === 'social-other-events');
const categorySlugById = Object.fromEntries(EVENT_ORGANISER_CATEGORIES.map((category) => [category.id, category.slug]));
const categoryTypesBySlug = Object.fromEntries(EVENT_ORGANISER_CATEGORIES.map((category) => [category.slug, category.subTypes || []]));

const normalizeVenueCategories = (venue) => {
  const sourceCategorySlugs = new Set((venue.categorySlugs || []).map((slug) => categorySlugById[slug] || slug));
  const categorySlugs = new Set(sourceCategorySlugs);
  if (sourceCategorySlugs.has('events-functions')) {
    categorySlugs.delete('events-functions');
    if (!sourceCategorySlugs.has('corporate-business')) categorySlugs.add('social-other-events');
  }
  if ([...sourceCategorySlugs].some((slug) => hiddenCategorySlugs.has(slug))) categorySlugs.add('social-other-events');
  const eventTypes = new Set(venue.eventTypes || []);
  sourceCategorySlugs.forEach((slug) => {
    if (slug !== 'social-other-events') {
      (categoryTypesBySlug[slug] || []).forEach((eventType) => eventTypes.add(eventType));
    }
  });
  return {
    ...venue,
    categorySlugs: [...categorySlugs],
    eventTypes: [...eventTypes]
  };
};

const mergeSpaceSamples = (catalog, samples) => {
  const existingKeys = new Set(catalog.flatMap((item) => [item.slug, item.id].filter(Boolean)));
  return [...catalog, ...samples.filter((item) => ![item.slug, item.id].some((key) => existingKeys.has(key)))];
};

const mergeSpaceCategories = (catalog) => mergeSpaceSamples(catalog, spaceCategories)
  .map((category) => category.slug === 'social-other-events'
    ? { ...category, subTypes: Array.from(new Set([...(category.subTypes || []), ...(socialCategory?.subTypes || [])])) }
    : category);

export const useEventOrganiserStore = create((set, get) => ({
  categories: EVENT_ORGANISER_CATEGORIES,
  venues: EVENT_ORGANISER_VENUES,
  bookings: [],
  enquiries: [],
  loading: false,
  error: '',
  catalogLoaded: false,
  async loadCatalog() {
    set({ loading: true, error: '' });
    try {
      const [categories, venuesResult] = await Promise.all([
        eventOrganiserApi.getCategories(),
        eventOrganiserApi.getVenues({ page: 0, size: 100 })
      ]);
      const venues = (Array.isArray(venuesResult) ? venuesResult : venuesResult.content || []).map(normalizeVenueCategories);
      const loadedCategories = Array.isArray(categories) && categories.length
        ? mergeSpaceCategories(categories)
        : EVENT_ORGANISER_CATEGORIES;
      const loadedVenues = venues.length
        ? mergeSpaceSamples(venues, spaceVenues)
        : EVENT_ORGANISER_VENUES;
      set({ categories: loadedCategories, venues: loadedVenues, catalogLoaded: true, loading: false });
      return true;
    } catch (error) {
      set({ error: error.message || 'Event Organiser API is unavailable. Showing read-only sample catalog.', loading: false });
      return false;
    }
  },
  async loadMyBookings() {
    const bookings = await eventOrganiserApi.getMyBookings();
    set({ bookings: Array.isArray(bookings) ? bookings : bookings.content || [] });
    return bookings;
  },
  async loadAdminData() {
    const [categories, venuesResult, bookings, enquiries] = await Promise.all([
      eventOrganiserApi.getCategories(), eventOrganiserApi.getVenues({ page: 0, size: 100 }),
      eventOrganiserApi.getAdminBookings(), eventOrganiserApi.getAdminEnquiries()
    ]);
    const venues = (Array.isArray(venuesResult) ? venuesResult : venuesResult.content || []).map(normalizeVenueCategories);
    set({
      categories: Array.isArray(categories) && categories.length
        ? mergeSpaceCategories(categories)
        : EVENT_ORGANISER_CATEGORIES,
      venues: venues.length ? mergeSpaceSamples(venues, spaceVenues) : EVENT_ORGANISER_VENUES,
      bookings,
      enquiries,
      error: ''
    });
  },
  async createBooking(payload) {
    const created = await eventOrganiserApi.createBooking(payload);
    set((state) => ({ bookings: [created, ...state.bookings] }));
    return created;
  },
  async createEnquiry(payload) {
    return eventOrganiserApi.createEnquiry(payload);
  },
  async cancelBooking(id, reason) {
    const updated = await eventOrganiserApi.cancelBooking(id, reason);
    set((state) => ({ bookings: state.bookings.map((item) => item.id === id ? updated : item) }));
    return updated;
  },
  async rescheduleBooking(id, eventDate, timeSlot) {
    const updated = await eventOrganiserApi.rescheduleBooking(id, eventDate, timeSlot);
    set((state) => ({ bookings: state.bookings.map((item) => item.id === id ? updated : item) }));
    return updated;
  },
  async updateBooking(id, changes) {
    const updated = await eventOrganiserApi.updateBooking(id, changes);
    set((state) => ({ bookings: state.bookings.map((item) => item.id === id ? updated : item) }));
    return updated;
  },
  async updateEnquiry(id, changes) {
    const updated = await eventOrganiserApi.updateEnquiry(id, changes);
    set((state) => ({ enquiries: state.enquiries.map((item) => item.id === id ? updated : item) }));
    return updated;
  },
  async addCategory(category) {
    const saved = await eventOrganiserApi.createCategory(category);
    set((state) => ({ categories: [...state.categories, saved] }));
    return saved;
  },
  async updateCategory(id, changes) {
    const saved = await eventOrganiserApi.updateCategory(id, changes);
    set((state) => ({ categories: state.categories.map((item) => item.id === id ? saved : item) }));
    return saved;
  },
  async removeCategory(id) {
    await eventOrganiserApi.deleteCategory(id);
    set((state) => ({ categories: state.categories.filter((item) => item.id !== id) }));
  },
  async addVenue(venue) {
    const saved = await eventOrganiserApi.createVenue(venue);
    set((state) => ({ venues: [saved, ...state.venues] }));
    return saved;
  },
  async updateVenue(id, changes) {
    const saved = await eventOrganiserApi.updateVenue(id, changes);
    set((state) => ({ venues: state.venues.map((item) => item.id === id ? saved : item) }));
    return saved;
  },
  async removeVenue(id) {
    await eventOrganiserApi.deleteVenue(id);
    set((state) => ({ venues: state.venues.filter((item) => item.id !== id) }));
  }
}));
