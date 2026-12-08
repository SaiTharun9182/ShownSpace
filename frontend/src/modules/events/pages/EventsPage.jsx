import React, { useState, useEffect } from 'react';
import { useSearchParams, Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Filter,
  Sparkles,
  Flame,
  Smile,
  Music,
  Baby,
  Gift,
  Film,
  Tag,
  Calendar,
  Users,
  Clock,
  Compass,
  ArrowRight,
  Command
} from 'lucide-react';
import { FeaturedCarousel } from '../components/events/FeaturedCarousel';
import { CategoryChips } from '../components/events/CategoryChips';
import { EventFilters } from '../components/events/EventFilters';
import { MobileFilterDrawer } from '../components/events/MobileFilterDrawer';
import { EventGrid } from '../components/events/EventGrid';
import { SortDropdown } from '../components/events/SortDropdown';
import { LanguageDropdown } from '../components/events/LanguageDropdown';
import { TodayRunningToggle } from '../components/events/TodayRunningToggle';
import { ViewToggle } from '../components/events/ViewToggle';
import { RecentlyViewed } from '../components/events/RecentlyViewed';
import { AdBanner } from '../components/ads/AdBanner';
import { AnimatedCounter } from '../components/common/AnimatedCounter';
import { EventCardSkeleton } from '../components/common/LoadingSkeleton';
import { eventsService } from '../services/eventsService';
import { adsService } from '../services/adsService';
import { useAppStore } from '../store/appStore';
import { useRoomsStore } from '../store/roomsStore';
import { GiftCardsHub } from '../components/events/GiftCardsHub';
import { CouponsOffersSection } from '../components/events/CouponsOffersSection';
import { CitySelector } from '../components/layout/CitySelector';
import { SearchBar } from '../components/layout/SearchBar';

export function EventsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { selectedCity, viewMode, toggleCommandPalette } = useAppStore();
  const { rooms } = useRoomsStore();

  const [loading, setLoading] = useState(true);
  const [featuredEvents, setFeaturedEvents] = useState([]);
  const [filteredEvents, setFilteredEvents] = useState([]);
  const [bannerAd, setBannerAd] = useState(null);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  // Sub-navigation tab inside Events: All Events | Movies & Film Events | Shows & Promotions | Upcoming Events
  const activeTab = searchParams.get('tab') || 'all';

  // Filter state
  const currentCategory = searchParams.get('category') || 'all';
  const currentSearch = searchParams.get('search') || '';
  const currentSort = searchParams.get('sort') || 'relevance';
  const currentPrice = searchParams.get('price') || 'all';
  const currentFormat = searchParams.get('format') || 'all';
  const currentLanguage = searchParams.get('language') || 'all';
  const currentDate = searchParams.get('date') || 'all';

  const filters = {
    category: currentCategory,
    price: currentPrice,
    format: currentFormat,
    language: currentLanguage,
    date: currentDate,
    search: currentSearch,
    sort: currentSort
  };

  const handleSubTabChange = (tabId) => {
    const next = new URLSearchParams(searchParams);
    if (tabId === 'all') {
      next.delete('tab');
    } else {
      next.set('tab', tabId);
    }
    setSearchParams(next);
  };

  const handleFilterChange = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value === 'all' || !value) {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    setSearchParams(next);
  };

  const handleResetFilters = () => {
    const next = new URLSearchParams();
    if (activeTab !== 'all') {
      next.set('tab', activeTab);
    }
    setSearchParams(next);
  };

  // Fetch events when filters or city or sub-tab changes
  useEffect(() => {
    let isMounted = true;
    setLoading(true);

    async function loadData() {
      try {
        let categoryQuery = currentCategory !== 'all' ? currentCategory : undefined;

        // Sub-navigation category routing
        if (!categoryQuery) {
          if (activeTab === 'movies') categoryQuery = 'screening';
          else if (activeTab === 'shows') categoryQuery = 'comedy-shows';
        }

        const [featured, list, ads] = await Promise.all([
          eventsService.getFeaturedEvents(),
          eventsService.getEvents({
            city: selectedCity,
            category: categoryQuery,
            search: currentSearch,
            sort: currentSort,
            priceRange: currentPrice !== 'all' ? currentPrice : undefined,
            format: currentFormat !== 'all' ? currentFormat : undefined,
            language: currentLanguage !== 'all' ? currentLanguage : undefined,
            date: activeTab === 'upcoming' ? 'this-weekend' : (currentDate !== 'all' ? currentDate : undefined)
          }),
          adsService.getTargetedAds({
            pageType: 'events',
            city: selectedCity,
            category: categoryQuery || currentCategory,
            size: 'banner'
          })
        ]);

        if (isMounted) {
          // If sub-tab is 'movies', supplement with any movie/film/sci-fi tags
          let finalEvents = list;
          if (activeTab === 'movies' && currentCategory === 'all') {
            const allEvts = await eventsService.getAllEvents();
            finalEvents = allEvts.filter(
              (e) =>
                e.category.slug === 'screening' ||
                e.tags?.some((t) => t.toLowerCase().includes('cinema') || t.toLowerCase().includes('movie'))
            );
          } else if (activeTab === 'shows' && currentCategory === 'all') {
            const allEvts = await eventsService.getAllEvents();
            finalEvents = allEvts.filter(
              (e) =>
                e.category.slug === 'comedy-shows' ||
                e.category.slug === 'music-shows' ||
                e.category.slug === 'performances'
            );
          }

          setFeaturedEvents(featured);
          setFilteredEvents(finalEvents);
          setBannerAd(ads[0] || null);
          setLoading(false);
        }
      } catch (err) {
        console.error('Failed to load events data', err);
        if (isMounted) setLoading(false);
      }
    }

    loadData();
    return () => {
      isMounted = false;
    };
  }, [
    activeTab,
    selectedCity,
    currentCategory,
    currentSearch,
    currentSort,
    currentPrice,
    currentFormat,
    currentLanguage,
    currentDate
  ]);

  const isFiltering =
    currentCategory !== 'all' ||
    currentSearch !== '' ||
    currentPrice !== 'all' ||
    currentFormat !== 'all' ||
    currentLanguage !== 'all' ||
    currentDate !== 'all' ||
    currentSort !== 'relevance';

  // Sub-navigation configuration:
  // - All Events
  // - Movies & Film Events
  // - Shows & Promotions
  // - Upcoming Events
  const subNavTabs = [
    { id: 'all', label: 'All Events', icon: Compass },
    { id: 'movies', label: 'Movies & Film Events', icon: Film },
    { id: 'shows', label: 'Shows & Promotions', icon: Sparkles },
    { id: 'coupons', label: 'Coupons & Offers', icon: Tag },
    { id: 'giftcards', label: 'Gift Cards', icon: Gift },
    { id: 'upcoming', label: 'Upcoming Events', icon: Clock }
  ];

  return (
    <div className="space-y-6">
      <div className="grid items-center gap-3 md:grid-cols-[auto_minmax(0,1fr)_auto]">
        <div className="flex min-h-11 items-center rounded-xl border border-border/70 bg-surface px-2 focus-within:border-primary">
          <CitySelector />
        </div>
        <SearchBar className="w-full min-w-0" />
        <button
          type="button"
          onClick={toggleCommandPalette}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border/70 bg-surface px-3 text-xs font-semibold text-brandText-secondary transition hover:bg-gray-100 hover:text-brandText"
          title="Search everything with Ctrl+K"
        >
          <Command className="h-4 w-4 text-primary" />
          <span>Search everything</span>
          <kbd className="rounded border border-border px-1.5 py-0.5 font-mono text-[10px]">Ctrl+K</kbd>
        </button>
      </div>

      {/* Top Events Sub-Navigation Bar */}
      <div className="bg-white rounded-2xl border border-border/80 p-2 shadow-xs flex items-center gap-1.5 overflow-x-auto scrollbar-none">
        {subNavTabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleSubTabChange(tab.id)}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                isActive
                  ? 'bg-primary text-white shadow-sm'
                  : 'bg-white text-brandText-secondary hover:text-brandText hover:bg-gray-100 border border-transparent'
              }`}
            >
              <Icon className="w-3.5 h-3.5 flex-shrink-0" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB-SPECIFIC VIEWS */}
      {activeTab === 'giftcards' ? (
        <GiftCardsHub />
      ) : activeTab === 'coupons' || activeTab === 'offers' ? (
        <CouponsOffersSection />
      ) : (
        /* STANDARD EVENTS DISCOVERY MODULE */
        <div className="space-y-8">
          {/* Sub-tab headline banner if filtering by category sub-tab */}
          {activeTab !== 'all' && (
            <div className="p-4 rounded-2xl bg-gradient-to-r from-gray-50 to-primary-50/20 border border-border flex items-center justify-between">
              <div>
                <h2 className="text-base font-extrabold text-brandText capitalize">
                  {subNavTabs.find((t) => t.id === activeTab)?.label} in {selectedCity}
                </h2>
                <p className="text-xs text-brandText-secondary">
                  Showing curated selections for your entertainment plans
                </p>
              </div>
            </div>
          )}

          {/* If Shows & Promotions tab, also include Coupons Section banner */}
          {activeTab === 'shows' && (
            <div className="pt-2">
              <CouponsOffersSection />
            </div>
          )}

          {/* 1. Featured Hero Carousel (Only shown when on All Events and not actively filtering by query) */}
          {activeTab === 'all' && !isFiltering && featuredEvents.length > 0 && (
            <FeaturedCarousel events={featuredEvents} />
          )}

          {/* 2. Sticky Category Chips Bar (when on All Events) */}
          {activeTab === 'all' && (
            <div>
              <div className="flex items-center justify-between mb-1">
                <h2 className="text-xl font-extrabold text-brandText tracking-tight">
                  Discover Experiences in <span className="text-primary">{selectedCity}</span>
                </h2>
              </div>
              <CategoryChips
                selectedCategory={currentCategory}
                onSelectCategory={(slug) => handleFilterChange('category', slug)}
              />
              {currentCategory === 'parties' && (
                <div className="mt-3 p-4 rounded-2xl bg-gradient-to-r from-primary-50 to-amber-50 border border-primary/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-extrabold text-brandText">
                      Looking for Pubs, Rooftop Lounges, DJ Nights &amp; Table Reservations?
                    </p>
                    <p className="text-[11px] text-brandText-secondary">
                      Explore the full Parties &amp; Nightlife hub with artist set times, live table availability, and verified attendee reviews.
                    </p>
                  </div>
                  <Link
                    to="/events/parties-nightlife"
                    className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-hover inline-flex items-center gap-1.5 flex-shrink-0"
                  >
                    <span>Open Parties &amp; Nightlife</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              )}
            </div>
          )}

          {/* 3. Mobile / Tablet Slim Inline Sponsored Ad Banner */}
          <div className="xl:hidden">
            {bannerAd && <AdBanner ad={bannerAd} />}
          </div>

          {/* 4. Controls Bar: Filter Drawer Button (mobile), Results Count, Today Running, Languages, Sort, View Toggle */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-3 border-b border-border/60">
            <div className="flex items-center gap-3">
              {/* Mobile Filter Drawer Trigger */}
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(true)}
                className="lg:hidden flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-border text-xs font-semibold text-brandText shadow-xs hover:bg-gray-50 transition-colors"
              >
                <Filter className="w-3.5 h-3.5 text-primary" />
                <span>Filters</span>
              </button>

              <p className="text-xs text-brandText-secondary">
                Showing <AnimatedCounter value={filteredEvents.length} /> experiences available
              </p>
            </div>

            {/* Sort & Filter Action Controls */}
            <div className="flex flex-wrap items-center gap-2.5 self-start md:self-auto">
              {/* Quick Toggle: Running Today */}
              <TodayRunningToggle
                isRunningToday={currentDate === 'today'}
                onToggle={() => handleFilterChange('date', currentDate === 'today' ? 'all' : 'today')}
              />

              {/* Languages Selector */}
              <LanguageDropdown
                languageValue={currentLanguage}
                onLanguageChange={(val) => handleFilterChange('language', val)}
              />

              {/* Sort Dropdown */}
              <SortDropdown
                sortValue={currentSort}
                onSortChange={(val) => handleFilterChange('sort', val)}
              />

              {/* Grid vs List View Toggle */}
              <ViewToggle />
            </div>
          </div>

          {/* 5. Main Content Area with Desktop Filter Sidebar & Results Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 items-start">
            {/* Desktop Filter Sidebar */}
            <div className="hidden lg:block lg:col-span-1 sticky top-24">
              <EventFilters
                filters={filters}
                onFilterChange={handleFilterChange}
                onResetFilters={handleResetFilters}
                totalResultsCount={filteredEvents.length}
              />
            </div>

            {/* Results Grid / List */}
            <div className="lg:col-span-3">
              {loading ? (
                <EventCardSkeleton count={6} viewMode={viewMode} />
              ) : (
                <EventGrid
                  events={filteredEvents}
                  viewMode={viewMode}
                  onResetFilters={handleResetFilters}
                />
              )}
            </div>
          </div>

          {/* 6. Recently Viewed strip */}
          <RecentlyViewed />

          {/* Mobile Filter Drawer */}
          <MobileFilterDrawer
            isOpen={mobileDrawerOpen}
            onClose={() => setMobileDrawerOpen(false)}
            filters={filters}
            onFilterChange={handleFilterChange}
            onResetFilters={handleResetFilters}
            totalResultsCount={filteredEvents.length}
          />
        </div>
      )}
    </div>
  );
}

