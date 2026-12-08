import React from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, Clapperboard, Ticket, Trophy } from 'lucide-react';
import { Logo } from './Logo';

const linkClass =
  'text-sm text-[#d7c9a5] transition-colors hover:text-[#f7d98a] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#f7d98a]';

export const SiteFooter: React.FC = () => (
  <footer className="relative z-10 border-t border-[#D6A34A]/20 bg-[#071326] text-[#F8F6F0]">
    <div className="mx-auto grid max-w-7xl gap-10 px-4 py-10 sm:px-6 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr] lg:px-8">
      <div>
        <Logo className="mb-4" compact />
        <p className="max-w-xs text-sm leading-6 text-[#cbbcb0]">
          Find your next movie, live event, or game day. Watch, stream, and explore with Show & Space.
        </p>
      </div>

      <nav aria-label="Explore">
        <h2 className="mb-4 text-sm font-bold text-white">Explore</h2>
        <ul className="space-y-3">
          <li><Link className={linkClass} to="/movies"><Clapperboard className="mr-2 inline h-4 w-4" />Movies</Link></li>
          <li><Link className={linkClass} to="/events"><CalendarDays className="mr-2 inline h-4 w-4" />Live events</Link></li>
          <li><Link className={linkClass} to="/sports"><Trophy className="mr-2 inline h-4 w-4" />Sports</Link></li>
        </ul>
      </nav>

      <nav aria-label="Your account">
        <h2 className="mb-4 text-sm font-bold text-white">Your account</h2>
        <ul className="space-y-3">
          <li><Link className={linkClass} to="/bookings">My bookings</Link></li>
          <li><Link className={linkClass} to="/watchlist">Watchlist</Link></li>
          <li><Link className={linkClass} to="/account">Account settings</Link></li>
        </ul>
      </nav>

      <div>
        <h2 className="mb-4 text-sm font-bold text-white">Plan with confidence</h2>
        <p className="flex items-start gap-2 text-sm leading-6 text-[#cbbcb0]">
          <Ticket className="mt-1 h-4 w-4 shrink-0 text-[#f7d98a]" />
          Browse showtimes, choose your seats, and keep your ticket details together in one place.
        </p>
      </div>
    </div>
    <div className="border-t border-white/10">
      <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-4 text-xs text-[#9b8e86] sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <span>© {new Date().getFullYear()} Show & Space. All rights reserved.</span>
        <span>Movies · Events · Sports</span>
      </div>
    </div>
  </footer>
);
