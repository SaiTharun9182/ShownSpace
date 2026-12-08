export interface Movie {
  id: number;
  title: string;
  synopsis: string;
  posterUrl: string;
  backdropUrl: string;
  genre: string;
  certification: string;
  language: string;
  durationMinutes: number;
  rating: number;
  votesCount: number;
  releaseDate: string;
  formats: string;
  trailerUrl?: string;
}

export interface Theatre {
  id: number;
  name: string;
  city: string;
  address: string;
  latitude: number;
  longitude: number;
  amenities: string;
  cancellationAvailable: boolean;
}

export interface Show {
  id: number;
  movieId: number;
  movieTitle: string;
  theatreId: number;
  theatreName: string;
  theatreAddress: string;
  theatreLatitude: number;
  theatreLongitude: number;
  showDate: string;
  showTime: string;
  screenName: string;
  format: string;
  basePrice: number;
  totalSeats: number;
  availableSeats: number;
  statusCategory: 'AVAILABLE' | 'FILLING_FAST' | 'ALMOST_FULL';
}

export interface TheatreShows {
  theatreId: number;
  theatreName: string;
  city: string;
  address: string;
  latitude: number;
  longitude: number;
  amenities: string;
  cancellationAvailable: boolean;
  shows: Show[];
}

export interface Seat {
  id: number;
  seatNumber: string;
  rowName: string;
  seatIndex: number;
  tier: 'RECLINER' | 'PRIME' | 'CLASSIC';
  price: number;
  status: 'AVAILABLE' | 'SELECTED' | 'SOLD';
}

export interface SeatLayout {
  showId: number;
  movieTitle: string;
  moviePosterUrl?: string;
  theatreName: string;
  screenName: string;
  showDate: string;
  showTime: string;
  format: string;
  seats: Seat[];
  tierPrices: Record<string, number>;
}

export interface Point {
  latitude: number;
  longitude: number;
  label?: string;
}

export interface RouteDetails {
  distanceKm: number;
  durationMinutes: number;
  travelMode: 'driving' | 'two-wheeler' | 'transit' | 'walking';
  origin: Point;
  destination: Point;
  polyline: [number, number][]; // [lat, lon]
  trafficIndicator: 'LOW' | 'MODERATE' | 'HEAVY';
  summary: string;
  steps: string[];
}

export interface CurrentWeather {
  tempC: number;
  tempF: number;
  feelsLikeC: number;
  condition: string;
  icon: string;
  humidity: number;
  precipitationProb: number;
  windKph: number;
  uvIndex: number;
}

export interface ShowtimeWeather {
  targetTime: string;
  tempC: number;
  condition: string;
  rainProbability: number;
  smartAlertBanner: string;
}

export interface HourlyForecast {
  time: string;
  tempC: number;
  condition: string;
  icon: string;
  rainProbability: number;
}

export interface WeatherDetails {
  theatreId: number;
  theatreName: string;
  latitude: number;
  longitude: number;
  radiusKm: number;
  source: string;
  current: CurrentWeather;
  showtimeForecast: ShowtimeWeather;
  hourlyForecast: HourlyForecast[];
}

export interface CompanionHubData {
  theatre: Theatre;
  route: RouteDetails;
  /** null when the live weather service could not be reached */
  weather: WeatherDetails | null;
  fetchedAt: string;
  cached: boolean;
}

export interface BookingRequest {
  showId: number;
  seatNumbers: string[];
  customerName: string;
  customerEmail?: string;
  customerPhone?: string;
  snacksIncluded?: boolean;
  couponCode?: string;
}

export interface BookingResponse {
  theatreId?: number;
  theatreCity?: string;
  bookingId: number;
  bookingCode: string;
  showId: number;
  movieTitle: string;
  moviePosterUrl?: string;
  theatreName: string;
  theatreAddress: string;
  theatreLatitude: number;
  theatreLongitude: number;
  showDate: string;
  showTime: string;
  screenName: string;
  format: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  seatNumbers: string;
  totalAmount: number;
  convenienceFee: number;
  bookingTime: string;
  status: string;
  qrCodeData: string;
  discountAmount?: number;
  holdExpiresAt?: string;
  paymentMethod?: string;
  transactionReference?: string;
}

export interface VenueLandmark {
  id: string;
  theatreId: number;
  type: 'gate' | 'parking' | 'metro';
  name: string;
  shortLabel: string;
  description: string;
  latitude: number;
  longitude: number;
  distanceOffsetMeters: number;
  walkTimeMinutes: number;
  indoorInstructions: string;
  fareOrFee?: string;
}

export interface RideOption {
  provider: 'uber' | 'ola' | 'rapido';
  serviceName: string;
  tier: string;
  estimatedFareRange: string;
  etaMinutes: number;
}

export interface RideProviderOption {
  id: string;
  provider: 'uber' | 'ola' | 'rapido';
  providerName: string;
  serviceName: string;
  category: 'Bike' | 'Auto' | 'Economy' | 'Sedan' | 'Premium';
  tagline: string;
  estimatedFareMin: number;
  estimatedFareMax: number;
  fareFormatted: string;
  etaMinutes: number;
  availableDriversNearby: number;
  iconType: 'car' | 'bike' | 'auto';
}

export interface ActiveRideBooking {
  bookingId: string;
  provider: 'uber' | 'ola' | 'rapido';
  providerName: string;
  serviceName: string;
  category: string;
  pickupLocation: string;
  pickupLat: number;
  pickupLng: number;
  dropoffLocation: string;
  dropoffLat: number;
  dropoffLng: number;
  fare: string;
  etaMinutes: number;
  otp: string;
  driverName: string;
  driverRating: number;
  driverTrips: number;
  driverPhone: string;
  vehicleModel: string;
  vehicleColor: string;
  vehiclePlate: string;
  status: 'searching' | 'confirmed' | 'arriving' | 'in_transit' | 'completed' | 'cancelled';
  bookedAt: string;
  simulatedProgressPercent: number;
}


/** The booked show that the side-panel "Auditorium Status" time bar follows. */
export interface TrackedShow {
  bookingCode: string;
  showId: number;
  movieTitle: string;
  theatreName: string;
  screenName: string;
  showDate: string; // YYYY-MM-DD
  showTime: string; // HH:mm
  durationMinutes: number;
  intervalStartMinute: number;
  intervalDurationMinutes: number;
  seats: string;
  /** mobile number of the account that made the booking */
  owner?: string;
}
