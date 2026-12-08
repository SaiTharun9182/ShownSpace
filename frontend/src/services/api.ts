import {
  Movie,
  Theatre,
  TheatreShows,
  SeatLayout,
  CompanionHubData,
  WeatherDetails,
  RouteDetails,
  BookingRequest,
  BookingResponse,
} from '../types';
import { useAuth } from '../store/useAuth';
import type { AuthUser } from '../store/useAuth';

const API_BASE = '/api/web';
const AUTH_BASE = '/api/auth';
const NOTIFICATION_BASE = '/api/notifications';
const COMPANION_BASE = '/api/companion';

// ---------------------------------------------------------------- helpers

async function readBody(res: Response): Promise<any> {
  const text = await res.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    return { message: text };
  }
}

/** Turns the different Spring Boot error shapes into one readable message. */
function errorMessage(data: any, fallback: string): string {
  if (!data) return fallback;
  if (Array.isArray(data.message)) return data.message.join(', ');
  if (typeof data.message === 'string' && data.message.trim()) return data.message;
  if (typeof data.detail === 'string' && data.detail.trim()) return data.detail;
  if (Array.isArray(data.errors)) {
    const joined = data.errors.map((e: any) => e.defaultMessage || e.message).filter(Boolean).join(', ');
    if (joined) return joined;
  }
  return fallback;
}

/** fetch() that adds the JWT and logs the user out when the token is rejected. */
async function authFetch(url: string, init: RequestInit = {}): Promise<Response> {
  const { token, logout } = useAuth.getState();
  const headers = new Headers(init.headers);
  if (token) headers.set('Authorization', `Bearer ${token}`);
  const res = await fetch(url, { ...init, headers });
  if (res.status === 401 && token) {
    logout();
    throw new Error('Your session has expired. Please log in again.');
  }
  return res;
}

// ------------------------------------------------------------------- auth

export interface LoginResult extends AuthUser {
  token: string;
  message: string;
}

export async function loginUser(mobileNumber: string, password: string): Promise<LoginResult> {
  const res = await fetch(`${AUTH_BASE}/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mobileNumber: mobileNumber.trim(), password }),
  });
  const data = await readBody(res);
  if (!res.ok) throw new Error(errorMessage(data, 'Login failed. Please check your details.'));
  if (!data.token) throw new Error('Login response did not contain a token.');
  return data as LoginResult;
}

export async function registerUser(fullName: string, mobileNumber: string, password: string): Promise<void> {
  const res = await fetch(`${AUTH_BASE}/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fullName: fullName.trim(), mobileNumber: mobileNumber.trim(), password }),
  });
  const data = await readBody(res);
  if (!res.ok) throw new Error(errorMessage(data, 'Registration failed. Please check your details.'));
}

// ---------------------------------------------------------- notifications

export interface ServerNotification {
  id: number;
  title: string;
  message: string;
  type: string;
  read: boolean;
  createdAt: string;
}

export async function fetchNotifications(): Promise<ServerNotification[]> {
  const res = await authFetch(NOTIFICATION_BASE);
  if (!res.ok) throw new Error('Failed to load notifications');
  return res.json();
}

export async function markNotificationRead(id: number): Promise<void> {
  const res = await authFetch(`${NOTIFICATION_BASE}/${id}/read`, { method: 'PUT' });
  if (!res.ok) throw new Error('Failed to update notification');
}

// ------------------------------------------------------------ movies etc.

export async function fetchMovies(language?: string, genre?: string): Promise<Movie[]> {
  const params = new URLSearchParams();
  if (language && language !== 'All') params.append('language', language);
  if (genre && genre !== 'All') params.append('genre', genre);

  const res = await fetch(`${API_BASE}/movies?${params.toString()}`);
  if (!res.ok) throw new Error('Failed to fetch movies');
  return res.json();
}

export async function fetchMovieById(id: number): Promise<Movie> {
  const res = await fetch(`${API_BASE}/movies/${id}`);
  if (!res.ok) throw new Error('Failed to fetch movie');
  return res.json();
}

export async function fetchTheatresAndShows(movieId: number, date?: string, city?: string): Promise<TheatreShows[]> {
  const params = new URLSearchParams();
  if (date) params.append('date', date);
  if (city && city !== 'All') params.append('city', city);

  const res = await fetch(`${API_BASE}/movies/${movieId}/theatres?${params.toString()}`);
  if (!res.ok) throw new Error('Failed to fetch theatre shows');
  return res.json();
}

export async function fetchTheatres(city?: string): Promise<Theatre[]> {
  const params = new URLSearchParams();
  if (city && city !== 'All') params.append('city', city);

  const res = await fetch(`${API_BASE}/theatres?${params.toString()}`);
  if (!res.ok) throw new Error('Failed to fetch theatres');
  return res.json();
}

export async function fetchSeatLayout(showId: number): Promise<SeatLayout> {
  const res = await fetch(`${API_BASE}/shows/${showId}/seats`);
  if (!res.ok) throw new Error('Failed to fetch seat layout');
  return res.json();
}

export async function createBooking(request: BookingRequest): Promise<BookingResponse> {
  const res = await authFetch(`${API_BASE}/bookings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
  });
  if (res.status === 403) throw new Error('Please log in to book tickets.');
  const data = await readBody(res);
  if (!res.ok) throw new Error(errorMessage(data, 'Failed to complete booking'));
  return data as BookingResponse;
}

export async function fetchCompanionHub(
  theatreId: number,
  originLat?: number,
  originLon?: number,
  travelMode: string = 'driving',
  showTime: string = '19:30'
): Promise<CompanionHubData> {
  const params = new URLSearchParams();
  params.append('theatreId', theatreId.toString());
  if (originLat !== undefined) params.append('originLat', originLat.toString());
  if (originLon !== undefined) params.append('originLon', originLon.toString());
  params.append('travelMode', travelMode);
  params.append('showTime', showTime);

  let res: Response;
  try {
    res = await fetch(`${COMPANION_BASE}/hub?${params.toString()}`);
  } catch {
    throw new Error('Cannot reach the server. Check that the backend is running.');
  }
  if (!res.ok) {
    const body = await readBody(res);
    throw new Error(errorMessage(body, `Travel & weather data is unavailable (HTTP ${res.status}).`));
  }
  return res.json();
}

export async function fetchTheatreWeather(theatreId: number, showTime: string = '19:30'): Promise<WeatherDetails> {
  const params = new URLSearchParams();
  params.append('showTime', showTime);
  const res = await fetch(`${COMPANION_BASE}/theatres/${theatreId}/weather?${params.toString()}`);
  if (!res.ok) throw new Error('Failed to fetch theatre weather');
  return res.json();
}

export async function fetchTheatreRoute(
  theatreId: number,
  originLat: number,
  originLon: number,
  travelMode: string = 'driving'
): Promise<RouteDetails> {
  const params = new URLSearchParams();
  params.append('originLat', originLat.toString());
  params.append('originLon', originLon.toString());
  params.append('travelMode', travelMode);

  const res = await fetch(`${COMPANION_BASE}/theatres/${theatreId}/route?${params.toString()}`);
  if (!res.ok) throw new Error('Failed to fetch theatre route');
  return res.json();
}


// ------------------------------------------------------------ my bookings

export interface MyBooking {
  bookingId: number;
  bookingReference: string;
  movieTitle: string;
  showDate: string;
  startTime: string;
  totalSeats: number;
  totalAmount: number;
  status: string;
  createdAt: string;
  cancellationAllowed: boolean;
  seats?: string[] | string;
  // added by the backend update (optional so older servers still work)
  showId?: number;
  theatreName?: string;
  theatreId?: number;
  theatreCity?: string;
  theatreAddress?: string;
  theatreLatitude?: number | null;
  theatreLongitude?: number | null;
  screenName?: string;
  durationMinutes?: number;
}

const BOOKINGS_BASE = '/api/bookings';

export async function fetchMyBookings(): Promise<MyBooking[]> {
  const res = await authFetch(`${BOOKINGS_BASE}/my-bookings`);
  const data = await readBody(res);
  if (!res.ok) throw new Error(errorMessage(data, 'Failed to load your bookings'));
  return data as MyBooking[];
}

export async function cancelMyBooking(reference: string): Promise<{ message: string; refundMessage?: string }> {
  const res = await authFetch(`${BOOKINGS_BASE}/${encodeURIComponent(reference)}/cancel`, { method: 'PUT' });
  const data = await readBody(res);
  if (!res.ok) throw new Error(errorMessage(data, 'Could not cancel this booking'));
  return data;
}

export interface TicketData {
  bookingReference: string;
  movieTitle: string;
  showDate: string;
  startTime: string;
  totalAmount: number;
  status: string;
  qrCodeBase64?: string;
}

export async function fetchTicket(reference: string): Promise<TicketData> {
  const res = await authFetch(`${BOOKINGS_BASE}/${encodeURIComponent(reference)}/ticket`);
  const data = await readBody(res);
  if (!res.ok) throw new Error(errorMessage(data, 'Could not load the ticket'));
  return data as TicketData;
}

// ---------------------------------------------------------------- account

export interface Profile {
  id: number;
  fullName: string;
  mobileNumber: string;
  role: string;
}

export async function fetchProfile(): Promise<Profile> {
  const res = await authFetch('/api/users/me');
  const data = await readBody(res);
  if (!res.ok) throw new Error(errorMessage(data, 'Could not load your profile'));
  return data as Profile;
}

export async function updateProfile(fullName: string): Promise<Profile> {
  const res = await authFetch('/api/users/me', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fullName: fullName.trim() }),
  });
  const data = await readBody(res);
  if (!res.ok) throw new Error(errorMessage(data, 'Could not update your profile'));
  return data as Profile;
}

export async function changePassword(currentPassword: string, newPassword: string): Promise<string> {
  const res = await authFetch('/api/users/me/password', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ currentPassword, newPassword }),
  });
  const data = await readBody(res);
  if (!res.ok) throw new Error(errorMessage(data, 'Could not change your password'));
  return data.message || 'Password changed successfully';
}

// -------------------------------------------------------- forgot password

async function postAuth(path: string, body: unknown, fallback: string): Promise<any> {
  const res = await fetch(`${AUTH_BASE}/${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await readBody(res);
  if (!res.ok) throw new Error(errorMessage(data, fallback));
  return data;
}

export const requestOtp = (mobileNumber: string) =>
  postAuth('forgot-password', { mobileNumber: mobileNumber.trim() }, 'Could not send the OTP');

export const verifyOtp = (mobileNumber: string, otp: string) =>
  postAuth('verify-otp', { mobileNumber: mobileNumber.trim(), otp: otp.trim() }, 'Could not verify the OTP');

export const resetPassword = (resetToken: string, newPassword: string) =>
  postAuth('reset-password', { resetToken, newPassword }, 'Could not reset the password');


// --------------------------------------------- seat hold, payment, coupons

export interface HoldResult {
  holdExpiresAt: string;
  showSeatIds: number[];
}

export async function holdSeats(showId: number, showSeatIds: number[]): Promise<HoldResult> {
  const res = await authFetch(`/api/shows/${showId}/seats/hold`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ showSeatIds }),
  });
  const data = await readBody(res);
  if (!res.ok) throw new Error(errorMessage(data, 'Could not hold these seats'));
  return data as HoldResult;
}

export type PaymentMethodCode = 'UPI' | 'CREDIT_CARD' | 'DEBIT_CARD' | 'NET_BANKING' | 'DIGITAL_WALLET';

export interface PaymentResult {
  message: string;
  bookingReference: string;
  paymentMethod: string;
  totalAmount: number;
  status: string;
  transactionReference: string;
}

export async function payBooking(bookingReference: string, method: PaymentMethodCode): Promise<PaymentResult> {
  const res = await authFetch(
    `/api/payments/demo/${encodeURIComponent(bookingReference)}/confirm?method=${encodeURIComponent(method)}`,
    { method: 'POST' }
  );
  const data = await readBody(res);
  if (!res.ok) throw new Error(errorMessage(data, 'Payment failed. Please try again.'));
  return data as PaymentResult;
}

export interface CouponQuote {
  originalAmount: number;
  discountAmount: number;
  finalAmount: number;
}

export async function quoteCoupon(code: string, amount: number): Promise<CouponQuote> {
  const res = await authFetch(
    `/api/coupons/calculate?code=${encodeURIComponent(code.trim())}&amount=${encodeURIComponent(amount)}`
  );
  const data = await readBody(res);
  if (!res.ok) throw new Error(errorMessage(data, 'This coupon cannot be applied'));
  return data as CouponQuote;
}

export interface CouponInfo {
  id: number;
  code: string;
  description: string;
  discountPercent: number;
  minimumAmount: number;
}

export async function fetchCoupons(): Promise<CouponInfo[]> {
  const res = await fetch('/api/coupons');
  if (!res.ok) return [];
  return res.json();
}

// ===================================================================
// Extra modules: watchlist, alerts, group bookings, intervals,
// in-theatre navigation, payment history, notifications, admin
// ===================================================================

async function jsonCall<T = any>(url: string, method = 'GET', body?: unknown, fallback = 'Request failed'): Promise<T> {
  const res = await authFetch(url, {
    method,
    headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const data = await readBody(res);
  if (!res.ok) throw new Error(errorMessage(data, fallback));
  return data as T;
}

export const fetchUnreadCount = async (): Promise<number> =>
  Number((await jsonCall(`${NOTIFICATION_BASE}/unread-count`)).unreadCount ?? 0);

// ---- watchlist
export interface WatchItem { id: number; customerMobile: string; movieId: number; addedAt: string }
export const fetchWatchlist = (mobile: string) => jsonCall<WatchItem[]>(`/api/watchlist/${encodeURIComponent(mobile)}`, 'GET', undefined, 'Could not load your watchlist');
export const addToWatchlist = (mobile: string, movieId: number) => jsonCall<WatchItem>(`/api/watchlist/${encodeURIComponent(mobile)}/${movieId}`, 'POST', undefined, 'Could not add to watchlist');
export const removeFromWatchlist = (mobile: string, movieId: number) => jsonCall(`/api/watchlist/${encodeURIComponent(mobile)}/${movieId}`, 'DELETE', undefined, 'Could not remove from watchlist');

// ---- "notify me" alerts
export interface AlertItem { id: number; customerMobile: string; movieId: number; active: boolean; createdAt: string; notifiedAt?: string | null }
export const fetchAlerts = (mobile: string) => jsonCall<AlertItem[]>(`/api/advance-booking-alerts/${encodeURIComponent(mobile)}`, 'GET', undefined, 'Could not load your alerts');
export const subscribeAlert = (mobile: string, movieId: number) => jsonCall<AlertItem>(`/api/advance-booking-alerts/${encodeURIComponent(mobile)}/${movieId}`, 'POST', undefined, 'Could not create the alert');
export const unsubscribeAlert = (mobile: string, movieId: number) => jsonCall(`/api/advance-booking-alerts/${encodeURIComponent(mobile)}/${movieId}`, 'DELETE', undefined, 'Could not remove the alert');

// ---- group bookings
export interface GroupBookingItem {
  id: number; requestReference: string; showId: number; customerMobile: string;
  groupSize: number; specialRequirements?: string | null; status: string; createdAt: string;
}
export const createGroupBooking = (r: { showId: number; customerMobile: string; groupSize: number; specialRequirements?: string }) =>
  jsonCall<GroupBookingItem>('/api/group-bookings', 'POST', r, 'Could not send the group request');
export const fetchMyGroupBookings = (mobile: string) =>
  jsonCall<GroupBookingItem[]>(`/api/group-bookings/customer/${encodeURIComponent(mobile)}`, 'GET', undefined, 'Could not load group requests');
export const updateGroupStatus = (reference: string, status: 'APPROVED' | 'REJECTED' | 'CANCELLED') =>
  jsonCall<GroupBookingItem>(`/api/group-bookings/${encodeURIComponent(reference)}/status`, 'PATCH', { status }, 'Could not update the request');

// ---- interval (intermission)
export interface IntervalInfo { id: number; showId: number; intervalStartMinute: number; intervalDurationMinutes: number; enabled: boolean }
export async function fetchInterval(showId: number): Promise<IntervalInfo | null> {
  try {
    const res = await fetch(`/api/interval-schedules/show/${showId}`, {
      headers: { Authorization: `Bearer ${useAuth.getState().token ?? ''}` },
    });
    if (!res.ok) return null;
    const data = await readBody(res);
    return data && data.showId ? (data as IntervalInfo) : null;
  } catch {
    return null;
  }
}
export const configureInterval = (r: { showId: number; intervalStartMinute: number; intervalDurationMinutes: number }) =>
  jsonCall<IntervalInfo>('/api/interval-schedules', 'POST', r, 'Could not save the interval');
export const setIntervalEnabled = (showId: number, enabled: boolean) =>
  jsonCall<IntervalInfo>(`/api/interval-schedules/show/${showId}/enabled?enabled=${enabled}`, 'PATCH', undefined, 'Could not update the interval');

// ---- in-theatre navigation
export interface NavNode { id: number; name: string; nodeType: string; description?: string; xCoordinate?: number; yCoordinate?: number; [k: string]: any }
export interface NavPath { id: number; distance: number; accessible: boolean; description?: string; [k: string]: any }
export const fetchNavLocations = (theatreId: number) => jsonCall<NavNode[]>(`/api/navigation/theatres/${theatreId}/locations`, 'GET', undefined, 'Could not load theatre map');
export const fetchNavPaths = (theatreId: number, accessibleOnly: boolean) =>
  jsonCall<NavPath[]>(`/api/navigation/theatres/${theatreId}/paths${accessibleOnly ? '/accessible' : ''}`, 'GET', undefined, 'Could not load walking paths');

// ---- payment history
export interface PaymentHistoryItem {
  paymentId: number; bookingReference: string; amount: number; paymentMethod: string;
  paymentStatus: string; transactionReference?: string; paymentTime?: string;
}
export const fetchPaymentHistory = () => jsonCall<PaymentHistoryItem[]>('/api/payments/history', 'GET', undefined, 'Could not load payment history');

// ---- admin
export const adminGet = <T = any>(path: string) => jsonCall<T>(`/api/admin/${path}`, 'GET', undefined, 'Could not load data');
export const adminSend = <T = any>(method: 'POST' | 'PUT' | 'DELETE' | 'PATCH', url: string, body?: unknown) =>
  jsonCall<T>(url, method, body, 'The change could not be saved');
export const staffCheckInMovie = (reference: string) => jsonCall(`/api/bookings/${encodeURIComponent(reference)}/check-in`, 'POST', undefined, 'Check-in failed');
export const deactivateCoupon = (id: number) => jsonCall(`/api/coupons/${id}/deactivate`, 'PATCH', undefined, 'Could not deactivate the coupon');

export const apiGet = <T = any>(url: string) => jsonCall<T>(url, 'GET', undefined, 'Could not load data');

/** Finds the real theatre record (with its database id and coordinates) for a booking. */
export async function resolveTheatre(hint: { id?: number; name?: string }): Promise<Theatre> {
  const all = await fetchTheatres();
  const byId = hint.id !== undefined ? all.find((t) => t.id === hint.id) : undefined;
  const byName = hint.name ? all.find((t) => t.name.trim().toLowerCase() === hint.name!.trim().toLowerCase()) : undefined;
  const found = byId ?? byName;
  if (!found) throw new Error('Could not find this theatre. Please try again later.');
  return found;
}
