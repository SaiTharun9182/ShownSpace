import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, Filter, RotateCcw, SlidersHorizontal, X } from 'lucide-react';

export function NightlifeFilters({ filters, onChange, onReset, totalCount }) {
  const [moreFiltersOpen, setMoreFiltersOpen] = useState(false);
  const [isSmallScreen, setIsSmallScreen] = useState(false);
  const closeButtonRef = useRef(null);
  const filterPanelRef = useRef(null);
  const dragStartY = useRef(null);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(max-width: 639px)');
    const updateViewport = () => setIsSmallScreen(mediaQuery.matches);
    updateViewport();
    mediaQuery.addEventListener('change', updateViewport);
    return () => mediaQuery.removeEventListener('change', updateViewport);
  }, []);

  useEffect(() => {
    if (!moreFiltersOpen || !isSmallScreen) return undefined;
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();
    const handleDialogKeys = (event) => {
      if (event.key === 'Escape') {
        setMoreFiltersOpen(false);
        return;
      }
      if (event.key !== 'Tab') return;

      const focusable = filterPanelRef.current?.querySelectorAll(
        'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled])'
      );
      if (!focusable?.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', handleDialogKeys);
    return () => {
      document.removeEventListener('keydown', handleDialogKeys);
      document.body.style.overflow = previousOverflow;
      if (previousFocus instanceof HTMLElement) previousFocus.focus();
    };
  }, [isSmallScreen, moreFiltersOpen]);

  const venueTypes = [
    { id: 'all', label: 'All Venue Types' },
    { id: 'PUB', label: 'Pub' },
    { id: 'LOUNGE', label: 'Lounge' },
    { id: 'NIGHTCLUB', label: 'Nightclub' },
    { id: 'BREWERY', label: 'Brewery' },
    { id: 'SPORTS_BAR', label: 'Sports Bar' },
    { id: 'PRIVATE_EVENT_VENUE', label: 'Private Event Venue' }
  ];

  const eventTypes = [
    { id: 'all', label: 'All Event Types' },
    { id: 'DJ_NIGHT', label: 'DJ Night' },
    { id: 'LIVE_MUSIC', label: 'Live Music' },
    { id: 'THEMED_PARTY', label: 'Themed Party' },
    { id: 'KARAOKE', label: 'Karaoke' },
    { id: 'SPECIAL_CELEBRATION', label: 'Special Celebration' }
  ];

  const venueSettings = [
    { id: 'all', label: 'All Settings' },
    { id: 'INDOOR', label: 'Indoor' },
    { id: 'OPEN_AIR', label: 'Outdoor / Open-Air' },
    { id: 'ROOFTOP', label: 'Rooftop' },
    { id: 'TERRACE', label: 'Terrace' },
    { id: 'GARDEN', label: 'Garden' },
    { id: 'POOLSIDE', label: 'Poolside' },
    { id: 'WATERFRONT', label: 'Waterfront' },
    { id: 'INDOOR_OUTDOOR', label: 'Indoor / Outdoor' }
  ];

  const genres = [
    { id: 'all', label: 'All Music Genres' },
    { id: 'Open-format DJ', label: 'Open-format DJ (Multi-Genre)' },
    { id: 'House', label: 'House' },
    { id: 'Techno', label: 'Techno' },
    { id: 'Bollywood', label: 'Bollywood' },
    { id: 'Live Acoustic', label: 'Live Acoustic' },
    { id: 'EDM', label: 'EDM' },
    { id: 'Hip-Hop', label: 'Hip-Hop' }
  ];

  const audiences = [
    { id: 'all', label: 'Any Audience / Occasion' },
    { id: 'SOLO', label: 'Solo Visitors' },
    { id: 'COUPLES', label: 'Couples' },
    { id: 'FRIENDS', label: 'Friends & Groups' },
    { id: 'BIRTHDAYS', label: 'Birthdays' },
    { id: 'WORK_GATHERINGS', label: 'Work Gatherings' },
    { id: 'FAMILY_FRIENDLY', label: 'Family-Friendly (Venue Confirmed)' }
  ];

  const dateOptions = [
    { id: 'all', label: 'Any Date' },
    { id: 'today', label: 'Tonight / Today' },
    { id: 'tomorrow', label: 'Tomorrow' },
    { id: 'this-weekend', label: 'This Weekend' },
    { id: 'next-week', label: 'Next 7 Days' }
  ];

  const priceOptions = [
    { id: 'all', label: 'Any Entry Price' },
    { id: 'under-1000', label: 'Under ₹1,000' },
    { id: '1000-2500', label: '₹1,000 – ₹2,500' },
    { id: 'above-2500', label: 'Above ₹2,500' }
  ];

  const selectClassName = 'search-filter-control min-h-11 w-full min-w-[150px] appearance-none rounded-xl border border-border bg-white px-3 py-2.5 pr-8 text-xs font-semibold text-brandText outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15';

  const renderSelectControl = (key, label, options) => (
    <div className="relative">
      <select
        aria-label={label}
        value={filters[key] || 'all'}
        onChange={(event) => onChange(key, event.target.value)}
        className={selectClassName}
      >
        {options.map((option) => (
          <option key={option.id} value={option.id}>{option.label}</option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-brandText-muted" />
    </div>
  );

  const renderSelect = (key, label, options) => (
    <label key={key} className="block shrink-0">
      <span className="sr-only">{label}</span>
      {renderSelectControl(key, label, options)}
    </label>
  );

  const advancedSelect = (key, label, options) => (
    <label key={key} className="block space-y-1.5">
      <span className="text-[10px] font-bold uppercase tracking-wider text-brandText-secondary">{label}</span>
      {renderSelectControl(key, label, options)}
    </label>
  );

  const activeFilterCount = Object.entries(filters).filter(
    ([key, value]) => value && value !== 'all' && key !== 'sort' && key !== 'rankingMode' && key !== 'chip'
  ).length;

  return (
    <section className="search-filter-control border-t border-border/70 pt-4" aria-label="Nightlife filters">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-primary/10 text-primary">
            <Filter className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-sm font-extrabold text-brandText">Refine Nightlife</h2>
            <p className="text-[11px] text-brandText-secondary">{totalCount} matching venues</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-expanded={moreFiltersOpen}
            onClick={() => setMoreFiltersOpen((open) => !open)}
            className={`search-filter-control inline-flex min-h-11 items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${
              moreFiltersOpen || activeFilterCount > 0
                ? 'border-primary/30 bg-primary/5 text-primary'
                : 'border-border text-brandText hover:bg-gray-50'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            More filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
            <ChevronDown className={`h-3.5 w-3.5 transition-transform ${moreFiltersOpen ? 'rotate-180' : ''}`} />
          </button>
          <button
            type="button"
            onClick={onReset}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-semibold text-brandText-secondary transition hover:bg-gray-50 hover:text-primary"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>
      </div>

      <div className="no-scrollbar mt-4 flex gap-2 overflow-x-auto pb-1">
        {renderSelect('date', 'Date', dateOptions)}
        {renderSelect('venueType', 'Venue type', venueTypes)}
        {renderSelect('eventType', 'Event type', eventTypes)}
        {renderSelect('setting', 'Venue setting', venueSettings)}
        {renderSelect('genre', 'Music genre', genres)}
        {renderSelect('priceRange', 'Entry price', priceOptions)}
        {renderSelect('minRating', 'Minimum rating', [
          { id: 'all', label: 'Any Rating' },
          { id: '4.5', label: '4.5★ & Above' },
          { id: '4.0', label: '4.0★ & Above' },
          { id: '3.5', label: '3.5★ & Above' }
        ])}
      </div>

      {moreFiltersOpen && (
        <>
          {isSmallScreen && (
            <button
              type="button"
              onClick={() => setMoreFiltersOpen(false)}
              aria-label="Close advanced nightlife filters"
              className="fixed inset-0 z-[120] bg-black/55 sm:hidden"
            />
          )}
          <div
            ref={filterPanelRef}
            role={isSmallScreen ? 'dialog' : 'region'}
            aria-label="More nightlife filters"
            aria-modal={isSmallScreen ? 'true' : undefined}
            className={`search-filter-control mt-4 grid grid-cols-2 gap-3 border-t border-border/70 pt-4 sm:grid-cols-2 lg:grid-cols-4 ${
              isSmallScreen
                ? 'fixed inset-x-0 bottom-0 z-[130] max-h-[85dvh] overflow-y-auto rounded-t-3xl border-x border-border bg-white p-4 pb-[calc(env(safe-area-inset-bottom)+1rem)] shadow-2xl'
                : ''
            }`}
            onTouchStart={(event) => { dragStartY.current = event.touches[0]?.clientY ?? null; }}
            onTouchEnd={(event) => {
              const dragDistance = event.changedTouches[0]?.clientY - dragStartY.current;
              if (dragStartY.current !== null && dragDistance > 80) setMoreFiltersOpen(false);
              dragStartY.current = null;
            }}
          >
            {isSmallScreen && (
              <div className="col-span-2 flex items-center justify-between border-b border-border/70 pb-3">
                <div>
                  <span className="mx-auto mb-2 block h-1 w-10 rounded-full bg-gray-300" />
                  <h3 className="text-sm font-extrabold text-brandText">More nightlife filters</h3>
                </div>
                <button
                  ref={closeButtonRef}
                  type="button"
                  onClick={() => setMoreFiltersOpen(false)}
                  aria-label="Close advanced nightlife filters"
                  className="grid h-11 w-11 place-items-center rounded-full text-brandText-secondary hover:bg-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}
          <label className="space-y-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-brandText-secondary">Date range</span>
            <div className="flex gap-2">
              <input
                type="date"
                value={filters.dateFrom || ''}
                onChange={(event) => onChange('dateFrom', event.target.value)}
                aria-label="Date from"
                className="search-filter-control min-w-0 w-1/2 rounded-xl border border-border px-2 py-2 text-xs text-brandText outline-none focus:border-primary"
              />
              <input
                type="date"
                value={filters.dateTo || ''}
                onChange={(event) => onChange('dateTo', event.target.value)}
                aria-label="Date to"
                className="search-filter-control min-w-0 w-1/2 rounded-xl border border-border px-2 py-2 text-xs text-brandText outline-none focus:border-primary"
              />
            </div>
          </label>

          <label className="space-y-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-brandText-secondary">Locality</span>
            <input
              type="text"
              value={filters.locality || ''}
              onChange={(event) => onChange('locality', event.target.value)}
              placeholder="e.g. Banjara Hills"
              className="search-filter-control w-full rounded-xl border border-border px-3 py-2.5 text-xs text-brandText outline-none focus:border-primary"
            />
          </label>

          {advancedSelect('maxDistanceKm', 'Distance', [
            { id: 'all', label: 'Any Distance' },
            { id: '3', label: 'Within 3 km' },
            { id: '5', label: 'Within 5 km' },
            { id: '10', label: 'Within 10 km' },
            { id: '20', label: 'Within 20 km' }
          ])}

          {advancedSelect('audience', 'Audience & occasion', audiences)}

          {advancedSelect('ageEligibility', 'Age eligibility', [
            { id: 'all', label: 'All Age Policies' },
            { id: '21+', label: '21+ Only' },
            { id: '18+', label: '18+ Only' },
            { id: 'FAMILY_FRIENDLY', label: 'Family-Friendly Confirmed' }
          ])}

          {advancedSelect('facilities', 'Facilities', [
            { id: 'all', label: 'All Facilities' },
            { id: 'Valet Parking', label: 'Valet Parking' },
            { id: 'VIP', label: 'VIP Booths / Cabanas' },
            { id: 'Dance Floor', label: 'Dance Floor' },
            { id: 'Karaoke', label: 'Karaoke Lounge' }
          ])}

          {advancedSelect('accessibility', 'Accessibility', [
            { id: 'all', label: 'All Accessibility Options' },
            { id: 'Step-Free', label: 'Step-Free Entrance' },
            { id: 'Accessible Restroom', label: 'Accessible Restroom' },
            { id: 'Elevator', label: 'Elevator Access' }
          ])}

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 sm:col-span-2 lg:col-span-4">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-brandText-secondary">
              <input
                type="checkbox"
                checked={filters.ticketAvailable === 'true'}
                onChange={(event) => onChange('ticketAvailable', event.target.checked ? 'true' : 'all')}
                className="rounded border-border text-primary focus:ring-primary"
              />
              Tickets available
            </label>
            <label className="inline-flex items-center gap-2 text-xs font-medium text-brandText-secondary">
              <input
                type="checkbox"
                checked={filters.tableAvailable === 'true'}
                onChange={(event) => onChange('tableAvailable', event.target.checked ? 'true' : 'all')}
                className="rounded border-border text-primary focus:ring-primary"
              />
              Tables available
            </label>
          </div>
          </div>
        </>
      )}
    </section>
  );
}
