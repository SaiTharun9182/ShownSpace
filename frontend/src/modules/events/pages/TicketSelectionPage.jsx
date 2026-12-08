import React, { useState, useEffect } from 'react';
import { useParams, useSearchParams, Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, AlertCircle } from 'lucide-react';
import { eventsService } from '../services/eventsService';
import { StepIndicator } from '../components/booking/StepIndicator';
import { TicketSelector } from '../components/booking/TicketSelector';
import { DetailsSkeleton } from '../components/common/LoadingSkeleton';

export function TicketSelectionPage() {
  const { slug } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [event, setEvent] = useState(null);

  const initialTierId = searchParams.get('tier');

  useEffect(() => {
    let isMounted = true;
    setLoading(true);

    async function loadEvent() {
      try {
        const found = await eventsService.getEventBySlug(slug);
        if (isMounted) {
          setEvent(found || null);
          setLoading(false);
        }
      } catch (err) {
        console.error('Failed to load event for ticketing', err);
        if (isMounted) setLoading(false);
      }
    }

    loadEvent();
    return () => {
      isMounted = false;
    };
  }, [slug]);

  if (loading) return <DetailsSkeleton />;

  if (!event) {
    return (
      <div className="py-16 text-center space-y-4">
        <h2 className="text-xl font-bold text-brandText">Event Not Found</h2>
        <Link to="/events" className="text-xs font-bold text-primary">
          Back to Events Discovery
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-16">
      {/* Back button */}
      <div>
        <Link
          to={`/events/${event.slug}`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-brandText-secondary hover:text-primary transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Event Details</span>
        </Link>
      </div>

      {/* Header Banner */}
      <div className="text-center space-y-1">
        <span className="text-xs font-bold uppercase tracking-wider text-primary">
          Step 1 of 3
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-brandText">
          Select Your Passes
        </h1>
        <p className="text-xs text-brandText-secondary">
          {event.title} • {event.city}
        </p>
      </div>

      {/* Step Indicator */}
      <StepIndicator currentStep={1} />

      {/* Ticket Selection Component */}
      <TicketSelector event={event} initialTierId={initialTierId} />
    </div>
  );
}
