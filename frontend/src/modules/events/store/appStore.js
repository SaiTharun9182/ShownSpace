import { create } from 'zustand';

// Safely get item from localStorage
const getLocalStorage = (key, fallback) => {
  if (typeof window === 'undefined') return fallback;
  try {
    const val = localStorage.getItem(key);
    return val ? JSON.parse(val) : fallback;
  } catch (err) {
    return fallback;
  }
};

// Safely set item in localStorage
const setLocalStorage = (key, val) => {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch (err) {}
};

// Safely get item from sessionStorage
const getSessionStorage = (key, fallback) => {
  if (typeof window === 'undefined') return fallback;
  try {
    const val = sessionStorage.getItem(key);
    return val ? JSON.parse(val) : fallback;
  } catch (err) {
    return fallback;
  }
};

// Safely set item in sessionStorage
const setSessionStorage = (key, val) => {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.setItem(key, JSON.stringify(val));
  } catch (err) {}
};

export const getNightlifePartyModeUserKey = (authUser, demoUser) => {
  if (authUser?.id) return `account:${authUser.id}`;
  if (authUser?.mobileNumber) return `account:${authUser.mobileNumber}`;
  if (demoUser?.email) return `demo:${demoUser.email.toLowerCase()}`;
  return 'guest';
};

export const useAppStore = create((set, get) => ({
  // City state
  selectedCity: getLocalStorage('ziniworld_city', getLocalStorage('cineplus_city', 'Hyderabad')),
  setSelectedCity: (city) => {
    setLocalStorage('ziniworld_city', city);
    set({ selectedCity: city });
  },

  // Wishlist state
  wishlist: getLocalStorage('ziniworld_wishlist', getLocalStorage('cineplus_wishlist', ['evt-hyd-01'])),
  toggleWishlist: (eventId, eventTitle) => {
    const current = get().wishlist;
    const exists = current.includes(eventId);
    const updated = exists ? current.filter((id) => id !== eventId) : [...current, eventId];
    setLocalStorage('ziniworld_wishlist', updated);
    set({ wishlist: updated });

    // Trigger toast notification
    if (exists) {
      get().addToast({
        id: `wishlist-remove-${Date.now()}`,
        title: 'Removed from Saved',
        message: eventTitle ? `"${eventTitle}" was removed from your saved list.` : 'Event removed from saved list.',
        type: 'info',
        action: {
          label: 'Undo',
          onClick: () => get().toggleWishlist(eventId, eventTitle)
        }
      });
    } else {
      get().addToast({
        id: `wishlist-add-${Date.now()}`,
        title: 'Saved to Wishlist',
        message: eventTitle ? `"${eventTitle}" added to your interested list.` : 'Event saved to wishlist.',
        type: 'success',
        action: {
          label: 'Undo',
          onClick: () => get().toggleWishlist(eventId, eventTitle)
        }
      });
    }
  },
  isWishlisted: (eventId) => get().wishlist.includes(eventId),

  // Recently viewed events
  recentlyViewed: getLocalStorage('ziniworld_recent_events', getLocalStorage('cineplus_recent_events', [])),
  addRecentlyViewed: (event) => {
    if (!event || !event.id) return;
    const current = get().recentlyViewed.filter((e) => e.id !== event.id);
    const updated = [
      {
        id: event.id,
        slug: event.slug,
        title: event.title,
        posterUrl: event.posterUrl,
        category: event.category?.name || 'Event',
        startingPrice: event.startingPrice,
        city: event.city,
        dateTime: event.dateTime,
        viewedAt: Date.now()
      },
      ...current
    ].slice(0, 8); // Keep up to 8
    setLocalStorage('ziniworld_recent_events', updated);
    set({ recentlyViewed: updated });
  },
  clearRecentlyViewed: () => {
    setLocalStorage('ziniworld_recent_events', []);
    set({ recentlyViewed: [] });
  },

  // View mode (grid vs list)
  viewMode: getLocalStorage('ziniworld_view_mode', getLocalStorage('cineplus_view_mode', 'grid')),
  setViewMode: (mode) => {
    setLocalStorage('ziniworld_view_mode', mode);
    set({ viewMode: mode });
  },

  nightlifePartyModes: getLocalStorage('ziniworld_nightlife_party_modes', {}),
  setNightlifePartyMode: (userKey, enabled) => {
    const updated = { ...get().nightlifePartyModes, [userKey]: Boolean(enabled) };
    setLocalStorage('ziniworld_nightlife_party_modes', updated);
    set({ nightlifePartyModes: updated });
  },

  // Left Ad Rail collapsed state
  isAdRailCollapsed: getLocalStorage('ziniworld_adrail_collapsed', getLocalStorage('cineplus_adrail_collapsed', false)),
  toggleAdRail: () => {
    const next = !get().isAdRailCollapsed;
    setLocalStorage('ziniworld_adrail_collapsed', next);
    set({ isAdRailCollapsed: next });
  },

  // Hidden ads (sessionStorage persisted per session requirement)
  hiddenAdIds: getSessionStorage('ziniworld_hidden_ads', getSessionStorage('cineplus_hidden_ads', [])),
  hideAd: (adId) => {
    const current = get().hiddenAdIds;
    if (!current.includes(adId)) {
      const updated = [...current, adId];
      setSessionStorage('ziniworld_hidden_ads', updated);
      set({ hiddenAdIds: updated });
      get().addToast({
        title: 'Ad Hidden',
        message: 'This sponsored placement is hidden for your current browsing session.',
        type: 'neutral'
      });
    }
  },
  isAdHidden: (adId) => get().hiddenAdIds.includes(adId),

  // Sponsor preview modal
  activeSponsorModalAd: null,
  openSponsorModal: (ad) => set({ activeSponsorModalAd: ad }),
  closeSponsorModal: () => set({ activeSponsorModalAd: null }),

  // Quick view event modal
  quickViewEvent: null,
  openQuickView: (event) => set({ quickViewEvent: event }),
  closeQuickView: () => set({ quickViewEvent: null }),

  // Command palette (Ctrl/Cmd + K)
  isCommandPaletteOpen: false,
  setCommandPaletteOpen: (isOpen) => set({ isCommandPaletteOpen: isOpen }),
  toggleCommandPalette: () => set((state) => ({ isCommandPaletteOpen: !state.isCommandPaletteOpen })),

  // Toast notification system
  toasts: [],
  addToast: ({ id = `toast-${Date.now()}-${Math.random()}`, title, message, type = 'info', action = null, duration = 4000 }) => {
    const newToast = { id, title, message, type, action, duration };
    set((state) => ({
      toasts: [...state.toasts.filter((t) => t.id !== id), newToast]
    }));

    if (duration > 0) {
      setTimeout(() => {
        get().removeToast(id);
      }, duration);
    }
  },
  removeToast: (id) => {
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id)
    }));
  },

  // Simulated Booking state (shared between ticket selection and checkout)
  booking: {
    event: null,
    selectedDate: null,
    ticketTier: null,
    quantity: 1,
    subtotal: 0,
    serviceFee: 0,
    gst: 0,
    grandTotal: 0,
    attendee: {
      fullName: '',
      email: '',
      phone: '',
      city: 'Hyderabad',
      notes: ''
    },
    paymentMethod: 'upi-demo',
    isConfirmed: false,
    bookingReference: null,
    timerSecondsLeft: 600 // 10-minute hold timer
  },
  updateBooking: (partial) => {
    set((state) => ({
      booking: { ...state.booking, ...partial }
    }));
  },
  resetBooking: () => {
    set({
      booking: {
        event: null,
        selectedDate: null,
        ticketTier: null,
        quantity: 1,
        subtotal: 0,
        serviceFee: 0,
        gst: 0,
        grandTotal: 0,
        attendee: {
          fullName: '',
          email: '',
          phone: '',
          city: 'Hyderabad',
          notes: ''
        },
        paymentMethod: 'upi-demo',
        isConfirmed: false,
        bookingReference: null,
        timerSecondsLeft: 600
      }
    });
  },

  // Demo user authentication (synced with real JWT session when signed in)
  authUser: getLocalStorage('ziniworld_auth_user', null),
  setAuthUser: (user) => {
    if (user && user.token) {
      try { localStorage.setItem('ziniworld_jwt_token', user.token); } catch {}
      setLocalStorage('ziniworld_auth_user', user);
      set((state) => ({
        authUser: user,
        demoUser: {
          ...state.demoUser,
          name: user.fullName || state.demoUser.name,
          email: user.email || state.demoUser.email,
          mobileNumber: user.mobileNumber,
          role: user.role,
          isSignedIn: true
        }
      }));
    }
  },
  logoutAuthUser: () => {
    try { localStorage.removeItem('ziniworld_jwt_token'); } catch {}
    setLocalStorage('ziniworld_auth_user', null);
    set((state) => ({
      authUser: null,
      demoUser: { ...state.demoUser, isSignedIn: false }
    }));
  },

  demoUser: (() => {
    const saved = getLocalStorage('ziniworld_auth_user', null);
    return {
      name: saved?.fullName || 'Veera Reddy',
      email: saved?.email || 'veera.reddy@ziniworld.demo',
      mobileNumber: saved?.mobileNumber || '9876543210',
      role: saved?.role || 'CUSTOMER',
      avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80',
      isSignedIn: Boolean(saved?.token)
    };
  })(),
  demoAuthModalOpen: false,
  setDemoAuthModalOpen: (open) => set({ demoAuthModalOpen: open }),
  toggleDemoAuth: () => {
    set((state) => ({
      demoUser: state.demoUser.isSignedIn
        ? { ...state.demoUser, isSignedIn: false }
        : { ...state.demoUser, isSignedIn: true }
    }));
  },

  // Parties & Nightlife booking session state
  nightlifeBooking: {
    venue: null,
    event: null,
    ticketTier: null,
    ticketQuantity: 0,
    tableCategory: null,
    tableQuantity: 0,
    guestCount: 1,
    hold: null,
    quote: null,
    attendee: null,
    confirmedBooking: null
  },
  updateNightlifeBooking: (partial) => {
    set((state) => ({
      nightlifeBooking: { ...state.nightlifeBooking, ...partial }
    }));
  },
  resetNightlifeBooking: () => {
    set({
      nightlifeBooking: {
        venue: null,
        event: null,
        ticketTier: null,
        ticketQuantity: 0,
        tableCategory: null,
        tableQuantity: 0,
        guestCount: 1,
        hold: null,
        quote: null,
        attendee: null,
        confirmedBooking: null
      }
    });
  }
}));
