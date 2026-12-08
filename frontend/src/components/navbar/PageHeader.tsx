import React, { useEffect, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Bell, ChevronDown, LogOut, Menu, Search, UserRound, X } from 'lucide-react';
import { useAuth } from '../../store/useAuth';
import { Logo } from '../ui/Logo';
import { fetchTheatres, fetchUnreadCount } from '../../services/api';
import { NOTIFICATIONS_CHANGED } from '../../services/notify';
import { useStore } from '../../store/useStore';

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `relative shrink-0 rounded-lg px-2.5 py-2 text-[12px] font-bold whitespace-nowrap transition-colors ${
    isActive
      ? 'bg-[#f4c86d]/10 text-[#f7d98a] after:absolute after:bottom-0 after:left-3 after:right-3 after:h-0.5 after:rounded-full after:bg-[#D6A34A]'
      : 'text-slate-400 hover:bg-white/5 hover:text-[#f5ead9]'
  }`;

/** Simple header for pages other than the movie catalog. */
export const PageHeader: React.FC = () => {
  const { user, logout } = useAuth();
  const { selectedCity, setSelectedCity } = useStore();
  const [unread, setUnread] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [cities, setCities] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const location = useLocation();
  const navigate = useNavigate();
  const isHome = location.pathname === '/home';

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!isHome) return;
    let active = true;
    fetchTheatres()
      .then((theatres) => {
        if (active) setCities(Array.from(new Set(theatres.map((theatre) => theatre.city).filter(Boolean))).sort());
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [isHome]);

  useEffect(() => {
    if (!user) return;
    let alive = true;
    const load = () => fetchUnreadCount().then((n) => alive && setUnread(n)).catch(() => {});
    load();
    const t = window.setInterval(load, 30000);
    window.addEventListener(NOTIFICATIONS_CHANGED, load);
    return () => {
      alive = false;
      window.clearInterval(t);
      window.removeEventListener(NOTIFICATIONS_CHANGED, load);
    };
  }, [user]);
  const handleSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const query = searchQuery.trim();
    navigate('/movies', { state: query ? { searchQuery: query } : null });
  };
  return (
    <header className="sticky top-0 z-40 border-b border-[#D6A34A]/20 bg-[#071326]/95 backdrop-blur-xl">
      <div className="mx-auto flex h-[72px] max-w-[1500px] items-center justify-between gap-2 px-3 sm:h-20 sm:px-5 lg:px-6">
        <Logo to={user ? '/home' : '/'} compact />
        {isHome && (
          <div className="hidden min-w-0 flex-1 items-center justify-center gap-2 lg:flex">
            <label className="relative flex shrink-0 items-center">
              <span className="sr-only">Select city</span>
              <select
                value={selectedCity}
                onChange={(event) => setSelectedCity(event.target.value)}
                className="search-filter-control h-9 max-w-36 appearance-none rounded-xl border border-[#D6A34A]/25 bg-[#1D1512] pl-3 pr-8 text-xs font-semibold text-[#F5E9D5] outline-none transition focus:border-[#D6A34A]/60"
              >
                {Array.from(new Set([selectedCity, ...cities])).map((city) => <option key={city} value={city}>{city}</option>)}
              </select>
              <ChevronDown aria-hidden="true" className="pointer-events-none absolute right-2.5 h-3.5 w-3.5 text-[#F2B45C]" />
            </label>
            <form onSubmit={handleSearch} role="search" className="relative w-full max-w-[260px]">
              <Search aria-hidden="true" className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#D6A34A]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Search movies…"
                aria-label="Search movies"
                className="search-filter-control h-9 w-full rounded-xl border border-[#D6A34A]/20 bg-[#1D1512]/75 pl-9 pr-3 text-xs text-[#F5E9D5] outline-none transition placeholder:text-[#B8A795]/70 focus:border-[#D6A34A]/60"
              />
            </form>
          </div>
        )}
        <nav aria-label="Main navigation" className="hidden min-w-0 flex-1 items-center justify-end gap-1 xl:flex">
          <NavLink to="/home" className={linkClass}>Home</NavLink>
          <NavLink to="/movies" className={linkClass}>Movies</NavLink>
          <NavLink to="/events" className={linkClass}>Events</NavLink>
          <NavLink to="/event-organiser" className={linkClass}>Spaces</NavLink>
          <NavLink to="/sports" className={linkClass}>Sports</NavLink>
          <NavLink to="/bookings" className={linkClass}>My Bookings</NavLink>
          <NavLink to="/watchlist" className={linkClass}>Watchlist</NavLink>
          <NavLink to="/group-bookings" className={linkClass}>Group</NavLink>
          <NavLink to="/payments" className={linkClass}>Payments</NavLink>
          <NavLink to="/account" className={linkClass}>Account</NavLink>
          {user?.role === 'ADMIN' && <NavLink to="/admin" className={linkClass}>Admin</NavLink>}
          {user && (
            <NavLink to="/notifications" className="relative ml-1 rounded-xl p-2 text-[#d8cbb1] transition hover:bg-[#f4c86d]/10 hover:text-[#f7d98a]" aria-label="Notifications" title="Notifications">
              <Bell className="w-4 h-4" />
              {unread > 0 && (
                <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#f4c86d] px-1 text-[9px] font-bold text-[#1a0d0d]">
                  {unread > 9 ? '9+' : unread}
                </span>
              )}
            </NavLink>
          )}
          {user && (
            <button
              onClick={logout}
              className="ml-2 shrink-0 rounded-xl border border-[#f4c86d]/20 bg-white/[0.03] p-2 text-slate-300 transition hover:border-[#f4c86d]/40 hover:bg-[#f4c86d]/10 hover:text-[#f7d98a]"
              title="Log out"
              aria-label="Log out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          )}
        </nav>
        <button
          type="button"
          onClick={() => setMenuOpen((open) => !open)}
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#D6A34A]/25 bg-white/[0.03] text-[#F5E9D5] transition hover:border-[#D6A34A]/55 hover:bg-[#D6A34A]/10 xl:hidden"
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={menuOpen}
          aria-controls="page-header-mobile-nav"
        >
          {menuOpen ? <X className="h-5 w-5" /> :           <Menu className="h-6 w-6" />}
        </button>
      </div>
      {menuOpen && (
        <nav
          id="page-header-mobile-nav"
          aria-label="Mobile navigation"
          className="absolute left-0 right-0 top-full border-b border-[#D6A34A]/20 bg-[#071326]/[.98] px-4 py-3 shadow-xl backdrop-blur-xl xl:hidden"
        >
          <div className="mx-auto max-w-[1500px]">
            {isHome && (
              <div className="mb-3 grid gap-2 border-b border-white/10 pb-3 sm:grid-cols-[auto_1fr]">
                <label className="relative flex items-center">
                  <span className="sr-only">Select city</span>
                  <select
                    value={selectedCity}
                    onChange={(event) => setSelectedCity(event.target.value)}
                    className="search-filter-control h-10 w-full appearance-none rounded-xl border border-[#D6A34A]/25 bg-[#1D1512] pl-3 pr-9 text-sm font-semibold text-[#F5E9D5] outline-none focus:border-[#D6A34A]/60"
                  >
                    {Array.from(new Set([selectedCity, ...cities])).map((city) => <option key={city} value={city}>{city}</option>)}
                  </select>
                  <ChevronDown aria-hidden="true" className="pointer-events-none absolute right-3 h-4 w-4 text-[#F2B45C]" />
                </label>
                <form onSubmit={handleSearch} role="search" className="relative">
                  <Search aria-hidden="true" className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#D6A34A]" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(event) => setSearchQuery(event.target.value)}
                    placeholder="Search movies…"
                    aria-label="Search movies"
                    className="search-filter-control h-10 w-full rounded-xl border border-[#D6A34A]/20 bg-[#1D1512]/75 pl-9 pr-3 text-sm text-[#F5E9D5] outline-none placeholder:text-[#B8A795]/70 focus:border-[#D6A34A]/60"
                  />
                </form>
              </div>
            )}
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {[
              ['Home', '/home'],
              ['Movies', '/movies'],
              ['Events', '/events'],
              ['Spaces', '/event-organiser'],
              ['Sports', '/sports'],
              ['My Bookings', '/bookings'],
              ['Watchlist', '/watchlist'],
              ['Group Bookings', '/group-bookings'],
              ['Payments', '/payments'],
              ['Account', '/account'],
              ...(user?.role === 'ADMIN' ? [['Admin', '/admin']] : []),
            ].map(([label, path]) => (
              <NavLink
                key={path}
                to={path}
                className={({ isActive }) =>
                  `rounded-xl border px-3 py-3 text-base font-semibold transition ${
                    isActive
                      ? 'border-[#D6A34A]/40 bg-[#D6A34A]/10 text-[#F2B45C]'
                      : 'border-white/10 bg-white/[0.03] text-[#B8A795] hover:border-[#D6A34A]/35 hover:text-[#F5E9D5]'
                  }`
                }
              >
                {label}
              </NavLink>
            ))}
            <NavLink
              to="/notifications"
              className={({ isActive }) =>
                `flex items-center gap-2 rounded-xl border px-3 py-3 text-base font-semibold transition ${
                  isActive
                    ? 'border-[#D6A34A]/40 bg-[#D6A34A]/10 text-[#F2B45C]'
                    : 'border-white/10 bg-white/[0.03] text-[#B8A795] hover:border-[#D6A34A]/35 hover:text-[#F5E9D5]'
                }`
              }
            >
              <Bell className="h-4 w-4" />
              Notifications {unread > 0 ? `(${unread > 9 ? '9+' : unread})` : ''}
            </NavLink>
            {user && (
              <div className="col-span-2 flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5 sm:col-span-3">
                <NavLink to="/account" className="flex min-w-0 items-center gap-2 text-sm font-semibold text-[#F5E9D5]">
                  <UserRound className="h-4 w-4 shrink-0 text-[#F2B45C]" />
                  <span className="truncate">{user.fullName}</span>
                  <span className="text-xs text-[#B8A795]">Profile</span>
                </NavLink>
                <button
                  type="button"
                  onClick={logout}
                  className="inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-xs font-bold text-[#B8A795] transition hover:bg-[#6D1F2B]/30 hover:text-[#F5E9D5]"
                >
                  <LogOut className="h-4 w-4" /> Log out
                </button>
              </div>
            )}
            </div>
          </div>
        </nav>
      )}
    </header>
  );
};
