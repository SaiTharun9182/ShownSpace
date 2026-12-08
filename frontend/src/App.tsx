import { Suspense, lazy } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import HubPage from './pages/HubPage';
import MoviesPage from './pages/MoviesPage';
import BookingsPage from './pages/BookingsPage';
import AccountPage from './pages/AccountPage';
import WatchlistPage from './pages/WatchlistPage';
import NotificationsPage from './pages/NotificationsPage';
import PaymentsPage from './pages/PaymentsPage';
import GroupBookingsPage from './pages/GroupBookingsPage';
import AdminPage from './pages/AdminPage';
import { RequireAuth } from './components/auth/RequireAuth';
import { PageHeader } from './components/navbar/PageHeader';
import { SiteFooter } from './components/ui/SiteFooter';

// Events and Sports are separate modules: loaded only when opened
const SportsPage = lazy(() => import('./pages/SportsPage'));
const EventsLayout = lazy(() => import('./modules/events/layouts/MainLayout').then((m) => ({ default: m.MainLayout })));
const EventsPage = lazy(() => import('./modules/events/pages/EventsPage').then((m) => ({ default: m.EventsPage })));
const EventsCategoryPage = lazy(() => import('./modules/events/pages/CategoryPage').then((m) => ({ default: m.CategoryPage })));
const EventDetailsPage = lazy(() => import('./modules/events/pages/EventDetailsPage').then((m) => ({ default: m.EventDetailsPage })));
const TicketSelectionPage = lazy(() => import('./modules/events/pages/TicketSelectionPage').then((m) => ({ default: m.TicketSelectionPage })));
const EventsCheckoutPage = lazy(() => import('./modules/events/pages/CheckoutPage').then((m) => ({ default: m.CheckoutPage })));
const MyEventsPage = lazy(() => import('./modules/events/pages/MyEventsPage').then((m) => ({ default: m.MyEventsPage })));
const RoomDetailPage = lazy(() => import('./modules/events/pages/RoomDetailPage').then((m) => ({ default: m.RoomDetailPage })));
const PartiesNightlifePage = lazy(() => import('./modules/events/pages/PartiesNightlifePage').then((m) => ({ default: m.PartiesNightlifePage })));
const NightlifeVenueDetailsPage = lazy(() => import('./modules/events/pages/NightlifeVenueDetailsPage').then((m) => ({ default: m.NightlifeVenueDetailsPage })));
const NightlifeBookingPage = lazy(() => import('./modules/events/pages/NightlifeBookingPage').then((m) => ({ default: m.NightlifeBookingPage })));
const NightlifeManagePage = lazy(() => import('./modules/events/pages/NightlifeManagePage').then((m) => ({ default: m.NightlifeManagePage })));
const StaffCheckInPage = lazy(() => import('./modules/events/pages/StaffCheckInPage').then((m) => ({ default: m.StaffCheckInPage })));
const EventOrganiserRouteShell = lazy(() => import('./modules/events/pages/event-organiser/EventOrganiserRouteShell').then((m) => ({ default: m.EventOrganiserRouteShell })));
const EventOrganiserHomePage = lazy(() => import('./modules/events/pages/event-organiser/EventOrganiserHomePage').then((m) => ({ default: m.EventOrganiserHomePage })));
const EventOrganiserListingPage = lazy(() => import('./modules/events/pages/event-organiser/EventOrganiserListingPage').then((m) => ({ default: m.EventOrganiserListingPage })));
const EventOrganiserVenuePage = lazy(() => import('./modules/events/pages/event-organiser/EventOrganiserVenuePage').then((m) => ({ default: m.EventOrganiserVenuePage })));
const EventOrganiserBookingPage = lazy(() => import('./modules/events/pages/event-organiser/EventOrganiserBookingPage').then((m) => ({ default: m.EventOrganiserBookingPage })));
const EventOrganiserMyBookingsPage = lazy(() => import('./modules/events/pages/event-organiser/EventOrganiserMyBookingsPage').then((m) => ({ default: m.EventOrganiserMyBookingsPage })));
const EventOrganiserAdminPage = lazy(() => import('./modules/events/pages/event-organiser/EventOrganiserAdminPage').then((m) => ({ default: m.EventOrganiserAdminPage })));

const Loading = () => (
  <div className="flex min-h-screen items-center justify-center bg-background text-slate-400 text-sm">Loading…</div>
);

export function App() {
  const { pathname } = useLocation();
  const showPageHeader = !['/', '/login', '/register'].includes(pathname);

  return (
    <div className="flex min-h-screen flex-col">
      {showPageHeader && <PageHeader />}
      <div className="flex-1">
        <Suspense fallback={<Loading />}>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/home" element={<RequireAuth><HubPage /></RequireAuth>} />
            <Route path="/movies" element={<RequireAuth><MoviesPage /></RequireAuth>} />
            <Route path="/bookings" element={<RequireAuth><BookingsPage /></RequireAuth>} />
            <Route path="/account" element={<RequireAuth><AccountPage /></RequireAuth>} />
            <Route path="/watchlist" element={<RequireAuth><WatchlistPage /></RequireAuth>} />
            <Route path="/notifications" element={<RequireAuth><NotificationsPage /></RequireAuth>} />
            <Route path="/payments" element={<RequireAuth><PaymentsPage /></RequireAuth>} />
            <Route path="/group-bookings" element={<RequireAuth><GroupBookingsPage /></RequireAuth>} />
            <Route path="/admin" element={<RequireAuth><AdminPage /></RequireAuth>} />
            <Route path="/my-events" element={<RequireAuth><Navigate to="/bookings?tab=events" replace /></RequireAuth>} />

            {/* Events tickets module (light theme, own layout) */}
            <Route path="/events" element={<RequireAuth><EventsLayout /></RequireAuth>}>
              <Route index element={<EventsPage />} />
              <Route path="parties-nightlife" element={<PartiesNightlifePage />} />
              <Route path="venues/:slug" element={<NightlifeVenueDetailsPage />} />
              <Route path="nightlife/manage" element={<NightlifeManagePage />} />
              <Route path="nightlife/staff-checkin" element={<StaffCheckInPage />} />
              <Route path="nightlife/:eventSlug/book" element={<NightlifeBookingPage />} />
              <Route path="squad-booking/:roomId" element={<RoomDetailPage />} />
              <Route path="shared-booking/:roomId" element={<RoomDetailPage />} />
              <Route path="shared-booking" element={<Navigate to="/events" replace />} />
              <Route path="category/:slug" element={<EventsCategoryPage />} />
              <Route path="checkout" element={<EventsCheckoutPage />} />
              <Route path="my-events" element={<MyEventsPage />} />
              <Route path=":slug" element={<EventDetailsPage />} />
              <Route path=":slug/tickets" element={<TicketSelectionPage />} />
            </Route>

            {/* Event Organiser venue discovery and booking module */}
            <Route path="/event-organiser" element={<RequireAuth><EventsLayout /></RequireAuth>}>
              <Route element={<EventOrganiserRouteShell />}>
                <Route index element={<EventOrganiserHomePage />} />
                <Route path="category/:categorySlug" element={<EventOrganiserListingPage />} />
                <Route path="venues/:venueSlug" element={<EventOrganiserVenuePage />} />
                <Route path="book/:venueSlug" element={<EventOrganiserBookingPage />} />
                <Route path="my-bookings" element={<EventOrganiserMyBookingsPage />} />
                <Route path="admin" element={<EventOrganiserAdminPage />} />
              </Route>
            </Route>

            {/* Sports tickets module */}
            <Route path="/sports" element={<RequireAuth><SportsPage /></RequireAuth>} />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </div>
      <SiteFooter />
    </div>
  );
}

export default App;
