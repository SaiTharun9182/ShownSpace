import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Sparkles, Filter } from 'lucide-react';
import { CATEGORIES } from '../data/categories';
import { eventsService } from '../services/eventsService';
import { EventGrid } from '../components/events/EventGrid';
import { SortDropdown } from '../components/events/SortDropdown';
import { LanguageDropdown } from '../components/events/LanguageDropdown';
import { TodayRunningToggle } from '../components/events/TodayRunningToggle';
import { ViewToggle } from '../components/events/ViewToggle';
import { EventCardSkeleton } from '../components/common/LoadingSkeleton';
import { useAppStore } from '../store/appStore';

export function CategoryPage() {
  const { slug } = useParams();
  const { selectedCity, viewMode } = useAppStore();

  const [loading, setLoading] = useState(true);
  const [events, setEvents] = useState([]);
  const [sort, setSort] = useState('relevance');
  const [language, setLanguage] = useState('all');
  const [date, setDate] = useState('all');

  const category = CATEGORIES.find((c) => c.slug === slug) || {
    name: slug ? slug.replace(/-/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase()) : 'Category',
    description: 'Explore curated events and experiences.',
    slug
  };

  useEffect(() => {
    let isMounted = true;
    setLoading(true);

    async function loadCategoryEvents() {
      try {
        const list = await eventsService.getEvents({
          city: selectedCity,
          category: slug,
          sort,
          language: language !== 'all' ? language : undefined,
          date: date !== 'all' ? date : undefined
        });

        if (isMounted) {
          setEvents(list);
          setLoading(false);
        }
      } catch (err) {
        console.error('Failed to load category events', err);
        if (isMounted) setLoading(false);
      }
    }

    loadCategoryEvents();
    return () => {
      isMounted = false;
    };
  }, [slug, selectedCity, sort, language, date]);

  return (
    <div className="space-y-6">
      {/* Back button and Category Header */}
      <div>
        <Link
          to="/events"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-brandText-secondary hover:text-primary transition-colors mb-3"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>All Events</span>
        </Link>

        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-border/80 shadow-card flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1 max-w-2xl">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-primary">
                Category Spotlight
              </span>
              <span className="text-xs text-brandText-muted">•</span>
              <span className="text-xs font-semibold text-brandText-secondary">{selectedCity}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-brandText tracking-tight">
              {category.name} in {selectedCity}
            </h1>
            <p className="text-xs sm:text-sm text-brandText-secondary leading-relaxed pt-1">
              {category.description}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 self-start lg:self-auto">
            <TodayRunningToggle
              isRunningToday={date === 'today'}
              onToggle={() => setDate(date === 'today' ? 'all' : 'today')}
            />
            <LanguageDropdown
              languageValue={language}
              onLanguageChange={setLanguage}
            />
            <SortDropdown sortValue={sort} onSortChange={setSort} />
            <ViewToggle />
          </div>
        </div>
      </div>

      {/* Grid or Skeletons */}
      <div>
        {loading ? (
          <EventCardSkeleton count={4} viewMode={viewMode} />
        ) : (
          <EventGrid
            events={events}
            viewMode={viewMode}
            emptyMessage={`No ${category.name} events found in ${selectedCity} right now. Switch cities or explore all categories.`}
          />
        )}
      </div>
    </div>
  );
}
