import React from 'react';
import { Link } from 'react-router-dom';
import { Search, Home, Sparkles, ArrowRight } from 'lucide-react';
import { SearchBar } from '../components/layout/SearchBar';
import { MOCK_EVENTS } from '../data/events';
import { EventCard } from '../components/events/EventCard';

export function NotFoundPage() {
  const popularEvents = MOCK_EVENTS.slice(0, 4);

  return (
    <div className="py-12 space-y-12 max-w-5xl mx-auto text-center">
      <div className="space-y-4 max-w-md mx-auto">
        <span className="text-6xl font-black text-primary tracking-tighter">404</span>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-brandText">
          Page Not Found
        </h1>
        <p className="text-xs sm:text-sm text-brandText-secondary leading-relaxed">
          The page or experience you requested does not exist. Use the search bar below or explore popular events in your city.
        </p>

        <div className="pt-2">
          <SearchBar className="max-w-md mx-auto" />
        </div>

        <div className="pt-2">
          <Link
            to="/events"
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-hover shadow-md transition-all"
          >
            <Home className="w-4 h-4" />
            <span>Go to Discovery Homepage</span>
          </Link>
        </div>
      </div>

      {/* Popular Events Section */}
      <div className="text-left pt-8 border-t border-border/80 space-y-6">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-primary" />
          <h3 className="text-lg font-bold text-brandText">
            Trending Experiences You Might Like
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {popularEvents.map((evt) => (
            <EventCard key={evt.id} event={evt} viewMode="grid" />
          ))}
        </div>
      </div>
    </div>
  );
}
