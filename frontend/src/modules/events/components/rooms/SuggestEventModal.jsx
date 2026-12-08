import React, { useState } from 'react';
import { Search, Plus, Check, X, Calendar, MapPin, Sparkles } from 'lucide-react';
import { motion } from 'framer-motion';
import { MOCK_EVENTS } from '../../data/events';
import { DISCOVERY_CATEGORIES } from '../../data/categories';
import { formatCurrency } from '../../utils/currency';
import { useRoomsStore } from '../../store/roomsStore';
import { useAppStore } from '../../store/appStore';

export function SuggestEventModal({ isOpen, onClose, roomId }) {
  const { suggestEvent, getRoomById } = useRoomsStore();
  const { demoUser, addToast } = useAppStore();

  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');

  if (!isOpen) return null;

  const room = getRoomById(roomId);
  const existingShortlistIds = room?.shortlist?.map((s) => s.eventId) || [];

  const filteredEvents = MOCK_EVENTS.filter((e) => {
    const matchesQuery =
      e.title.toLowerCase().includes(query.toLowerCase()) ||
      e.city.toLowerCase().includes(query.toLowerCase()) ||
      e.venue.toLowerCase().includes(query.toLowerCase()) ||
      e.tags.some((t) => t.toLowerCase().includes(query.toLowerCase()));
    const matchesCat = selectedCategory === 'all' || e.category.slug === selectedCategory;
    return matchesQuery && matchesCat;
  });

  const handleSuggest = (eventId) => {
    const success = suggestEvent(roomId, eventId, demoUser?.id || 'usr-veera');
    if (success) {
      addToast({
        title: 'Event Suggested!',
        message: 'Event added to room shortlist for voting.',
        type: 'success'
      });
      onClose();
    } else {
      addToast({
        title: 'Already in Shortlist',
        message: 'This event is already added to your group shortlist.',
        type: 'info'
      });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 bg-black/60 backdrop-blur-sm"
      />

      {/* Dialog */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-border overflow-hidden z-10 flex flex-col max-h-[85vh]"
      >
        {/* Header */}
        <div className="p-5 border-b border-border/80 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-brandText">Suggest Event for Group Vote</h3>
              <p className="text-xs text-brandText-secondary">Choose any experience from the Tendy & Trendy Tickets catalogue</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-xl text-brandText-muted hover:text-brandText hover:bg-gray-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Filter bar */}
        <div className="p-4 border-b border-border/60 bg-gray-50/70 space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-brandText-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by event title, artist, venue, or genre..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="search-filter-control w-full pl-10 pr-4 py-2 rounded-xl border border-border text-xs bg-white text-brandText focus:border-primary outline-none"
            />
          </div>

          {/* Category Chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none text-xs">
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={`px-3 py-1 rounded-lg font-medium whitespace-nowrap transition-colors ${
                selectedCategory === 'all'
                  ? 'bg-primary text-white font-bold'
                  : 'search-filter-control bg-white text-brandText-secondary border border-border hover:bg-gray-100'
              }`}
            >
              All Categories
            </button>
            {DISCOVERY_CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedCategory(c.slug)}
                className={`px-3 py-1 rounded-lg font-medium whitespace-nowrap transition-colors ${
                  selectedCategory === c.slug
                    ? 'bg-primary text-white font-bold'
                    : 'bg-white text-brandText-secondary border border-border hover:bg-gray-100'
                }`}
              >
                {c.name}
              </button>
            ))}
          </div>
        </div>

        {/* Events Grid */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {filteredEvents.length === 0 ? (
            <div className="py-12 text-center text-xs text-brandText-muted">
              No matching events found. Try adjusting your search query.
            </div>
          ) : (
            filteredEvents.map((event) => {
              const isAlreadyShortlisted = existingShortlistIds.includes(event.id);
              return (
                <div
                  key={event.id}
                  className={`p-3.5 rounded-2xl border transition-all flex items-center justify-between gap-4 ${
                    isAlreadyShortlisted
                      ? 'bg-gray-50/70 border-border/70 opacity-75'
                      : 'bg-white border-border hover:border-primary/40 hover:shadow-xs'
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <img
                      src={event.posterUrl}
                      alt={event.title}
                      className="w-14 h-16 rounded-xl object-cover shadow-xs flex-shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-primary">
                          {event.category.name}
                        </span>
                        <span className="text-[10px] text-brandText-muted">•</span>
                        <span className="text-[10px] text-brandText-muted font-medium">{event.city}</span>
                      </div>
                      <h4 className="text-xs sm:text-sm font-bold text-brandText truncate">
                        {event.title}
                      </h4>
                      <div className="mt-1 flex items-center gap-3 text-[11px] text-brandText-secondary">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3 text-brandText-muted" />
                          {event.dateTime.split('•')[0]}
                        </span>
                        <span className="font-extrabold text-brandText">
                          From {formatCurrency(event.startingPrice)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={isAlreadyShortlisted}
                    onClick={() => handleSuggest(event.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1 flex-shrink-0 ${
                      isAlreadyShortlisted
                        ? 'bg-gray-100 text-brandText-muted cursor-not-allowed'
                        : 'bg-primary-50 text-primary hover:bg-primary hover:text-white shadow-xs'
                    }`}
                  >
                    {isAlreadyShortlisted ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span>In Room</span>
                      </>
                    ) : (
                      <>
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add to Vote</span>
                      </>
                    )}
                  </button>
                </div>
              );
            })
          )}
        </div>
      </motion.div>
    </div>
  );
}
