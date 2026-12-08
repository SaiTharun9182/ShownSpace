import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X, Calendar, MapPin, Sparkles, Clock, ArrowRight } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { MOCK_EVENTS } from '../../data/events';
import { DISCOVERY_CATEGORIES } from '../../data/categories';
import { useDebounce } from '../../hooks/useDebounce';
import { useAppStore } from '../../store/appStore';

export function SearchBar({ className = '' }) {
  const navigate = useNavigate();
  const { selectedCity } = useAppStore();
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const debouncedQuery = useDebounce(query, 200);
  const containerRef = useRef(null);
  const inputRef = useRef(null);

  // Recent searches stored in local storage
  const [recentSearches, setRecentSearches] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('ziniworld_recent_searches') || '["Sunburn", "Zakir Khan", "Standup Comedy"]');
    } catch {
      return ["Sunburn", "Zakir Khan", "Standup Comedy"];
    }
  });

  const saveRecentSearch = (term) => {
    if (!term || !term.trim()) return;
    const clean = term.trim();
    const updated = [clean, ...recentSearches.filter((s) => s.toLowerCase() !== clean.toLowerCase())].slice(0, 5);
    setRecentSearches(updated);
    try {
      localStorage.setItem('ziniworld_recent_searches', JSON.stringify(updated));
    } catch {}
  };

  // Close dropdown on outside click
  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  // Filter events and categories
  const matchingEvents = debouncedQuery.trim()
    ? MOCK_EVENTS.filter((e) => {
        const q = debouncedQuery.toLowerCase();
        return (
          e.title.toLowerCase().includes(q) ||
          e.venue.toLowerCase().includes(q) ||
          e.neighborhood.toLowerCase().includes(q) ||
          e.category.name.toLowerCase().includes(q) ||
          e.performers.some((p) => p.name.toLowerCase().includes(q)) ||
          e.tags.some((t) => t.toLowerCase().includes(q))
        );
      }).slice(0, 5)
    : [];

  const matchingCategories = debouncedQuery.trim()
    ? DISCOVERY_CATEGORIES.filter((c) =>
        c.name.toLowerCase().includes(debouncedQuery.toLowerCase())
      ).slice(0, 3)
    : [];

  const allSuggestions = [
    ...matchingCategories.map((c) => ({ type: 'category', item: c })),
    ...matchingEvents.map((e) => ({ type: 'event', item: e }))
  ];

  const handleSelectSuggestion = (suggestion) => {
    saveRecentSearch(query || suggestion.item.title || suggestion.item.name);
    setIsOpen(false);
    setQuery('');

    if (suggestion.type === 'category') {
      navigate(`/events/category/${suggestion.item.slug}`);
    } else {
      navigate(`/events/${suggestion.item.slug}`);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev < allSuggestions.length - 1 ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev > 0 ? prev - 1 : allSuggestions.length - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (selectedIndex >= 0 && selectedIndex < allSuggestions.length) {
        handleSelectSuggestion(allSuggestions[selectedIndex]);
      } else if (query.trim()) {
        saveRecentSearch(query);
        setIsOpen(false);
        navigate(`/events?search=${encodeURIComponent(query.trim())}`);
      }
    } else if (e.key === 'Escape') {
      setIsOpen(false);
      inputRef.current?.blur();
    }
  };

  return (
    <div className={`relative ${className}`} ref={containerRef}>
      {/* Search Input Box */}
      <div className="relative flex items-center">
        <Search className="absolute left-3.5 w-4 h-4 text-brandText-secondary pointer-events-none" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
            setSelectedIndex(-1);
          }}
          onFocus={() => setIsOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder="Search for events, artists, venues, and experiences..."
          className="search-filter-control w-full rounded-xl border border-[#D6A34A]/20 bg-[#101F35]/90 py-2 pl-10 pr-9 text-sm text-brandText placeholder-brandText-muted transition-all focus:border-primary/40 focus:bg-[#152842] focus:outline-none focus:ring-4 focus:ring-primary/10"
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              inputRef.current?.focus();
            }}
            className="absolute right-3 p-0.5 text-brandText-muted hover:text-brandText rounded-md transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Suggestions Dropdown */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={{ duration: 0.16 }}
            className="absolute left-0 right-0 top-full mt-2 bg-white rounded-2xl shadow-dropdown border border-border overflow-hidden z-50 max-h-[460px] overflow-y-auto"
          >
            {/* When query is empty: Show recent searches & trending */}
            {!query.trim() && (
              <div className="p-4 space-y-4">
                {recentSearches.length > 0 && (
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-brandText-muted flex items-center gap-1.5">
                        <Clock className="w-3 h-3" /> Recent Searches
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setRecentSearches([]);
                          localStorage.removeItem('ziniworld_recent_searches');
                        }}
                        className="text-[11px] text-brandText-secondary hover:text-primary"
                      >
                        Clear
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {recentSearches.map((term, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => {
                            setQuery(term);
                            setIsOpen(true);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-gray-100 hover:bg-primary-50 hover:text-primary text-xs font-medium text-brandText transition-colors"
                        >
                          {term}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-brandText-muted flex items-center gap-1.5 mb-2">
                    <Sparkles className="w-3 h-3 text-primary" /> Trending In {selectedCity}
                  </span>
                  <div className="space-y-1">
                    {MOCK_EVENTS.slice(0, 3).map((event) => (
                      <button
                        key={event.id}
                        type="button"
                        onClick={() => {
                          navigate(`/events/${event.slug}`);
                          setIsOpen(false);
                        }}
                        className="w-full flex items-center justify-between p-2 rounded-xl hover:bg-gray-50 text-left transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <img
                            src={event.posterUrl}
                            alt={event.title}
                            className="w-9 h-9 rounded-lg object-cover"
                          />
                          <div>
                            <p className="text-xs font-bold text-brandText line-clamp-1">
                              {event.title}
                            </p>
                            <p className="text-[11px] text-brandText-secondary">
                              {event.venue} • {event.category.name}
                            </p>
                          </div>
                        </div>
                        <ArrowRight className="w-3.5 h-3.5 text-brandText-muted" />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* When query has matches */}
            {query.trim() && allSuggestions.length > 0 && (
              <div className="py-2">
                {/* Category matches */}
                {matchingCategories.length > 0 && (
                  <div className="px-3 py-1.5 border-b border-border/50">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-brandText-muted block mb-1">
                      Categories
                    </span>
                    {matchingCategories.map((cat, idx) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => handleSelectSuggestion({ type: 'category', item: cat })}
                        className={`w-full flex items-center justify-between px-3 py-1.5 rounded-lg text-xs font-medium text-left transition-colors ${
                          selectedIndex === idx ? 'bg-primary-50 text-primary' : 'hover:bg-gray-50 text-brandText'
                        }`}
                      >
                        <span>Explore <strong>{cat.name}</strong></span>
                        <ArrowRight className="w-3 h-3 text-brandText-muted" />
                      </button>
                    ))}
                  </div>
                )}

                {/* Event matches */}
                <div className="px-2 py-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-brandText-muted px-2 block mb-1">
                    Events & Shows
                  </span>
                  {matchingEvents.map((event, idx) => {
                    const currentIndexInAll = matchingCategories.length + idx;
                    const isSelected = selectedIndex === currentIndexInAll;

                    return (
                      <button
                        key={event.id}
                        type="button"
                        onClick={() => handleSelectSuggestion({ type: 'event', item: event })}
                        className={`w-full flex items-center gap-3 p-2 rounded-xl text-left transition-colors ${
                          isSelected ? 'bg-primary-50' : 'hover:bg-gray-50'
                        }`}
                      >
                        <img
                          src={event.posterUrl}
                          alt={event.title}
                          className="w-10 h-10 rounded-lg object-cover flex-shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <p className={`text-xs font-bold truncate ${isSelected ? 'text-primary' : 'text-brandText'}`}>
                            {event.title}
                          </p>
                          <div className="flex items-center gap-2 text-[11px] text-brandText-secondary truncate mt-0.5">
                            <span>{event.category.name}</span>
                            <span>•</span>
                            <span>{event.neighborhood}, {event.city}</span>
                          </div>
                        </div>
                        <span className="text-xs font-bold text-primary flex-shrink-0">
                          ₹{event.startingPrice}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="p-2 border-t border-border/60 bg-gray-50/70 text-center">
                  <button
                    type="button"
                    onClick={() => {
                      saveRecentSearch(query);
                      setIsOpen(false);
                      navigate(`/events?search=${encodeURIComponent(query.trim())}`);
                    }}
                    className="text-xs font-semibold text-primary hover:text-primary-hover inline-flex items-center gap-1"
                  >
                    View all matching results for "{query}"
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}

            {/* When query has NO matches */}
            {query.trim() && allSuggestions.length === 0 && (
              <div className="p-6 text-center space-y-2">
                <p className="text-xs font-semibold text-brandText">
                  No matching events or categories found for "{query}"
                </p>
                <p className="text-[11px] text-brandText-secondary">
                  Check your spelling or search by city name, artist, or music genre.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    inputRef.current?.focus();
                  }}
                  className="mt-2 px-3 py-1.5 rounded-lg bg-gray-100 text-xs font-semibold hover:bg-gray-200 transition-colors"
                >
                  Clear Search
                </button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
