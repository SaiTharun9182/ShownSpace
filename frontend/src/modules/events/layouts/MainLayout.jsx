import React, { lazy, Suspense, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { PartyPopper } from 'lucide-react';
import { AdRail } from '../components/layout/AdRail';
import { NightlifePartyBackdrop } from '../components/nightlife/NightlifePartyBackdrop';
import { SponsorModal } from '../components/ads/SponsorModal';
import { CommandPalette } from '../components/layout/CommandPalette';
import { ToastContainer } from '../components/common/Toast';
import { BackToTop } from '../components/common/BackToTop';
import { QuickViewModal } from '../components/events/QuickViewModal';
import { CreateRoomModal } from '../components/rooms/CreateRoomModal';
import { InviteModal } from '../components/rooms/InviteModal';
import { JoinRoomModal } from '../components/rooms/JoinRoomModal';
import '../events.css';
import { getNightlifePartyModeUserKey, useAppStore } from '../store/appStore';
import { useAuth } from '../../../store/useAuth';

const NightlifeCursorEffects = lazy(() => import('../components/nightlife/NightlifeCursorEffects'));

const initialsAvatar = (name = 'Guest') => {
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase() || 'G';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><rect width="80" height="80" rx="40" fill="#172b4d"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" font-family="Arial" font-size="27" font-weight="700" fill="#f5c76b">${initials}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
};

export function MainLayout() {
  const { pathname } = useLocation();
  const user = useAuth((state) => state.user);
  const token = useAuth((state) => state.token);
  const { authUser, demoUser, nightlifePartyModes, setNightlifePartyMode } = useAppStore();
  const isNightlifeRoute =
    pathname.startsWith('/events/parties-nightlife') ||
    pathname.startsWith('/events/venues') ||
    pathname.startsWith('/events/nightlife');
  const userKey = getNightlifePartyModeUserKey(authUser, demoUser);
  const partyModeOn = nightlifePartyModes[userKey] ?? pathname === '/events/parties-nightlife';
  const isNightlifeBooking = /^\/events\/nightlife\/[^/]+\/book(?:\/|$)/.test(pathname);

  // Bridge the authenticated Tendy & Trendy Tickets account into the event module's shared store.
  useEffect(() => {
    if (!user) return;
    useAppStore.setState({
      demoUser: {
        id: `usr-${user.id}`,
        name: user.fullName || 'Tendy & Trendy Guest',
        email: user.email || '',
        phone: user.mobileNumber || '',
        avatar: initialsAvatar(user.fullName),
        isSignedIn: true,
      },
    });
    if (token) {
      useAppStore.getState().setAuthUser({
        id: user.id,
        fullName: user.fullName,
        mobileNumber: user.mobileNumber,
        email: user.email || `${user.mobileNumber}@zinewood.local`,
        role: user.role || 'USER',
        token,
      });
    }
  }, [user, token]);

  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);

  return (
    <div className={`events-scope relative isolate min-h-screen flex flex-col text-brandText ${isNightlifeRoute ? 'nightlife-theme' : ''}${partyModeOn ? ' nightlife-party-active' : ''}`}>
      {isNightlifeRoute && <NightlifePartyBackdrop active={partyModeOn} />}
      {isNightlifeRoute && partyModeOn && !isNightlifeBooking && (
        <Suspense fallback={null}><NightlifeCursorEffects active /></Suspense>
      )}
      <div className="relative z-10 flex min-h-screen flex-col">
        {isNightlifeRoute && (
          <div className="mx-auto flex w-full max-w-[1520px] justify-end px-4 pt-3 sm:px-6">
            <button
              type="button"
              onClick={() => setNightlifePartyMode(userKey, !partyModeOn)}
              aria-pressed={partyModeOn}
              className={`inline-flex min-h-10 items-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition-colors ${
                partyModeOn
                  ? 'border-fuchsia-300/50 bg-[#251833] text-fuchsia-100'
                  : 'border-border bg-gray-50 text-brandText-secondary hover:bg-gray-100'
              }`}
            >
              <PartyPopper className="h-4 w-4 text-primary" />
              Party mode {partyModeOn ? 'On' : 'Off'}
            </button>
          </div>
        )}
        <div className="flex-1 w-full max-w-[1520px] mx-auto px-4 sm:px-6 flex flex-col min-[1100px]:flex-row gap-4 min-[1100px]:gap-6 lg:gap-8 relative">
          <AdRail />
          <main className="relative z-40 flex-1 min-w-0 py-6"><Outlet /></main>
        </div>
        <SponsorModal />
        <QuickViewModal />
        <CreateRoomModal />
        <InviteModal />
        <JoinRoomModal />
        <CommandPalette />
        <ToastContainer />
        <BackToTop />
      </div>
    </div>
  );
}
