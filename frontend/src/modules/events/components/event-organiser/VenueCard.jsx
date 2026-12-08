import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Star, Users, ArrowRight } from 'lucide-react';

const formatPrice = (price) => `₹${Number(price).toLocaleString('en-IN')}`;

export function VenueCard({ venue }) {
  return (
    <article className="overflow-hidden rounded-2xl border border-border bg-white shadow-card transition hover:-translate-y-0.5 hover:shadow-card-hover">
      <Link to={`/event-organiser/venues/${venue.slug}`} className="group relative block h-52 overflow-hidden">
        <img src={venue.image} alt={venue.name} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
        <span className="absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1 text-[11px] font-bold capitalize text-brandText shadow-sm">
          {venue.spaceType || `${venue.type} venue`}
        </span>
        <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-xs font-bold text-brandText shadow-sm">
          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /> {venue.rating}
        </span>
      </Link>
      <div className="space-y-3 p-4">
        <div>
          <Link to={`/event-organiser/venues/${venue.slug}`} className="text-base font-extrabold text-brandText hover:text-primary">
            {venue.name}
          </Link>
          <p className="mt-1 flex items-center gap-1 text-xs text-brandText-secondary"><MapPin className="h-3.5 w-3.5" />{venue.area}, {venue.city}</p>
        </div>
        <div className="flex items-center justify-between border-t border-border-light pt-3 text-xs text-brandText-secondary">
          <span className="flex items-center gap-1"><Users className="h-3.5 w-3.5" /> Up to {venue.capacity.toLocaleString('en-IN')} people</span>
          <span className="text-right"><strong className="block text-sm text-brandText">{formatPrice(venue.startingPrice)}</strong><small>starting price</small></span>
        </div>
        <Link
          to={`/event-organiser/book/${venue.slug}`}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-xs font-bold text-white transition hover:bg-primary-hover"
        >
          Check Availability <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </article>
  );
}
