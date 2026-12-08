import { create } from 'zustand';
import { Movie, Theatre, Show, SeatLayout, BookingResponse, ActiveRideBooking, TrackedShow } from '../types';
import { loadTrackedShow, saveTrackedShow } from '../utils/auditoriumClock';

export interface UserLocation {
  latitude: number;
  longitude: number;
  label: string;
  isAutoDetected?: boolean;
}

export const PRESET_ORIGINS: Record<string, UserLocation[]> = {
  Mumbai: [
    { latitude: 19.0178, longitude: 72.8478, label: 'Dadar TT Circle, Mumbai' },
    { latitude: 19.0596, longitude: 72.8295, label: 'Bandra West (Linking Rd), Mumbai' },
    { latitude: 18.9220, longitude: 72.8347, label: 'Colaba / Nariman Point, Mumbai' },
    { latitude: 19.1136, longitude: 72.8697, label: 'Andheri East Hub, Mumbai' },
    { latitude: 19.1982, longitude: 72.9630, label: 'Thane Station Corridor, Thane' }
  ],
  Hyderabad: [
    { latitude: 17.4474, longitude: 78.3762, label: 'Hitec City Cyber Towers, Hyderabad' },
    { latitude: 17.4401, longitude: 78.3489, label: 'Gachibowli Financial District, Hyderabad' },
    { latitude: 17.4156, longitude: 78.4357, label: 'Banjara Hills Road No 1, Hyderabad' },
    { latitude: 17.4319, longitude: 78.4073, label: 'Jubilee Hills Check Post, Hyderabad' },
    { latitude: 17.4399, longitude: 78.4983, label: 'Secunderabad Clock Tower, Hyderabad' }
  ],
  Bengaluru: [
    { latitude: 12.9352, longitude: 77.6245, label: 'Koramangala 4th Block, Bengaluru' },
    { latitude: 12.9784, longitude: 77.6408, label: 'Indiranagar 100ft Road, Bengaluru' },
    { latitude: 12.9716, longitude: 77.5946, label: 'MG Road / Brigade Rd, Bengaluru' },
    { latitude: 12.9698, longitude: 77.7500, label: 'Whitefield ITPL, Bengaluru' }
  ]
};

interface AppState {
  // City and Location
  selectedCity: string;
  setSelectedCity: (city: string) => void;
  userLocation: UserLocation;
  setUserLocation: (loc: UserLocation) => void;
  isOriginModalOpen: boolean;
  setIsOriginModalOpen: (open: boolean) => void;

  // Movies and Showtimes
  selectedMovie: Movie | null;
  setSelectedMovie: (movie: Movie | null) => void;
  selectedDate: string;
  setSelectedDate: (date: string) => void;

  // Selected Theatre & Show for Seat Booking / Companion
  selectedTheatre: Theatre | null;
  setSelectedTheatre: (theatre: Theatre | null) => void;
  isolatedTheatreId: number | null;
  setIsolatedTheatreId: (id: number | null) => void;
  selectedShow: Show | null;
  setSelectedShow: (show: Show | null) => void;

  // Seat Selection & Cart
  seatLayout: SeatLayout | null;
  setSeatLayout: (layout: SeatLayout | null) => void;
  selectedSeats: string[];
  toggleSeatSelection: (seatNumber: string) => void;
  clearSeatSelection: () => void;

  // Companion Drawer
  companionDrawerOpen: boolean;
  setCompanionDrawerOpen: (open: boolean) => void;
  /** show details for a hub opened from My Bookings (so the seat screen is never triggered) */
  companionContext: { show: Show; fromBooking: boolean } | null;
  setCompanionContext: (ctx: { show: Show; fromBooking: boolean } | null) => void;
  travelMode: 'driving' | 'two-wheeler' | 'transit' | 'walking';
  setTravelMode: (mode: 'driving' | 'two-wheeler' | 'transit' | 'walking') => void;
  activeCompanionTab: 'overview' | 'route' | 'weather';
  setActiveCompanionTab: (tab: 'overview' | 'route' | 'weather') => void;

  // In-App Ride Booking Modal
  isRideModalOpen: boolean;
  setIsRideModalOpen: (open: boolean) => void;
  selectedRideProviderFilter: 'all' | 'uber' | 'ola' | 'rapido';
  setSelectedRideProviderFilter: (provider: 'all' | 'uber' | 'ola' | 'rapido') => void;
  activeRideBooking: ActiveRideBooking | null;
  setActiveRideBooking: (booking: ActiveRideBooking | null) => void;

  // Checkout and Confirmed Pass
  isCheckoutOpen: boolean;
  setIsCheckoutOpen: (open: boolean) => void;
  confirmedBooking: BookingResponse | null;
  setConfirmedBooking: (booking: BookingResponse | null) => void;

  // Booked show followed by the side-panel Auditorium Status time bar
  trackedShow: TrackedShow | null;
  setTrackedShow: (show: TrackedShow | null) => void;
}

export const useStore = create<AppState>((set) => ({
  // Defaults
  selectedCity: 'Hyderabad',
  setSelectedCity: (city) => {
    const presets = PRESET_ORIGINS[city] || PRESET_ORIGINS['Hyderabad'];
    set({
      selectedCity: city,
      userLocation: presets[0],
      selectedTheatre: null,
      isolatedTheatreId: null,
      selectedShow: null,
      seatLayout: null,
      selectedSeats: [],
    });
  },

  userLocation: PRESET_ORIGINS['Hyderabad'][0],
  setUserLocation: (loc) => set({ userLocation: loc }),
  isOriginModalOpen: false,
  setIsOriginModalOpen: (open) => set({ isOriginModalOpen: open }),

  selectedMovie: null,
  setSelectedMovie: (movie) => set({ selectedMovie: movie, isolatedTheatreId: null }),

  selectedDate: new Date().toISOString().split('T')[0],
  setSelectedDate: (date) => set({ selectedDate: date }),

  selectedTheatre: null,
  setSelectedTheatre: (theatre) => set({ selectedTheatre: theatre }),

  isolatedTheatreId: null,
  setIsolatedTheatreId: (id) => set({ isolatedTheatreId: id }),

  selectedShow: null,
  setSelectedShow: (show) => set({ selectedShow: show }),

  seatLayout: null,
  setSeatLayout: (layout) => set({ seatLayout: layout }),

  selectedSeats: [],
  toggleSeatSelection: (seatNumber) => set((state) => {
    const exists = state.selectedSeats.includes(seatNumber);
    if (exists) {
      return { selectedSeats: state.selectedSeats.filter(s => s !== seatNumber) };
    } else {
      if (state.selectedSeats.length >= 10) {
        alert('You can select a maximum of 10 seats per booking');
        return state;
      }
      return { selectedSeats: [...state.selectedSeats, seatNumber] };
    }
  }),
  clearSeatSelection: () => set({ selectedSeats: [] }),

  companionDrawerOpen: false,
  setCompanionDrawerOpen: (open) =>
    set((state) =>
      open
        ? { companionDrawerOpen: true }
        : {
            companionDrawerOpen: false,
            companionContext: null,
            // a hub opened from My Bookings must not leave a theatre selected on the Movies page
            selectedTheatre: state.companionContext?.fromBooking ? null : state.selectedTheatre,
          },
    ),
  companionContext: null,
  setCompanionContext: (ctx) => set({ companionContext: ctx }),

  travelMode: 'driving',
  setTravelMode: (mode) => set({ travelMode: mode }),

  activeCompanionTab: 'overview',
  setActiveCompanionTab: (tab) => set({ activeCompanionTab: tab }),

  // In-App Ride Modal
  isRideModalOpen: false,
  setIsRideModalOpen: (open) => set({ isRideModalOpen: open }),
  selectedRideProviderFilter: 'all',
  setSelectedRideProviderFilter: (provider) => set({ selectedRideProviderFilter: provider }),
  activeRideBooking: null,
  setActiveRideBooking: (booking) => set({ activeRideBooking: booking }),

  isCheckoutOpen: false,
  setIsCheckoutOpen: (open) => set({ isCheckoutOpen: open }),

  confirmedBooking: null,
  setConfirmedBooking: (booking) => set({ confirmedBooking: booking }),

  trackedShow: loadTrackedShow(),
  setTrackedShow: (show) => {
    saveTrackedShow(show);
    set({ trackedShow: show });
  },
}));

