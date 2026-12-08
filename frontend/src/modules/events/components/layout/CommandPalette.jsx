import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  Compass,
  MapPin,
  Calendar,
  Ticket,
  Heart,
  ChevronRight,
  Sparkles,
  Command,
  ArrowDown,
  ArrowUp,
  Users,
  Film
} from 'lucide-react';
import { useAppStore } from '../../store/appStore';
import { MOCK_EVENTS } from '../../data/events';
import { DISCOVERY_CATEGORIES } from '../../data/categories';
import { CITIES } from '../../data/cities';

export function CommandPalette() {
  const navigate = useNavigate();
  const {
    isCommandPaletteOpen,
    setCommandPaletteOpen,
    setSelectedCity,
    selectedCity
  } = useAppStore();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef(null);

  // Global keyboard shortcut Ctrl+K or Cmd+K
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (!isCommandPaletteOpen) setCommandPaletteOpen(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isCommandPaletteOpen, setCommandPaletteOpen]);

  // Focus input on open
  useEffect(() => {
    if (isCommandPaletteOpen) {
      setQuery('');
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isCommandPaletteOpen]);

  // Pages quick jumps
  const pages = [
    { title: 'Explore All Events', path: '/events', icon: Calendar, group: 'Pages' },
    { title: 'Movies & Film Events', path: '/events?tab=movies', icon: Film, group: 'Pages' },
    { title: 'Shows & Promotions', path: '/events?tab=shows', icon: Sparkles, group: 'Pages' },
    { title: 'My Saved & Wishlist', path: '/my-events', icon: Heart, group: 'Pages' },
    { title: 'Offers & Passes', path: '/events?tab=offers', icon: Ticket, group: 'Pages' }
  ];

  // Filter items based on query
  const q = query.trim().toLowerCase();

  const filteredPages = pages.filter((p) => !q || p.title.toLowerCase().includes(q));

  const filteredCategories = DISCOVERY_CATEGORIES.filter((c) =>
    !q || c.name.toLowerCase().includes(q)
  ).slice(0, 4);

  const filteredCities = CITIES.filter((c) =>
    !q || c.name.toLowerCase().includes(q)
  ).slice(0, 4);

  const filteredEvents = MOCK_EVENTS.filter((e) =>
    !q ||
    e.title.toLowerCase().includes(q) ||
    e.city.toLowerCase().includes(q) ||
    e.category.name.toLowerCase().includes(q)
  ).slice(0, 5);

  // Unified items list for keyboard navigation
  const allItems = [
    ...filteredPages.map((p) => ({ ...p, type: 'page' })),
    ...filteredCategories.map((c) => ({ ...c, type: 'category' })),
    ...filteredCities.map((city) => ({ ...city, type: 'city' })),
    ...filteredEvents.map((evt) => ({ ...evt, type: 'event' }))
  ];

  const handleSelect = (item) => {
    setCommandPaletteOpen(false);

    if (item.type === 'page') {
      navigate(item.path);
    } else if (item.type === 'category') {
      navigate(`/events/category/${item.slug}`);
    } else if (item.type === 'city') {
      setSelectedCity(item.name);
      navigate('/events');
    } else if (item.type === 'event') {
      navigate(`/events/${item.slug}`);
    }
  };

  const handleKeyDown = (e) => {
    e.stopPropagation();

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev < allItems.length - 1 ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev > 0 ? prev - 1 : allItems.length - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (allItems[activeIndex]) {
        handleSelect(allItems[activeIndex]);
      }
    } else if (e.key === 'Escape') {
      setCommandPaletteOpen(false);
    }
  };

  return createPortal(
    <AnimatePresence>
      {isCommandPaletteOpen && (
        <div className="fixed inset-0 z-[200] flex items-start justify-center overflow-y-auto px-4 py-8 sm:items-center">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setCommandPaletteOpen(false)}
            className="fixed inset-0 bg-[#030914]/75 backdrop-blur-sm"
          />

          {/* Dialog Container */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -10 }}
            transition={{ duration: 0.18 }}
            className="relative z-10 mx-auto flex max-h-[calc(100dvh-4rem)] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-[#D6A34A]/30 bg-[#101F35] text-[#F8F6F0] shadow-[0_24px_70px_rgba(0,0,0,0.65)]"
          >
            {/* Input Header */}
            <div className="flex shrink-0 items-center border-b border-[#D6A34A]/25 bg-[#152842] px-4 py-3.5">
              <Search className="w-5 h-5 text-brandText-secondary mr-3 flex-shrink-0" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActiveIndex(0);
                }}
                onKeyDown={handleKeyDown}
                placeholder="Type a command, event, category, or city name..."
                className="search-filter-control w-full border-0 bg-transparent text-base text-brandText placeholder-brandText-muted shadow-none outline-none focus:border-0 focus:outline-none focus:ring-0 focus-visible:outline-none focus-visible:outline-offset-0 focus-visible:ring-0"
              />
            </div>

            {/* Results body */}
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-3">
              {allItems.length === 0 ? (
                <div className="py-12 text-center text-sm text-brandText-secondary">
                  No matching results found for "{query}".
                </div>
              ) : (
                <>
                  {/* Pages */}
                  {filteredPages.length > 0 && (
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-brandText-muted px-3 block mb-1">
                        Navigation
                      </span>
                      {filteredPages.map((page) => {
                        const idx = allItems.findIndex((it) => it.type === 'page' && it.title === page.title);
                        const isSelected = activeIndex === idx;
                        const Icon = page.icon;

                        return (
                          <div
                            key={page.title}
                            onClick={() => handleSelect({ ...page, type: 'page' })}
                            onMouseEnter={() => setActiveIndex(idx)}
                            className={`flex items-center justify-between px-3 py-2.5 rounded-xl cursor-pointer transition-colors ${
                              isSelected ? 'bg-[#D6A34A]/15 text-[#F2B45C]' : 'text-[#E5EAF2] hover:bg-[#152842]'
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <Icon className="w-4 h-4" />
                              <span className="text-sm font-semibold">{page.title}</span>
                            </div>
                            <ChevronRight className="w-4 h-4 text-brandText-muted" />
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Categories */}
                  {filteredCategories.length > 0 && (
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-brandText-muted px-3 block mb-1">
                        Categories
                      </span>
                      {filteredCategories.map((cat) => {
                        const idx = allItems.findIndex((it) => it.type === 'category' && it.id === cat.id);
                        const isSelected = activeIndex === idx;

                        return (
                          <div
                            key={cat.id}
                            onClick={() => handleSelect({ ...cat, type: 'category' })}
                            onMouseEnter={() => setActiveIndex(idx)}
                            className={`flex items-center justify-between px-3 py-2.5 rounded-xl cursor-pointer transition-colors ${
                              isSelected ? 'bg-[#D6A34A]/15 text-[#F2B45C]' : 'text-[#E5EAF2] hover:bg-[#152842]'
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <Sparkles className="w-4 h-4 text-primary" />
                              <span className="text-sm font-medium">{cat.name}</span>
                            </div>
                            <span className="text-xs text-brandText-muted">Category</span>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Cities */}
                  {filteredCities.length > 0 && (
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-brandText-muted px-3 block mb-1">
                        Switch City
                      </span>
                      {filteredCities.map((city) => {
                        const idx = allItems.findIndex((it) => it.type === 'city' && it.id === city.id);
                        const isSelected = activeIndex === idx;

                        return (
                          <div
                            key={city.id}
                            onClick={() => handleSelect({ ...city, type: 'city' })}
                            onMouseEnter={() => setActiveIndex(idx)}
                            className={`flex items-center justify-between px-3 py-2.5 rounded-xl cursor-pointer transition-colors ${
                              isSelected ? 'bg-[#D6A34A]/15 text-[#F2B45C]' : 'text-[#E5EAF2] hover:bg-[#152842]'
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <MapPin className="w-4 h-4 text-primary" />
                              <span className="text-sm font-medium">{city.name}</span>
                              {city.name.toLowerCase() === selectedCity.toLowerCase() && (
                                <span className="rounded bg-[#D6A34A]/15 px-1.5 py-0.5 text-[10px] font-bold text-[#F2B45C]">
                                  Current
                                </span>
                              )}
                            </div>
                            <span className="text-xs text-brandText-muted">{city.tagline}</span>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Events */}
                  {filteredEvents.length > 0 && (
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-brandText-muted px-3 block mb-1">
                        Events & Shows
                      </span>
                      {filteredEvents.map((evt) => {
                        const idx = allItems.findIndex((it) => it.type === 'event' && it.id === evt.id);
                        const isSelected = activeIndex === idx;

                        return (
                          <div
                            key={evt.id}
                            onClick={() => handleSelect({ ...evt, type: 'event' })}
                            onMouseEnter={() => setActiveIndex(idx)}
                            className={`flex items-center justify-between px-3 py-2.5 rounded-xl cursor-pointer transition-colors ${
                              isSelected ? 'bg-[#D6A34A]/15 text-[#F2B45C]' : 'text-[#E5EAF2] hover:bg-[#152842]'
                            }`}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <img
                                src={evt.posterUrl}
                                alt={evt.title}
                                className="w-8 h-8 rounded-lg object-cover flex-shrink-0"
                              />
                              <div className="truncate">
                                <span className="text-sm font-semibold truncate block">
                                  {evt.title}
                                </span>
                                <span className="text-xs text-brandText-secondary">
                                  {evt.category.name} • {evt.city}
                                </span>
                              </div>
                            </div>
                            <span className="text-xs font-bold text-primary flex-shrink-0 ml-2">
                              ₹{evt.startingPrice}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Footer Navigation Bar */}
            <div className="flex shrink-0 items-center justify-between border-t border-[#D6A34A]/25 bg-[#152842] px-4 py-2.5 text-[11px] text-[#AEBBD0]">
              <div className="flex items-center gap-4">
                <span className="flex items-center gap-1">
                  <kbd className="rounded border border-[#D6A34A]/25 bg-[#071326] px-1.5 py-0.5 font-mono">↑</kbd>
                  <kbd className="rounded border border-[#D6A34A]/25 bg-[#071326] px-1.5 py-0.5 font-mono">↓</kbd>
                  Navigate
                </span>
                <span className="flex items-center gap-1">
                  <kbd className="rounded border border-[#D6A34A]/25 bg-[#071326] px-1.5 py-0.5 font-mono">↵</kbd>
                  Select
                </span>
              </div>
              <span className="font-medium text-brandText">Tendy & Trendy Tickets Quick Navigator</span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
