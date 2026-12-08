import React from 'react';
import { MapPin, Navigation, Car, Accessibility, ShieldCheck, Wifi, Coffee, ExternalLink } from 'lucide-react';

const facilityIconMap = {
  Car,
  Accessibility,
  ShieldCheck,
  Wifi,
  Coffee
};

export function VenueCard({ venue, neighborhood, city, address, facilities = [] }) {
  const encodedAddress = encodeURIComponent(`${venue}, ${address || ''}, ${city}`);
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodedAddress}`;

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-bold text-brandText tracking-tight">Venue & Location</h3>

      <div className="bg-white p-6 rounded-3xl border border-border/80 shadow-card space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h4 className="text-base font-bold text-brandText flex items-center gap-2">
              <MapPin className="w-5 h-5 text-primary flex-shrink-0" />
              {venue}
            </h4>
            <p className="text-xs text-brandText-secondary pl-7 leading-relaxed">
              {address}
            </p>
          </div>

          <a
            href={mapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-xs font-semibold text-brandText transition-colors flex-shrink-0 self-start sm:self-auto"
          >
            <Navigation className="w-4 h-4 text-primary" />
            Open in Google Maps
            <ExternalLink className="w-3 h-3 text-brandText-muted ml-0.5" />
          </a>
        </div>

        {facilities.length > 0 && (
          <div className="pt-4 border-t border-border/60">
            <h5 className="text-xs font-bold uppercase tracking-wider text-brandText-muted mb-3">
              Venue Amenities & Facilities
            </h5>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {facilities.map((fac, idx) => {
                const IconComponent = facilityIconMap[fac.icon] || MapPin;
                return (
                  <div
                    key={idx}
                    className="flex items-center gap-2 p-2.5 rounded-xl bg-gray-50 border border-border/50 text-xs text-brandText font-medium"
                  >
                    <IconComponent className="w-4 h-4 text-primary flex-shrink-0" />
                    <span className="truncate">{fac.name}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
