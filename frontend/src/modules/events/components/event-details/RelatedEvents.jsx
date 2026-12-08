import React from 'react';
import { EventCard } from '../events/EventCard';
import { Sparkles } from 'lucide-react';

export function RelatedEvents({ relatedEvents = [] }) {
  if (!relatedEvents || relatedEvents.length === 0) return null;

  return (
    <div className="space-y-4 pt-6 border-t border-border">
      <div className="flex items-center gap-2">
        <Sparkles className="w-5 h-5 text-primary" />
        <h3 className="text-xl font-bold text-brandText tracking-tight">
          You May Also Like
        </h3>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {relatedEvents.map((evt) => (
          <EventCard key={evt.id} event={evt} viewMode="grid" />
        ))}
      </div>
    </div>
  );
}
