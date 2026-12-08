import React, { useEffect, useState } from 'react';
import { useStore } from '../../store/useStore';
import { Link } from 'react-router-dom';
import { Navigation, Search, ChevronDown, LogOut, UserRound } from 'lucide-react';
import { useAuth } from '../../store/useAuth';
import { fetchTheatres } from '../../services/api';
import { Logo } from '../ui/Logo';
import { NotificationDropdown } from './NotificationDropdown';

interface NavbarProps {
  searchQuery: string;
  setSearchQuery: (query: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({ searchQuery, setSearchQuery }) => {
  const {
    selectedCity,
    setSelectedCity,
    userLocation,
    setIsOriginModalOpen,
  } = useStore();
  const { user, logout } = useAuth();

  // Cities come from the theatres that exist in the backend
  const [cities, setCities] = useState<string[]>([]);
  useEffect(() => {
    fetchTheatres()
      .then((list) => setCities(Array.from(new Set(list.map((t) => t.city).filter(Boolean))).sort()))
      .catch(() => undefined);
  }, []);
  const cityOptions = cities.length > 0 ? cities : [selectedCity];

  return (
    <header className="sticky top-0 z-40 border-b border-[#D6A34A]/25 bg-[#071326]/95 backdrop-blur-md shadow-[0_10px_25px_rgba(0,0,0,0.28)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-20 gap-2 sm:gap-4">
          <div className="flex items-center gap-3 sm:gap-4">
            <Logo to="/home" compact />

            <div className="flex items-center">
              <div className="relative group">
                <select
                  value={selectedCity}
                  onChange={(e) => setSelectedCity(e.target.value)}
                  className="search-filter-control appearance-none bg-[#101F35] border border-[#D6A34A]/35 hover:border-[#D6A34A]/60 text-[#F8F6F0] text-xs font-semibold rounded-lg px-2.5 sm:px-3 py-1.5 pr-6 sm:pr-7 cursor-pointer focus:outline-none focus:ring-1 focus:ring-[#F2B45C]/35 transition-all"
                >
                  {cityOptions.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-[#f7d98a] absolute right-1.5 sm:right-2 top-2.5 pointer-events-none" />
              </div>
            </div>
          </div>

          <div className="hidden flex-1 max-w-[220px] md:block lg:max-w-md">
            <div className="relative">
              <Search className="w-4 h-4 text-[#f7d98a] absolute left-3.5 top-3 pointer-events-none" />
              <input
                type="text"
                placeholder="Search movies, theatres, genres, or formats..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="search-filter-control w-full bg-[#101F35]/80 border border-[#D6A34A]/25 text-sm text-[#F8F6F0] placeholder:text-[#AEBBD0] rounded-xl pl-10 pr-4 py-2 focus:outline-none focus:border-[#F2B45C] focus:ring-1 focus:ring-[#F2B45C]/25 transition-all"
              />
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <button
              onClick={() => setIsOriginModalOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-[#101F35] hover:bg-[#152842] border border-[#D6A34A]/25 hover:border-[#D6A34A]/45 rounded-xl text-xs text-[#F8F6F0] transition-all group"
              title="Change your travel starting point or GPS coordinates"
            >
              <Navigation className="w-3.5 h-3.5 text-cyan-400 group-hover:scale-110 transition-transform" />
              <div className="flex flex-col text-left max-w-[130px] sm:max-w-[170px] truncate">
                <span className="text-[10px] text-[#d7c9a5] leading-tight">My Location</span>
                <span className="font-semibold text-[#f5ead9] truncate leading-tight">
                  {userLocation.label.split(',')[0]}
                </span>
              </div>
            </button>

            <NotificationDropdown />

            {user ? (
              <div className="flex items-center gap-2">
                <Link
                  to="/watchlist"
                  className="hidden lg:flex items-center px-3 py-1.5 bg-[#101F35] hover:bg-[#152842] border border-[#D6A34A]/25 rounded-xl text-xs font-bold text-[#F8F6F0]"
                >
                  Watchlist
                </Link>
                <Link
                  to="/bookings"
                  className="hidden sm:flex items-center px-3 py-1.5 bg-[#101F35] hover:bg-[#152842] border border-[#D6A34A]/25 rounded-xl text-xs font-bold text-[#F8F6F0]"
                >
                  My Bookings
                </Link>
                <Link
                  to="/account"
                  className="hidden md:flex items-center gap-1.5 px-3 py-1.5 bg-[#101F35] hover:bg-[#152842] border border-[#D6A34A]/25 rounded-xl text-xs text-[#F8F6F0]"
                  title={`Signed in as ${user.fullName}`}
                >
                  <UserRound className="w-3.5 h-3.5 text-[#f7d98a]" />
                  <span className="font-semibold max-w-[110px] truncate">{user.fullName}</span>
                </Link>
                <button
                  onClick={logout}
                  className="p-2 sm:p-2.5 rounded-xl bg-[#101F35] hover:bg-[#152842] border border-[#D6A34A]/25 hover:border-[#D6A34A]/45 text-[#F8F6F0] transition-all"
                  title="Log out"
                  aria-label="Log out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  state={{ from: '/home' }}
                  className="px-3 py-1.5 rounded-xl bg-[#101F35] hover:bg-[#152842] border border-[#D6A34A]/25 text-xs font-bold text-[#F8F6F0] transition-all"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  state={{ from: '/home' }}
                  className="hidden sm:block px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#f4c86d] to-[#f2b64a] text-xs font-bold text-[#1a0d0d] transition-all"
                >
                  Sign up
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
