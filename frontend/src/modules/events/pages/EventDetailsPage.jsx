import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, ChevronDown, ChevronUp, Share2, Heart, Sparkles, AlertCircle } from 'lucide-react';
import { eventsService } from '../services/eventsService';
import { EventDetailsHero } from '../components/event-details/EventDetailsHero';
import { EventInfoPanel } from '../components/event-details/EventInfoPanel';
import { EventHighlights } from '../components/event-details/EventHighlights';
import { PerformerList } from '../components/event-details/PerformerList';
import { EventSchedule } from '../components/event-details/EventSchedule';
import { VenueCard } from '../components/event-details/VenueCard';
import { FAQAccordion } from '../components/event-details/FAQAccordion';
import { RelatedEvents } from '../components/event-details/RelatedEvents';
import { ImageGallery } from '../components/event-details/ImageGallery';
import { EventOffersCard } from '../components/event-details/EventOffersCard';
import { DetailsSkeleton } from '../components/common/LoadingSkeleton';
import { useAppStore } from '../store/appStore';

export function EventDetailsPage() {
  const { slug } = useParams();
  const { addRecentlyViewed } = useAppStore();

  const [loading, setLoading] = useState(true);
  const [event, setEvent] = useState(null);
  const [relatedEvents, setRelatedEvents] = useState([]);
  const [aboutExpanded, setAboutExpanded] = useState(false);

  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });

    async function loadEventData() {
      try {
        const found = await eventsService.getEventBySlug(slug);
        if (isMounted) {
          if (found) {
            setEvent(found);
            addRecentlyViewed(found);

            // Load related events
            const related = await eventsService.getRelatedEvents(
              found.id,
              found.category.slug,
              found.city
            );
            if (isMounted) setRelatedEvents(related);
          } else {
            setEvent(null);
          }
          setLoading(false);
        }
      } catch (err) {
        console.error('Failed to load event details', err);
        if (isMounted) setLoading(false);
      }
    }

    loadEventData();
    return () => {
      isMounted = false;
    };
  }, [slug]);

  if (loading) {
    return <DetailsSkeleton />;
  }

  // If slug is unknown, render 404 state
  if (!event) {
    return (
      <div className="py-16 text-center space-y-4 max-w-md mx-auto">
        <div className="w-16 h-16 rounded-2xl bg-rose-50 text-rose-500 mx-auto flex items-center justify-center">
          <AlertCircle className="w-8 h-8" />
        </div>
        <h2 className="text-2xl font-bold text-brandText">Event Not Found</h2>
        <p className="text-xs text-brandText-secondary leading-relaxed">
          The event you are looking for does not exist or may have expired.
        </p>
        <Link
          to="/events"
          className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-hover transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Browse All Events
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-16">
      {/* Back to Events Nav */}
      <div>
        <Link
          to="/events"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-brandText-secondary hover:text-primary transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Discovery</span>
        </Link>
      </div>

      {/* Hero Header Area */}
      <EventDetailsHero event={event} />

      {/* Main Body: 2 Columns on Desktop (Content Left, Sticky Booking Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* Left 2 Cols: Details Sections */}
        <div className="lg:col-span-2 space-y-8">
          {/* About The Event */}
          <section className="bg-white p-6 sm:p-8 rounded-3xl border border-border/80 shadow-card space-y-4">
            <h3 className="text-lg font-bold text-brandText tracking-tight">
              About the Event
            </h3>
            <div
              className={`text-xs sm:text-sm text-brandText-secondary leading-relaxed space-y-3 ${
                !aboutExpanded ? 'line-clamp-4' : ''
              }`}
            >
              <p>{event.description}</p>
              <p>
                Join thousands of passionate fans in an atmosphere charged with world-class production, curated acoustics, and extraordinary entertainment. Early reservations are recommended as sample inventory sells fast.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setAboutExpanded(!aboutExpanded)}
              className="text-xs font-bold text-primary hover:text-primary-hover inline-flex items-center gap-1 transition-colors pt-1"
            >
              {aboutExpanded ? (
                <>
                  <span>Show Less</span>
                  <ChevronUp className="w-4 h-4" />
                </>
              ) : (
                <>
                  <span>Read More</span>
                  <ChevronDown className="w-4 h-4" />
                </>
              )}
            </button>
          </section>

          {/* Highlights */}
          <EventHighlights highlights={event.highlights} />

          {/* Performers / Artists */}
          <PerformerList performers={event.performers} />

          {/* Event Offers & Promo Codes */}
          <EventOffersCard event={event} />

          {/* Schedule / Timeline */}
          <EventSchedule schedule={event.schedule} />

          {/* Image Gallery */}
          <ImageGallery images={event.gallery} title={event.title} />

          {/* Venue Info */}
          <VenueCard
            venue={event.venue}
            neighborhood={event.neighborhood}
            city={event.city}
            address={event.address}
            facilities={event.venueFacilities}
          />

          {/* FAQs */}
          <FAQAccordion faqs={event.faqs} />
        </div>

        {/* Right Col: Desktop Sticky Booking Panel */}
        <div className="self-start lg:sticky lg:top-20 lg:col-span-1">
          <EventInfoPanel event={event} />
        </div>
      </div>

      {/* Related Events Section */}
      <RelatedEvents relatedEvents={relatedEvents} />
    </div>
  );
}
