import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Menu,
  X,
  Ticket,
  Heart,
  User,
  Search,
  Command,
  Sparkles,
  Film,
  Calendar,
  Compass,
  Bell,
  PartyPopper,
  HeartHandshake,
  ShieldCheck,
  QrCode,
  LogOut,
  Check
} from 'lucide-react';
import { CitySelector } from './CitySelector';
import { SearchBar } from './SearchBar';
import { getNightlifePartyModeUserKey, useAppStore } from '../../store/appStore';
import { Modal } from '../common/Modal';
import { authNotificationService } from '../../services/authNotificationService';

export function Header() {
  const location = useLocation();
  const {
    toggleCommandPalette,
    demoUser,
    authUser,
    setAuthUser,
    logoutAuthUser,
    demoAuthModalOpen,
    setDemoAuthModalOpen,
    wishlist,
    addToast,
    nightlifePartyModes,
    setNightlifePartyMode
  } = useAppStore();

  const [isScrolled, setIsScrolled] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  // Auth modal state
  const [authTab, setAuthTab] = useState('login'); // 'login' | 'register'
  const [authMobile, setAuthMobile] = useState('9876543210');
  const [authPassword, setAuthPassword] = useState('Customer@123');
  const [authFullName, setAuthFullName] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  const loadNotifications = async () => {
    if (!authUser?.token) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }
    try {
      const [list, count] = await Promise.all([
        authNotificationService.getNotifications(),
        authNotificationService.getUnreadCount()
      ]);
      setNotifications(Array.isArray(list) ? list : []);
      setUnreadCount(typeof count === 'number' ? count : 0);
    } catch {
      // ignore offline
    }
  };

  useEffect(() => {
    loadNotifications();
    const interval = setInterval(loadNotifications, 30000);
    return () => clearInterval(interval);
  }, [authUser?.token]);

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError('');
    try {
      if (authTab === 'register') {
        await authNotificationService.register({
          fullName: authFullName,
          mobileNumber: authMobile,
          password: authPassword
        });
      }
      const res = await authNotificationService.login({
        mobileNumber: authMobile,
        password: authPassword
      });
      setAuthUser({
        id: res.id,
        fullName: res.fullName,
        mobileNumber: res.mobileNumber,
        email: res.email || `${res.mobileNumber}@ziniworld.demo`,
        role: res.role,
        token: res.token
      });
      addToast({
        title: `Signed in as ${res.fullName}`,
        message: `Role: ${res.role} • JWT session active`,
        type: 'success'
      });
      setDemoAuthModalOpen(false);
    } catch (err) {
      setAuthError(err.message || 'Authentication failed');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleQuickLogin = async (mobile, password) => {
    setAuthMobile(mobile);
    setAuthPassword(password);
    setAuthLoading(true);
    setAuthError('');
    try {
      const res = await authNotificationService.login({ mobileNumber: mobile, password });
      setAuthUser({
        id: res.id,
        fullName: res.fullName,
        mobileNumber: res.mobileNumber,
        email: res.email || `${res.mobileNumber}@ziniworld.demo`,
        role: res.role,
        token: res.token
      });
      addToast({
        title: `Signed in as ${res.fullName}`,
        message: `Authenticated (${res.role})`,
        type: 'success'
      });
      setDemoAuthModalOpen(false);
    } catch (err) {
      setAuthError(err.message || 'Could not reach auth service on port 8082');
    } finally {
      setAuthLoading(false);
    }
  };

  // Monitor scroll for shrink effect, shadow, and scroll progress bar
  useEffect(() => {
    const handleScroll = () => {
      const scrollY = window.scrollY;
      setIsScrolled(scrollY > 20);

      const winHeight = document.documentElement.scrollHeight - document.documentElement.clientHeight;
      if (winHeight > 0) {
        setScrollProgress((scrollY / winHeight) * 100);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Close mobile menu on route change
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const searchParams = new URLSearchParams(location.search);
  const currentTab = searchParams.get('tab');

  const isNightlifeRoute =
    location.pathname.startsWith('/events/parties-nightlife') ||
    location.pathname.startsWith('/events/venues') ||
    location.pathname.startsWith('/events/nightlife');
  const partyModeUserKey = getNightlifePartyModeUserKey(authUser, demoUser);
  const partyModeOn = nightlifePartyModes[partyModeUserKey] ?? location.pathname === '/events/parties-nightlife';

  const togglePartyMode = () => {
    setNightlifePartyMode(partyModeUserKey, !partyModeOn);
  };

  const primaryNav = [
    { name: 'Dashboard', path: '/events', icon: Compass, active: location.pathname === '/events' && (!currentTab || currentTab === 'all') },
    { name: 'Movies', path: '/events?tab=movies', icon: Film, active: currentTab === 'movies' },
    { name: 'Shows', path: '/events?tab=shows', icon: Sparkles, active: currentTab === 'shows' },
    { name: 'Events', path: '/events', icon: Calendar, active: location.pathname.startsWith('/events') && !isNightlifeRoute && currentTab !== 'movies' && currentTab !== 'shows' },
    { name: 'Parties & Nightlife', path: '/events/parties-nightlife', icon: PartyPopper, active: isNightlifeRoute },
    { name: 'Event Organiser', path: '/event-organiser', icon: HeartHandshake, active: location.pathname.startsWith('/event-organiser') }
  ];

  const isStaffOrAdmin = authUser?.role === 'STAFF' || authUser?.role === 'ADMIN';
  const isOrganizerOrAdmin = authUser?.role === 'ORGANIZER' || authUser?.role === 'ADMIN';

  return (
    <>
      <header
        className={`sticky top-0 z-[100] w-full bg-[#071326]/95 text-[#F8F6F0] transition-all duration-300 ${isScrolled
            ? 'shadow-sm border-b border-border/80 py-2'
            : 'border-b border-border/60 py-3.5'
          }`}
      >
        {/* Top Scroll Progress Bar */}
        <div
          className="absolute top-0 left-0 h-[2.5px] bg-primary transition-all duration-150 z-50"
          style={{ width: `${scrollProgress}%` }}
        />

        <div className="max-w-[1520px] mx-auto px-4 sm:px-6">
          {/* Main Top Bar */}
          <div className="flex items-center justify-between gap-4">
            {/* Left: Brand Logo & City Selector */}
            <div className="flex items-center gap-4 sm:gap-6">
              <Link
                to="/events"
                aria-label="Show & Space home"
                className="flex items-center flex-shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#e2b85c] rounded-lg"
              >
                <img
                  src="/images/show-and-space-logo.png"
                  alt="Show & Space — Watch, Stream, Explore"
                  className="block h-16 w-24 object-contain"
                />
              </Link>

              {/* City selector dropdown */}
              <CitySelector />
            </div>

            {/* Center: Search Bar with Suggestions */}
            <div className="hidden md:flex flex-1 max-w-xl mx-2">
              <SearchBar className="w-full" />
            </div>

            {/* Right: Actions (Command Palette, Wishlist, Sign in, Mobile Hamburger) */}
            <div className="flex items-center gap-2 sm:gap-3">
              {isNightlifeRoute && (
                <button
                  type="button"
                  onClick={togglePartyMode}
                  aria-pressed={partyModeOn}
                  title={`Party mode ${partyModeOn ? 'on' : 'off'}`}
                  className={`hidden sm:inline-flex min-h-10 items-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                    partyModeOn
                      ? 'border-fuchsia-300/60 bg-[#251833] text-fuchsia-100'
                      : 'border-border bg-gray-50 text-brandText-secondary hover:bg-gray-100'
                  }`}
                >
                  <PartyPopper className={`h-4 w-4 ${partyModeOn ? 'text-pink-300' : 'text-brandText-muted'}`} />
                  <span className="hidden xl:inline">Party mode {partyModeOn ? 'On' : 'Off'}</span>
                  <span className="xl:hidden">{partyModeOn ? 'On' : 'Off'}</span>
                </button>
              )}

              {/* Command Palette Trigger */}
              <button
                type="button"
                onClick={toggleCommandPalette}
                className="hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-gray-100 hover:bg-gray-200/80 text-brandText-secondary text-xs font-medium border border-border/60 transition-colors"
                title="Search everything with shortcut (Ctrl+K)"
              >
                <Command className="w-3.5 h-3.5 text-primary" />
                <span className="font-sans">Search or jump to...</span>
                <kbd className="px-1.5 py-0.5 rounded bg-white text-[10px] font-mono border border-border">
                  ⌘K
                </kbd>
              </button>



              {/* My Bookings Quick Link */}
              <Link
                to="/bookings?tab=events"
                className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border hover:bg-gray-100 text-brandText text-xs font-bold transition-colors"
                title="View booked e-tickets and verified receipts"
              >
                <Ticket className="w-3.5 h-3.5 text-primary" />
                <span>My Bookings</span>
              </Link>

              {/* Notifications Bell */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setNotifOpen(!notifOpen);
                    if (!notifOpen) loadNotifications();
                  }}
                  className="relative p-2.5 rounded-xl hover:bg-gray-100 text-brandText-secondary hover:text-primary transition-colors"
                  aria-label="Notifications"
                >
                  <Bell className="w-5 h-5" />
                  {unreadCount > 0 && (
                    <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-primary text-white text-[10px] font-bold flex items-center justify-center">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 top-full mt-2 w-80 bg-white rounded-2xl shadow-dropdown border border-border p-3 z-50 space-y-2">
                    <div className="flex items-center justify-between pb-2 border-b border-border/70">
                      <span className="text-xs font-extrabold text-brandText">Notifications</span>
                      <button
                        type="button"
                        onClick={() => setNotifOpen(false)}
                        className="text-xs text-brandText-muted hover:text-brandText"
                      >
                        Close
                      </button>
                    </div>
                    {!authUser?.token ? (
                      <div className="p-3 text-center space-y-2">
                        <p className="text-xs text-brandText-secondary">Sign in to view booking updates & schedule alerts.</p>
                        <button
                          type="button"
                          onClick={() => {
                            setNotifOpen(false);
                            setDemoAuthModalOpen(true);
                          }}
                          className="px-3 py-1.5 rounded-xl bg-primary text-white text-xs font-bold"
                        >
                          Sign In
                        </button>
                      </div>
                    ) : notifications.length === 0 ? (
                      <p className="text-xs text-brandText-secondary py-4 text-center">No notifications yet.</p>
                    ) : (
                      <div className="max-h-72 overflow-y-auto space-y-1.5">
                        {notifications.slice(0, 8).map((n) => (
                          <div
                            key={n.id}
                            className={`p-2.5 rounded-xl border text-xs ${
                              n.read ? 'bg-gray-50 border-border/50 text-brandText-secondary' : 'bg-primary-50/40 border-primary/20 text-brandText'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <span className="font-bold">{n.title}</span>
                              {!n.read && (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await authNotificationService.markAsRead(n.id);
                                    loadNotifications();
                                  }}
                                  className="text-[10px] font-bold text-primary hover:underline flex-shrink-0"
                                >
                                  Mark read
                                </button>
                              )}
                            </div>
                            <p className="text-[11px] mt-0.5 leading-snug">{n.message}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Wishlist Link */}
              <Link
                to="/events/my-events"
                className="relative p-2.5 rounded-xl hover:bg-gray-100 text-brandText-secondary hover:text-primary transition-colors"
                aria-label="Wishlist"
              >

                <Heart className="w-5 h-5" />
                {wishlist.length > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-primary text-white text-[10px] font-bold flex items-center justify-center">
                    {wishlist.length}
                  </span>
                )}
              </Link>

              {/* Demo Sign in / User Avatar Button */}
              <button
                type="button"
                onClick={() => setDemoAuthModalOpen(true)}
                className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-primary text-white text-xs sm:text-sm font-semibold hover:bg-primary-hover shadow-sm transition-all focus:outline-none focus:ring-4 focus:ring-primary/20"
              >
                {demoUser.isSignedIn ? (
                  <>
                    <img
                      src={demoUser.avatar}
                      alt={demoUser.name}
                      className="w-5 h-5 rounded-full object-cover ring-1 ring-white"
                    />
                    <span className="hidden sm:inline truncate max-w-[90px]">
                      {demoUser.name.split(' ')[0]}
                    </span>
                  </>
                ) : (
                  <>
                    <User className="w-4 h-4" />
                    <span>Sign In</span>
                  </>
                )}
              </button>

              {/* Mobile Hamburger Toggle */}
              <button
                type="button"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="p-2 rounded-xl text-brandText hover:bg-gray-100 md:hidden transition-colors"
                aria-label="Open mobile menu"
              >
                {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            </div>
          </div>

          {/* Mobile Search Bar below brand on mobile */}
          <div className="mt-3 md:hidden">
            <SearchBar className="w-full" />
          </div>

        </div>
      </header>

      {/* Mobile Animated Slide-in Menu Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 md:hidden flex">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            />

            {/* Slide-in Drawer */}
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 220 }}
              className="relative w-4/5 max-w-sm bg-white h-full shadow-2xl p-6 flex flex-col justify-between overflow-y-auto z-10"
            >
              <div>
                <div className="flex items-center justify-between pb-4 border-b border-border/80">
                  <div className="flex items-center gap-2">
                    <img
                      src="/images/show-and-space-logo.png"
                      alt="Show & Space — Watch, Stream, Explore"
                      className="block h-16 w-24 object-contain"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    className="p-1 rounded-lg hover:bg-gray-100 text-brandText-secondary"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* User greeting */}
                <div className="py-4 border-b border-border/60 flex items-center gap-3">
                  <img
                    src={demoUser.avatar}
                    alt={demoUser.name}
                    className="w-10 h-10 rounded-full object-cover"
                  />
                  <div>
                    <p className="text-sm font-bold text-brandText">
                      {demoUser.isSignedIn ? demoUser.name : 'Welcome Guest'}
                    </p>
                    <p className="text-xs text-brandText-secondary">
                      {demoUser.isSignedIn ? demoUser.email : 'Sign in to access your bookings'}
                    </p>
                  </div>
                </div>

                {/* Mobile Navigation Links */}
                <div className="py-4 space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-brandText-muted block mb-2">
                    Browse Categories
                  </span>
                  {primaryNav.map((nav) => {
                    const Icon = nav.icon;
                    return (
                      <Link
                        key={nav.name}
                        to={nav.path}
                        className="flex items-center justify-between p-2.5 rounded-xl hover:bg-gray-50 text-sm font-medium text-brandText"
                      >
                        <div className="flex items-center gap-3">
                          <Icon className="w-4 h-4 text-primary" />
                          <span>{nav.name}</span>
                        </div>
                        {nav.badge && (
                          <span className="text-[9px] bg-rose-100 text-rose-700 font-bold px-1.5 py-0.5 rounded">
                            {nav.badge}
                          </span>
                        )}
                      </Link>
                    );
                  })}
                </div>

                {isNightlifeRoute && (
                  <div className="border-t border-border/60 py-3">
                    <button
                      type="button"
                      onClick={togglePartyMode}
                      aria-pressed={partyModeOn}
                      className="flex min-h-11 w-full items-center justify-between rounded-xl bg-gray-50 px-3 text-sm font-bold text-brandText"
                    >
                      <span className="flex items-center gap-2">
                        <PartyPopper className="h-4 w-4 text-primary" />
                        Party mode
                      </span>
                      <span className={`rounded-full px-2.5 py-1 text-[10px] ${partyModeOn ? 'bg-fuchsia-100 text-fuchsia-800' : 'bg-gray-200 text-gray-600'}`}>
                        {partyModeOn ? 'On' : 'Off'}
                      </span>
                    </button>
                  </div>
                )}

                <div className="py-4 border-t border-border/60 space-y-1">
                  <Link
                    to="/events/my-events"
                    className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-gray-50 text-sm font-medium text-brandText"
                  >
                    <Heart className="w-4 h-4 text-primary" />
                    <span>My Saved Events ({wishlist.length})</span>
                  </Link>
                </div>
              </div>

              {/* Bottom Quick Switch */}
              <div className="pt-4 border-t border-border/80">
                <button
                  type="button"
                  onClick={() => {
                    if (authUser?.token) logoutAuthUser();
                    setMobileMenuOpen(false);
                    setDemoAuthModalOpen(true);
                  }}
                  className="w-full py-2.5 rounded-xl bg-gray-100 text-brandText text-xs font-semibold hover:bg-gray-200 transition-colors"
                >
                  {authUser?.token ? `Sign Out (${authUser.role})` : 'Sign In with Show & Space Account'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Account Sign In / Role Session Modal */}
      <Modal
        isOpen={demoAuthModalOpen}
        onClose={() => setDemoAuthModalOpen(false)}
        title={authUser?.token ? 'Show & Space Account Session' : 'Sign In to Show & Space'}
        maxWidth="max-w-md"
      >
        {authUser?.token ? (
          <div className="space-y-4 text-center py-2">
            <img
              src={demoUser.avatar}
              alt={authUser.fullName}
              className="w-16 h-16 rounded-full object-cover mx-auto ring-4 ring-primary-100 shadow-sm"
            />
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-primary-50 text-primary text-[10px] font-extrabold uppercase mb-1">
                <ShieldCheck className="w-3 h-3" />
                <span>{authUser.role}</span>
              </div>
              <h4 className="text-base font-bold text-brandText">{authUser.fullName}</h4>
              <p className="text-xs text-brandText-secondary">
                {authUser.mobileNumber} • {authUser.email}
              </p>
            </div>

            {isOrganizerOrAdmin && (
              <Link
                to="/events/nightlife/manage"
                onClick={() => setDemoAuthModalOpen(false)}
                className="w-full py-2.5 rounded-xl bg-primary/10 border border-primary/20 text-primary text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-primary hover:text-white transition-colors"
              >
                <Sparkles className="w-4 h-4" />
                <span>{authUser?.role === 'ADMIN' ? 'Open Organizer & Admin Studio' : 'Open Venue Organizer Studio'}</span>
              </Link>
            )}

            {isStaffOrAdmin && (
              <Link
                to="/events/nightlife/staff-checkin"
                onClick={() => setDemoAuthModalOpen(false)}
                className="w-full py-2.5 rounded-xl bg-gray-900 text-white text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-black"
              >
                <QrCode className="w-4 h-4" />
                <span>Open Staff QR Check-In Console</span>
              </Link>
            )}

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  logoutAuthUser();
                }}
                className="flex-1 py-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-xs font-semibold text-brandText transition-colors flex items-center justify-center gap-1.5"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
              <button
                type="button"
                onClick={() => setDemoAuthModalOpen(false)}
                className="flex-1 py-2.5 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primary-hover transition-colors shadow-sm"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4 py-1">
            <div className="flex gap-1 bg-gray-100 p-1 rounded-xl text-xs font-bold">
              <button
                type="button"
                onClick={() => { setAuthTab('login'); setAuthError(''); }}
                className={`flex-1 py-1.5 rounded-lg ${authTab === 'login' ? 'bg-white text-primary shadow-xs' : 'text-brandText-secondary'}`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => { setAuthTab('register'); setAuthError(''); if (authMobile === '9876543210') setAuthMobile(''); }}
                className={`flex-1 py-1.5 rounded-lg ${authTab === 'register' ? 'bg-white text-primary shadow-xs' : 'text-brandText-secondary'}`}
              >
                Create Account
              </button>
            </div>

            <form onSubmit={handleAuthSubmit} className="space-y-3">
              {authTab === 'register' && (
                <div>
                  <label className="block text-xs font-semibold text-brandText mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={authFullName}
                    onChange={(e) => setAuthFullName(e.target.value)}
                    placeholder="e.g. Priya Sharma"
                    className="w-full px-3.5 py-2 rounded-xl border border-border text-xs"
                  />
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-brandText mb-1">Mobile Number</label>
                <input
                  type="text"
                  required
                  value={authMobile}
                  onChange={(e) => setAuthMobile(e.target.value)}
                  placeholder="10-digit mobile number"
                  className="w-full px-3.5 py-2 rounded-xl border border-border text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-brandText mb-1">Password</label>
                <input
                  type="password"
                  required
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-border text-xs"
                />
              </div>
              {authError && (
                <p className="text-xs text-rose-600 font-semibold">{authError}</p>
              )}
              <button
                type="submit"
                disabled={authLoading}
                className="w-full py-2.5 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-hover disabled:opacity-50"
              >
                {authLoading ? 'Authenticating...' : authTab === 'login' ? 'Sign In' : 'Register & Sign In'}
              </button>
            </form>

            <div className="pt-3 border-t border-border/70 space-y-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-brandText-muted block">
                Quick Test Accounts (JWT Auth)
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                <button
                  type="button"
                  onClick={() => handleQuickLogin('9876543210', 'Customer@123')}
                  className="p-2 rounded-xl border border-border bg-gray-50 hover:bg-primary-50 text-[11px] font-bold text-brandText"
                >
                  Customer
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickLogin('8000000001', 'Organizer@123')}
                  className="p-2 rounded-xl border border-border bg-gray-50 hover:bg-primary-50 text-[11px] font-bold text-brandText"
                >
                  Organizer
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickLogin('9000000001', 'Staff@123')}
                  className="p-2 rounded-xl border border-border bg-gray-50 hover:bg-primary-50 text-[11px] font-bold text-brandText"
                >
                  Gate Staff
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickLogin('9999999999', 'Admin@123')}
                  className="p-2 rounded-xl border border-border bg-gray-50 hover:bg-primary-50 text-[11px] font-bold text-brandText"
                >
                  Admin
                </button>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
