import React, { useState, useEffect, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Search,
  Sparkles,
  Flame,
  Award,
  Clock,
  Music2,
  MapPin,
  Calendar,
  ChevronDown,
  SlidersHorizontal,
  Ticket,
  PartyPopper,
  Compass,
  Building2,
  Mic2,
  Disc3,
  AlertCircle,
  X,
  ArrowUpRight
} from 'lucide-react';
import { getNightlifePartyModeUserKey, useAppStore } from '../store/appStore';
import { useDebounce } from '../hooks/useDebounce';
import { nightlifeService } from '../services/nightlifeService';
import { NightlifeVenueCard } from '../components/nightlife/NightlifeVenueCard';
import { NightlifeFilters } from '../components/nightlife/NightlifeFilters';
import { NightlifeHeroCarousel } from '../components/nightlife/NightlifeHeroCarousel';
import { NightlifeQuickViewModal } from '../components/nightlife/NightlifeQuickViewModal';
import { NightlifeSquadModal } from '../components/nightlife/NightlifeSquadModal';
import { ViewToggle } from '../components/events/ViewToggle';
import { EventCardSkeleton } from '../components/common/LoadingSkeleton';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorState } from '../components/common/ErrorState';
import { CITY_COORDINATES } from '../utils/venueCoordinates';
import { formatCurrency } from '../utils/currency';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { MOTION_TOKENS } from '../utils/motionTokens';

const CATEGORY_CHIPS = [
  { id: 'all', label: 'All Nightlife', icon: Compass },
  { id: 'pubs', label: 'Pubs', icon: Building2 },
  { id: 'lounges', label: 'Lounges', icon: Sparkles },
  { id: 'nightclubs', label: 'Nightclubs', icon: Disc3 },
  { id: 'rooftop-venues', label: 'Rooftop Venues', icon: MapPin },
  { id: 'live-music', label: 'Live Music Venues', icon: Mic2 },
  { id: 'dj-nights', label: 'DJ Nights', icon: Music2 },
  { id: 'themed-parties', label: 'Themed Parties', icon: PartyPopper },
  { id: 'special-celebrations', label: 'Special Celebrations', icon: Flame },
  { id: 'private-event-venues', label: 'Private Event Venues', icon: Building2 }
];

const SORT_OPTIONS = [
  { id: 'relevance', label: 'Relevance' },
  { id: 'popularity', label: 'Popularity & Trending' },
  { id: 'highest-rated', label: 'Highest Rated' },
  { id: 'price-low', label: 'Price: Low to High' },
  { id: 'price-high', label: 'Price: High to Low' },
  { id: 'upcoming', label: 'Upcoming Events' }
];

function NightlifeSponsoredCard({ item, onDismiss, onClick, city, layout = 'feed' }) {
  const venueName = item.venueName || item.headline || 'Featured partner';
  const href = item.targetUrl?.startsWith('/')
    ? item.targetUrl
    : item.venueSlug || item.venueId
    ? `/events/venues/${item.venueSlug || item.venueId}`
    : '/events/parties-nightlife';

  return (
    <article className={`group relative overflow-hidden rounded-2xl border border-fuchsia-300/30 bg-white/90 shadow-card backdrop-blur-xl ${layout === 'strip' ? 'w-[min(82vw,320px)] shrink-0 snap-start' : ''}`}>
      <button
        type="button"
        onClick={() => onDismiss(item.id)}
        aria-label={`Dismiss sponsored partner ${venueName}`}
        className="absolute right-2 top-2 z-10 grid h-9 w-9 place-items-center rounded-full bg-black/70 text-white hover:bg-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
      >
        <X className="h-4 w-4" />
      </button>
      <Link to={href} onClick={() => onClick(item.id)} className="block h-full">
        <div className={`relative overflow-hidden bg-gray-900 ${layout === 'strip' ? 'h-28' : 'h-32'}`}>
          <img
            src={item.imageUrl || 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=800&q=80'}
            alt={venueName}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
          <span className="absolute bottom-2 left-2 rounded bg-black/85 px-2 py-1 text-[9px] font-extrabold uppercase tracking-wider text-white">
            Sponsored · Demo ad
          </span>
        </div>
        <div className="space-y-1.5 p-3">
          <p className="truncate text-[10px] font-extrabold uppercase tracking-wider text-primary">{item.headline || 'Featured partner'}</p>
          <h3 className="truncate text-sm font-extrabold text-brandText">{venueName}</h3>
          <p className="line-clamp-2 text-[11px] leading-relaxed text-brandText-secondary">
            {item.subtitle || `${item.locality || 'Featured venue'} · ${item.city || city}`}
            {Number.isFinite(item.distanceKm) ? ` · ${item.distanceKm} km away` : ''}
          </p>
          <span className="inline-flex min-h-11 items-center gap-1.5 text-xs font-extrabold text-primary">
            {item.ctaText || 'View event'} <ArrowUpRight className="h-3.5 w-3.5" />
          </span>
        </div>
      </Link>
    </article>
  );
}

function NightlifeFloatingPromo() {
  const [dismissed, setDismissed] = useState(false);
  const [safeToShow, setSafeToShow] = useState(true);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    const updateVisibility = () => {
      const promoWidth = Math.min(320, window.innerWidth - 32);
      const promoHeight = 232;
      const promoBounds = {
        left: 24,
        top: window.innerHeight - promoHeight - 24,
        right: 24 + promoWidth,
        bottom: window.innerHeight - 24
      };
      const overlapsAction = Array.from(document.querySelectorAll(
        'a, button, input, select, textarea, [tabindex]:not([tabindex="-1"])'
      )).some((element) => {
        if (element.closest('[aria-label="Demo member promotion"]')) return false;
        const bounds = element.getBoundingClientRect();
        return bounds.width > 0
          && bounds.height > 0
          && getComputedStyle(element).visibility !== 'hidden'
          && bounds.right > promoBounds.left
          && bounds.left < promoBounds.right
          && bounds.bottom > promoBounds.top
          && bounds.top < promoBounds.bottom;
      });
      setSafeToShow(!overlapsAction);
    };
    updateVisibility();
    window.addEventListener('scroll', updateVisibility, { passive: true });
    window.addEventListener('resize', updateVisibility, { passive: true });
    return () => {
      window.removeEventListener('scroll', updateVisibility);
      window.removeEventListener('resize', updateVisibility);
    };
  }, []);

  if (dismissed || !safeToShow) return null;

  return (
    <motion.aside
      aria-label="Demo member promotion"
      initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: MOTION_TOKENS.durations.transition }}
      className="fixed bottom-6 left-6 z-40 hidden w-[min(20rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-fuchsia-300/30 bg-slate-950/95 p-4 text-white shadow-2xl backdrop-blur-xl lg:block"
    >
      <button
        type="button"
        onClick={() => setDismissed(true)}
        aria-label="Dismiss demo member promotion"
        className="absolute right-2 top-2 grid h-9 w-9 place-items-center rounded-full text-slate-300 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fuchsia-300"
      >
        <X className="h-4 w-4" />
      </button>
      <p className="mb-1 flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-fuchsia-300">
        <Sparkles className="h-3.5 w-3.5" /> Demo offer
      </p>
      <h2 className="pr-7 text-sm font-extrabold">Plan your next night out</h2>
      <p className="mt-1 text-xs leading-relaxed text-slate-300">
        Preview member-style venue perks in this demo. No purchase or membership is created.
      </p>
      <a
        href="#nightlife-results"
        className="mt-3 inline-flex min-h-11 items-center rounded-xl bg-fuchsia-500 px-4 text-xs font-extrabold text-white transition-colors hover:bg-fuchsia-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
      >
        Explore venues
      </a>
    </motion.aside>
  );
}

export function PartiesNightlifePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { selectedCity, viewMode, authUser, demoUser, nightlifePartyModes, hiddenAdIds, hideAd } = useAppStore();
  const prefersReducedMotion = useReducedMotion();
  const partyModeUserKey = getNightlifePartyModeUserKey(authUser, demoUser);
  const partyModeOn = nightlifePartyModes[partyModeUserKey] ?? true;

  const [searchText, setSearchText] = useState(searchParams.get('search') || '');
  const debouncedSearch = useDebounce(searchText, 280);

  const [showMoreChips, setShowMoreChips] = useState(false);

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [discoveryData, setDiscoveryData] = useState(null);
  const [artistResults, setArtistResults] = useState(null);
  const [suggestions, setSuggestions] = useState(null);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [previewVenue, setPreviewVenue] = useState(null);
  const [squadVenue, setSquadVenue] = useState(null);
  const [lastSyncedAt, setLastSyncedAt] = useState(null);
  const [sponsoredListings, setSponsoredListings] = useState([]);

  const filters = {
    chip: searchParams.get('chip') || 'all',
    rankingMode: searchParams.get('rankingMode') || 'all',
    sort: searchParams.get('sort') || 'relevance',
    venueType: searchParams.get('venueType') || 'all',
    eventType: searchParams.get('eventType') || 'all',
    setting: searchParams.get('setting') || 'all',
    genre: searchParams.get('genre') || 'all',
    audience: searchParams.get('audience') || 'all',
    date: searchParams.get('date') || 'all',
    dateFrom: searchParams.get('dateFrom') || '',
    dateTo: searchParams.get('dateTo') || '',
    locality: searchParams.get('locality') || '',
    maxDistanceKm: searchParams.get('maxDistanceKm') || 'all',
    priceRange: searchParams.get('priceRange') || 'all',
    minRating: searchParams.get('minRating') || 'all',
    facilities: searchParams.get('facilities') || 'all',
    accessibility: searchParams.get('accessibility') || 'all',
    ageEligibility: searchParams.get('ageEligibility') || 'all',
    ticketAvailable: searchParams.get('ticketAvailable') || 'all',
    tableAvailable: searchParams.get('tableAvailable') || 'all'
  };

  const updateFilter = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === 'all') {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    setSearchParams(next);
  };

  const resetAllFilters = () => {
    setSearchText('');
    setSearchParams(new URLSearchParams());
  };

  const loadDiscovery = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const cityCenter = CITY_COORDINATES[selectedCity] || CITY_COORDINATES.Hyderabad;
      const res = await nightlifeService.discover({
        city: selectedCity,
        search: debouncedSearch,
        userLat: cityCenter.lat,
        userLon: cityCenter.lng,
        ...filters
      });
      setDiscoveryData(res);

      if (debouncedSearch.trim().length >= 2) {
        const artistRes = await nightlifeService.searchArtists(debouncedSearch.trim(), selectedCity).catch(() => null);
        setArtistResults(artistRes);
      } else {
        setArtistResults(null);
      }
    } catch (err) {
      setErrorMsg(err.message || 'Could not reach the Parties & Nightlife backend service.');
      setDiscoveryData(null);
    } finally {
      setLoading(false);
    }
  }, [
    selectedCity,
    debouncedSearch,
    filters.chip,
    filters.rankingMode,
    filters.sort,
    filters.venueType,
    filters.eventType,
    filters.setting,
    filters.genre,
    filters.audience,
    filters.date,
    filters.dateFrom,
    filters.dateTo,
    filters.locality,
    filters.maxDistanceKm,
    filters.priceRange,
    filters.minRating,
    filters.facilities,
    filters.accessibility,
    filters.ageEligibility,
    filters.ticketAvailable,
    filters.tableAvailable
  ]);

  useEffect(() => {
    loadDiscovery();
    const timer = setInterval(() => {
      loadDiscovery();
    }, 20000);
    return () => clearInterval(timer);
  }, [loadDiscovery]);

  useEffect(() => {
    if (discoveryData) {
      setLastSyncedAt(new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    }
  }, [discoveryData]);

  useEffect(() => {
    let active = true;
    nightlifeService.getSponsoredListings({ placement: 'RAIL_LEFT', city: selectedCity })
      .then((data) => {
        if (active) setSponsoredListings(Array.isArray(data.listings) ? data.listings : []);
      })
      .catch((err) => {
        console.error('Failed to load nightlife sponsored listings', err);
        if (active) setSponsoredListings([]);
      });
    return () => { active = false; };
  }, [selectedCity]);

  useEffect(() => {
    const q = debouncedSearch.trim();
    if (q.length < 2) {
      setSuggestions(null);
      return;
    }
    let active = true;
    nightlifeService.getSuggestions({ q, city: selectedCity })
      .then((res) => {
        if (active) setSuggestions(res);
      })
      .catch(() => {
        if (active) setSuggestions(null);
      });
    return () => { active = false; };
  }, [debouncedSearch, selectedCity]);

  const activeFilterEntries = Object.entries(filters).filter(
    ([k, v]) => v && v !== 'all' && k !== 'sort' && k !== 'rankingMode'
  );

  const items = discoveryData?.items || [];
  const trendingNearYou = discoveryData?.trendingNearYou || [];
  const topRated = discoveryData?.topRated || [];
  const upcomingNearYou = discoveryData?.upcomingNearYou || [];
  const visibleSponsoredListings = sponsoredListings.filter((item) => !hiddenAdIds.includes(item.id));
  const featuredVenue = [...trendingNearYou, ...topRated, ...items].find((item) => item.nextEvent?.slug) || items[0];
  const featuredEvent = featuredVenue?.nextEvent;
  const featuredHref = featuredEvent?.slug
    ? `/events/nightlife/${featuredEvent.slug}/book`
    : featuredVenue?.slug
    ? `/events/venues/${featuredVenue.slug}`
    : null;

  const handleHeroExplore = (chip) => {
    updateFilter('chip', chip);
    window.requestAnimationFrame(() => {
      document.getElementById('nightlife-results')?.scrollIntoView({
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
        block: 'start'
      });
    });
  };

  const handleSaveToggle = (venueId, saved) => {
    nightlifeService.toggleVenueSave(venueId, saved).catch(() => {});
  };

  const handleSponsoredClick = (listingId) => {
    nightlifeService.recordSponsoredClick(listingId)
      .catch((err) => console.error('Failed to record nightlife sponsored click', err));
  };

  const resultEntries = items.flatMap((item, index) => {
    const entries = [{ type: 'venue', item, index }];
    const sponsoredItem = (index + 1) % 4 === 0
      ? visibleSponsoredListings[Math.floor(index / 4)]
      : null;
    if (sponsoredItem) entries.push({ type: 'sponsored', item: sponsoredItem, index });
    return entries;
  });

  return (
    <div className="space-y-8 pb-16">
      <NightlifeHeroCarousel
        city={selectedCity}
        featuredHref={featuredHref}
        featuredTitle={featuredEvent?.title || (featuredVenue ? `Visit ${featuredVenue.name}` : 'Explore featured venues')}
        partyModeOn={partyModeOn}
        onExplore={handleHeroExplore}
      />

      {/* Category Chips Bar + More Dropdown */}
      <div className="space-y-2">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
          {CATEGORY_CHIPS.map((chip) => {
            const Icon = chip.icon;
            const active = filters.chip === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                onClick={() => updateFilter('chip', chip.id)}
                className={`relative inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-2xl border px-4 py-2 text-xs font-bold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                  active
                    ? 'border-transparent text-white shadow-sm shadow-primary/25'
                    : 'border-border/80 bg-white/90 text-brandText-secondary shadow-xs hover:border-gray-300 hover:text-brandText'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="nightlife-category-indicator"
                    className="absolute inset-0 -z-0 rounded-2xl bg-primary"
                    transition={prefersReducedMotion ? { duration: 0 } : MOTION_TOKENS.spring.gentle}
                  />
                )}
                <Icon className="relative z-10 h-3.5 w-3.5" />
                <span className="relative z-10">{chip.label}</span>
              </button>
            );
          })}

          <div className="relative flex-shrink-0">
            <button
              type="button"
              onClick={() => setShowMoreChips(!showMoreChips)}
              className="px-4 py-2 rounded-2xl text-xs font-bold bg-white text-brandText border border-border/80 hover:border-gray-300 shadow-xs flex items-center gap-1"
            >
              <span>More</span>
              <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showMoreChips ? 'rotate-180' : ''}`} />
            </button>
            {showMoreChips && (
              <div className="absolute right-0 top-full mt-2 w-52 bg-white rounded-2xl shadow-dropdown border border-border p-2 z-40 space-y-1">
                <button
                  type="button"
                  onClick={() => { updateFilter('venueType', 'BREWERY'); setShowMoreChips(false); }}
                  className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold hover:bg-gray-50 text-brandText"
                >
                  Breweries & Taprooms
                </button>
                <button
                  type="button"
                  onClick={() => { updateFilter('venueType', 'SPORTS_BAR'); setShowMoreChips(false); }}
                  className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold hover:bg-gray-50 text-brandText"
                >
                  Sports Bars
                </button>
                <button
                  type="button"
                  onClick={() => { updateFilter('eventType', 'KARAOKE'); setShowMoreChips(false); }}
                  className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold hover:bg-gray-50 text-brandText"
                >
                  Karaoke Nights
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Search Bar + Ranking Method Tabs + Sort + View Toggle */}
      <div className="search-filter-control bg-white rounded-3xl border border-border/80 shadow-card p-4 space-y-4">
        <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-brandText-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchText}
              onFocus={() => setShowSuggestions(true)}
              onBlur={() => setTimeout(() => setShowSuggestions(false), 180)}
              onChange={(e) => {
                setSearchText(e.target.value);
                setShowSuggestions(true);
              }}
              placeholder="Search pubs, venues, DJs, bands, singers, genres (e.g. DJ Nova, Open-format DJ, Banjara Hills)..."
              aria-label="Search pubs, venues, DJs, bands, singers, genres"
              className="search-filter-control w-full pl-10 pr-4 py-2.5 rounded-xl bg-gray-100/80 border border-transparent focus:bg-white focus:border-primary/40 text-xs sm:text-sm text-brandText focus:outline-none focus:ring-4 focus:ring-primary/10"
            />
            {showSuggestions && suggestions && (suggestions.venues?.length > 0 || suggestions.artists?.length > 0 || suggestions.events?.length > 0 || suggestions.genres?.length > 0) && (
              <div className="absolute left-0 right-0 top-full mt-2 bg-white rounded-2xl border border-[#ECECEF] shadow-xl z-50 p-3 space-y-2.5 max-h-80 overflow-y-auto">
                {suggestions.venues?.length > 0 && (
                  <div>
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-brandText-muted px-2 mb-1">Venues</p>
                    {suggestions.venues.map((v) => (
                      <Link
                        key={v.id}
                        to={`/events/venues/${v.slug}`}
                        className="flex items-center justify-between px-2.5 py-1.5 rounded-xl hover:bg-gray-50 text-xs font-bold text-brandText"
                      >
                        <span>{v.name}</span>
                        <span className="text-[11px] font-normal text-brandText-muted">{v.locality}, {v.city}</span>
                      </Link>
                    ))}
                  </div>
                )}
                {suggestions.artists?.length > 0 && (
                  <div>
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-brandText-muted px-2 mb-1">DJs, Bands & Artists</p>
                    {suggestions.artists.map((a, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onMouseDown={() => { setSearchText(a.artistName); setShowSuggestions(false); }}
                        className="w-full text-left flex items-center justify-between px-2.5 py-1.5 rounded-xl hover:bg-gray-50 text-xs font-bold text-brandText"
                      >
                        <span>{a.artistName}</span>
                        <span className="text-[11px] font-normal text-primary">{a.artistType}</span>
                      </button>
                    ))}
                  </div>
                )}
                {suggestions.events?.length > 0 && (
                  <div>
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-brandText-muted px-2 mb-1">Events</p>
                    {suggestions.events.map((ev) => (
                      <Link
                        key={ev.id}
                        to={`/events/nightlife/${ev.slug}/book`}
                        className="flex items-center justify-between px-2.5 py-1.5 rounded-xl hover:bg-gray-50 text-xs font-bold text-brandText"
                      >
                        <span>{ev.title}</span>
                        <span className="text-[11px] font-normal text-brandText-muted">{ev.eventDate}</span>
                      </Link>
                    ))}
                  </div>
                )}
                {suggestions.genres?.length > 0 && (
                  <div>
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-brandText-muted px-2 mb-1">Music Genres</p>
                    <div className="flex flex-wrap gap-1.5 px-2">
                      {suggestions.genres.map((g) => (
                        <button
                          key={g}
                          type="button"
                          onMouseDown={() => { updateFilter('genre', g); setShowSuggestions(false); }}
                          className="px-2.5 py-1 rounded-full bg-primary/10 text-primary text-[11px] font-bold hover:bg-primary hover:text-white transition-colors"
                        >
                          {g}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={filters.sort}
              onChange={(e) => updateFilter('sort', e.target.value)}
              aria-label="Sort venues and events"
              className="search-filter-control px-3.5 py-2 rounded-xl border border-border bg-white text-xs font-bold text-brandText"
            >
              {SORT_OPTIONS.map((o) => (
                <option key={o.id} value={o.id}>Sort: {o.label}</option>
              ))}
            </select>

            <ViewToggle />
          </div>
        </div>

        {!errorMsg && (
          <NightlifeFilters
            filters={filters}
            onChange={updateFilter}
            onReset={resetAllFilters}
            totalCount={items.length}
          />
        )}

        {/* Ranking Tabs: All | Trending | Top Rated */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border/60">
          <div className="flex items-center gap-1.5 bg-gray-100 p-1 rounded-2xl">
            <button
              type="button"
              onClick={() => updateFilter('rankingMode', 'all')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                filters.rankingMode === 'all' ? 'bg-white text-brandText shadow-sm' : 'text-brandText-secondary hover:text-brandText'
              }`}
            >
              All Results
            </button>
            <button
              type="button"
              onClick={() => updateFilter('rankingMode', 'trending')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                filters.rankingMode === 'trending' ? 'bg-white text-primary shadow-sm' : 'text-brandText-secondary hover:text-brandText'
              }`}
            >
              <Flame className="w-3.5 h-3.5 text-primary" />
              <span>Trending</span>
            </button>
            <button
              type="button"
              onClick={() => updateFilter('rankingMode', 'top-rated')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                filters.rankingMode === 'top-rated' ? 'bg-white text-amber-600 shadow-sm' : 'text-brandText-secondary hover:text-brandText'
              }`}
            >
              <Award className="w-3.5 h-3.5 text-amber-500" />
              <span>Top Rated</span>
            </button>
          </div>

          <span className="text-xs text-brandText-secondary flex items-center gap-2">
            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Live{lastSyncedAt ? ` • ${lastSyncedAt}` : ''}
            </span>
            <span>{loading ? 'Refreshing...' : `${discoveryData?.totalCount ?? 0} verified venues in ${selectedCity}`}</span>
          </span>
        </div>

        {/* Active Filter Chips */}
        {(activeFilterEntries.length > 0 || searchText.trim()) && (
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border/50">
            <span className="text-[11px] font-bold text-brandText-muted uppercase">Active:</span>
            {searchText.trim() && (
              <button
                type="button"
                onClick={() => setSearchText('')}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-primary/10 text-primary text-[11px] font-bold"
              >
                <span>“{searchText.trim()}”</span>
                <X className="w-3 h-3" />
              </button>
            )}
            {activeFilterEntries.map(([key, val]) => (
              <button
                key={key}
                type="button"
                onClick={() => updateFilter(key, 'all')}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-gray-100 hover:bg-gray-200 text-brandText text-[11px] font-semibold"
              >
                <span>{key}: {val}</span>
                <X className="w-3 h-3" />
              </button>
            ))}
            <button
              type="button"
              onClick={resetAllFilters}
              className="text-[11px] font-extrabold text-primary hover:underline ml-1"
            >
              Clear all
            </button>
          </div>
        )}
      </div>

      {/* Authoritative Error State (NO silent mock substitution!) */}
      {errorMsg && (
        <ErrorState
          title="Could not load Parties & Nightlife"
          message={errorMsg}
          onRetry={loadDiscovery}
        />
      )}

      {/* Artist / DJ / Band Cross-Venue Performance Search Results */}
      {!errorMsg && artistResults?.performances?.length > 0 && (
        <section className="bg-white rounded-3xl border border-primary/20 shadow-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Music2 className="w-5 h-5 text-primary" />
              <h2 className="text-base font-extrabold text-brandText">
                Matching Artist, DJ & Band Performances ({artistResults.performances.length})
              </h2>
            </div>
            <span className="text-[11px] text-brandText-muted">Normalized & alias-matched</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {artistResults.performances.map((perf) => (
              <div
                key={perf.performanceId}
                className="p-4 rounded-2xl bg-gray-50 border border-border/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-extrabold text-primary uppercase">{perf.artistName}</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-white border border-border text-brandText-secondary font-semibold">
                      {perf.artistType}
                    </span>
                  </div>
                  <p className="text-sm font-bold text-brandText truncate">{perf.eventTitle}</p>
                  <p className="text-xs text-brandText-secondary truncate">
                    {perf.venueName} • {perf.locality}, {perf.city}
                  </p>
                  <p className="text-[11px] font-mono text-brandText-secondary">
                    {perf.eventDate} • Doors {perf.doorsOpenTime?.slice(0, 5)} • Set {String(perf.setStartTime).slice(11, 16)}–{String(perf.setEndTime).slice(11, 16)} ({perf.timezone})
                  </p>
                  <p className="text-[10px] text-brandText-muted">
                    {perf.availableTickets} passes left • Status: {perf.eventStatus} • Updated {perf.lastUpdatedAt?.slice(0, 16).replace('T', ' ')}
                  </p>
                </div>
                <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 flex-shrink-0">
                  <span className="text-sm font-black text-brandText">
                    {perf.ticketOptions?.[0] ? formatCurrency(perf.ticketOptions[0].price) : 'View'}
                  </span>
                  <Link
                    to={`/events/nightlife/${perf.eventSlug}/book`}
                    className="px-3.5 py-1.5 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-hover"
                  >
                    Book Set
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Top Ranked Discovery Sections (Trending Near You, Top Rated, Upcoming Near You) */}
      {!loading && !errorMsg && filters.rankingMode === 'all' && (
        <div className="space-y-8">
          {trendingNearYou.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-extrabold text-brandText flex items-center gap-2">
                  <Flame className="w-5 h-5 text-primary" />
                  <span>Trending Near You</span>
                </h2>
                <button
                  type="button"
                  onClick={() => updateFilter('rankingMode', 'trending')}
                  className="text-xs font-bold text-primary hover:underline"
                >
                  View all trending
                </button>
              </div>
              <div className="no-scrollbar flex snap-x snap-mandatory gap-5 overflow-x-auto pb-2">
                {trendingNearYou.slice(0, 3).map((item, index) => (
                  <div key={`trend-${item.id}`} className="w-[min(86vw,360px)] shrink-0 snap-start">
                    <NightlifeVenueCard item={item} animationIndex={index} onSaveToggle={handleSaveToggle} onPreview={setPreviewVenue} onPlanSquad={setSquadVenue} />
                  </div>
                ))}
              </div>
            </section>
          )}

          {topRated.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-extrabold text-brandText flex items-center gap-2">
                  <Award className="w-5 h-5 text-amber-500" />
                  <span>Top Rated (Verified Attendees)</span>
                </h2>
                <button
                  type="button"
                  onClick={() => updateFilter('rankingMode', 'top-rated')}
                  className="text-xs font-bold text-primary hover:underline"
                >
                  View all top rated
                </button>
              </div>
              <div className="no-scrollbar flex snap-x snap-mandatory gap-5 overflow-x-auto pb-2">
                {topRated.slice(0, 3).map((item, index) => (
                  <div key={`top-${item.id}`} className="w-[min(86vw,360px)] shrink-0 snap-start">
                    <NightlifeVenueCard item={item} animationIndex={index} onSaveToggle={handleSaveToggle} onPreview={setPreviewVenue} onPlanSquad={setSquadVenue} />
                  </div>
                ))}
              </div>
            </section>
          )}

          {upcomingNearYou.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-extrabold text-brandText flex items-center gap-2">
                  <Clock className="w-5 h-5 text-primary" />
                  <span>Upcoming Near You</span>
                </h2>
              </div>
              <div className="no-scrollbar flex snap-x snap-mandatory gap-5 overflow-x-auto pb-2">
                {upcomingNearYou.slice(0, 3).map((item, index) => (
                  <div key={`upc-${item.id}`} className="w-[min(86vw,360px)] shrink-0 snap-start">
                    <NightlifeVenueCard item={item} animationIndex={index} onSaveToggle={handleSaveToggle} onPreview={setPreviewVenue} onPlanSquad={setSquadVenue} />
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {!errorMsg && (
        <div id="nightlife-results" className="space-y-4" style={{ scrollMarginTop: '180px' }}>
          <h2 className="text-lg font-extrabold text-brandText">
            {filters.rankingMode === 'trending'
              ? `Trending Nightlife in ${selectedCity}`
              : filters.rankingMode === 'top-rated'
              ? `Top Rated Venues in ${selectedCity}`
              : `All Pubs, Lounges & Nightlife in ${selectedCity}`}
          </h2>

          {loading ? (
            <EventCardSkeleton count={6} viewMode={viewMode} />
          ) : items.length === 0 ? (
            <EmptyState
              title="No nightlife venues match your filters"
              description="Try adjusting your date range, venue setting, music genre, or clearing filters to see all available pubs and events."
              actionLabel="Reset All Filters"
              onAction={resetAllFilters}
              icon={SlidersHorizontal}
            />
          ) : (
            <div
              className={
                viewMode === 'list'
                  ? 'space-y-4'
                  : 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5'
              }
            >
              {resultEntries.map((entry) => (
                entry.type === 'sponsored' ? (
                  <NightlifeSponsoredCard
                    key={`sponsored-${entry.item.id}`}
                    item={entry.item}
                    city={selectedCity}
                    onDismiss={hideAd}
                    onClick={handleSponsoredClick}
                  />
                ) : (
                  <NightlifeVenueCard
                    key={entry.item.id}
                    item={entry.item}
                    animationIndex={entry.index}
                    viewMode={viewMode}
                    onSaveToggle={handleSaveToggle}
                    onPreview={setPreviewVenue}
                    onPlanSquad={setSquadVenue}
                  />
                )
              ))}
            </div>
          )}
        </div>
      )}

      {/* Quick Preview Modal & Nightlife Squad Booking Modal */}
      <NightlifeQuickViewModal
        venue={previewVenue}
        isOpen={!!previewVenue}
        onClose={() => setPreviewVenue(null)}
        onPlanSquad={(v) => setSquadVenue(v)}
      />
      <NightlifeSquadModal
        venue={squadVenue}
        isOpen={!!squadVenue}
        onClose={() => setSquadVenue(null)}
      />
      <NightlifeFloatingPromo />
    </div>
  );
}

