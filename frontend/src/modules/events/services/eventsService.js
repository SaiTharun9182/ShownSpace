import { MOCK_EVENTS } from '../data/events';
import { isEventRunningToday, getDaysRemaining } from '../utils/dateTime';

const API_BASE_URL = import.meta.env.VITE_EVENTS_API_BASE_URL || '/events-api';

/**
 * Events Service Layer
 * Fetches live event data from the Spring Boot + H2 backend API,
 * with fallback to curated local data for guaranteed offline resilience.
 */
export const eventsService = {
  /**
   * Check backend connection health
   */
  async checkBackendHealth() {
    try {
      const res = await fetch(`${API_BASE_URL}/api/events?limit=1`, { method: 'GET' });
      return res.ok;
    } catch {
      return false;
    }
  },

  /**
   * Get all active events
   */
  async getAllEvents() {
    try {
      const res = await fetch(`${API_BASE_URL}/api/events`);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data) && data.length > 0) {
          return data;
        }
      }
    } catch (err) {
      console.warn('Backend unavailable, using local event store:', err.message);
    }
    return [...MOCK_EVENTS];
  },

  /**
   * Get single event by slug
   */
  async getEventBySlug(slug) {
    try {
      const res = await fetch(`${API_BASE_URL}/api/events/${encodeURIComponent(slug)}`);
      if (res.ok) {
        return await res.json();
      }
    } catch (err) {
      console.warn('Backend lookup failed for slug, falling back:', slug, err.message);
    }
    const event = MOCK_EVENTS.find((e) => e.slug === slug || e.id === slug);
    return event ? { ...event } : null;
  },

  /**
   * Get events filtered by city, category, language, date, price, format, search, and sort
   */
  async getEvents({ city, category, search, sort = 'relevance', priceRange, format, language, date } = {}) {
    const params = new URLSearchParams();
    if (city && city.toLowerCase() !== 'all') params.append('city', city);
    if (category && category.toLowerCase() !== 'all') params.append('category', category);
    if (search && search.trim()) params.append('search', search.trim());
    if (sort) params.append('sort', sort);
    if (priceRange) params.append('priceRange', priceRange);
    if (format) params.append('format', format);
    if (language && language.toLowerCase() !== 'all') params.append('language', language);
    if (date && date.toLowerCase() !== 'all') params.append('date', date);

    try {
      const res = await fetch(`${API_BASE_URL}/api/events?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) {
          return data;
        }
      }
    } catch (err) {
      console.warn('Backend query failed, applying local filter pipeline:', err.message);
    }

    // Local Fallback Pipeline
    let list = [...MOCK_EVENTS];

    if (city && city.toLowerCase() !== 'all') {
      list = list.filter((e) => e.city.toLowerCase() === city.toLowerCase());
    }

    if (category && category.toLowerCase() !== 'all') {
      list = list.filter((e) => e.category.slug.toLowerCase() === category.toLowerCase());
    }

    if (language && language.toLowerCase() !== 'all') {
      const qLang = language.toLowerCase();
      list = list.filter((e) => e.language && e.language.toLowerCase().includes(qLang));
    }

    if (date && date.toLowerCase() !== 'all') {
      const qDate = date.toLowerCase();
      if (qDate === 'today') {
        list = list.filter((e) => isEventRunningToday(e));
      } else if (qDate === 'tomorrow') {
        list = list.filter((e) => {
          const days = getDaysRemaining(e.isoDate);
          return days === 1;
        });
      } else if (qDate === 'this-weekend') {
        list = list.filter((e) => {
          const days = getDaysRemaining(e.isoDate);
          return days !== null && days >= 0 && days <= 3;
        });
      } else if (qDate === 'next-week') {
        list = list.filter((e) => {
          const days = getDaysRemaining(e.isoDate);
          return days !== null && days >= 0 && days <= 7;
        });
      }
    }

    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter((e) =>
        e.title.toLowerCase().includes(q) ||
        e.venue.toLowerCase().includes(q) ||
        e.neighborhood.toLowerCase().includes(q) ||
        e.category.name.toLowerCase().includes(q) ||
        (e.language && e.language.toLowerCase().includes(q)) ||
        (e.performers && e.performers.some((p) => p.name.toLowerCase().includes(q))) ||
        (e.tags && e.tags.some((t) => t.toLowerCase().includes(q)))
      );
    }

    if (priceRange) {
      if (priceRange === 'free') {
        list = list.filter((e) => e.isFree || e.startingPrice === 0);
      } else if (priceRange === 'under-1000') {
        list = list.filter((e) => e.startingPrice > 0 && e.startingPrice < 1000);
      } else if (priceRange === '1000-2500') {
        list = list.filter((e) => e.startingPrice >= 1000 && e.startingPrice <= 2500);
      } else if (priceRange === 'above-2500') {
        list = list.filter((e) => e.startingPrice > 2500);
      }
    }

    if (format) {
      if (format === 'outdoor') {
        list = list.filter((e) =>
          e.tags && e.tags.some((t) => ['Open Air', 'Arena Festival', 'Camping', 'Beach Party', 'Rooftop'].includes(t))
        );
      } else if (format === 'indoor') {
        list = list.filter((e) =>
          !e.tags || !e.tags.some((t) => ['Open Air', 'Arena Festival', 'Camping', 'Beach Party', 'Rooftop'].includes(t))
        );
      }
    }

    // Sorting
    if (sort === 'today-first') {
      list.sort((a, b) => {
        const aToday = isEventRunningToday(a) ? 1 : 0;
        const bToday = isEventRunningToday(b) ? 1 : 0;
        if (aToday !== bToday) return bToday - aToday;
        return new Date(a.isoDate) - new Date(b.isoDate);
      });
    } else if (sort === 'price-low') {
      list.sort((a, b) => a.startingPrice - b.startingPrice);
    } else if (sort === 'price-high') {
      list.sort((a, b) => b.startingPrice - a.startingPrice);
    } else if (sort === 'date') {
      list.sort((a, b) => new Date(a.isoDate) - new Date(b.isoDate));
    } else if (sort === 'popularity') {
      list.sort((a, b) => (b.interestedCount || 0) - (a.interestedCount || 0));
    }

    return list;
  },

  /**
   * Get featured events for hero carousel
   */
  async getFeaturedEvents() {
    try {
      const res = await fetch(`${API_BASE_URL}/api/events/featured`);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data) && data.length > 0) {
          return data;
        }
      }
    } catch (err) {
      console.warn('Backend featured query failed, using local:', err.message);
    }
    return MOCK_EVENTS.filter((e) => e.featured);
  },

  /**
   * Get related events (same category or same city, excluding current)
   */
  async getRelatedEvents(currentEventId, categorySlug, cityName) {
    try {
      const res = await fetch(
        `${API_BASE_URL}/api/events/${encodeURIComponent(currentEventId)}/related?category=${encodeURIComponent(categorySlug || '')}&city=${encodeURIComponent(cityName || '')}`
      );
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data) && data.length > 0) {
          return data;
        }
      }
    } catch (err) {
      console.warn('Backend related query failed, using local:', err.message);
    }
    return MOCK_EVENTS.filter((e) =>
      e.id !== currentEventId &&
      (e.category?.slug === categorySlug || e.city?.toLowerCase() === cityName?.toLowerCase())
    ).slice(0, 4);
  }
};
