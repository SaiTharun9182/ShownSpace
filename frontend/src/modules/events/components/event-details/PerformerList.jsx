import React from 'react';
import { User } from 'lucide-react';

export function PerformerList({ performers = [] }) {
  if (!performers || performers.length === 0) return null;

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-bold text-brandText tracking-tight">
        Artists & Performers
      </h3>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {performers.map((artist, idx) => (
          <div
            key={idx}
            className="flex items-center gap-4 p-4 rounded-2xl bg-white border border-border/80 shadow-xs hover:border-gray-300 transition-all"
          >
            <div className="w-14 h-14 rounded-2xl overflow-hidden bg-gray-100 flex-shrink-0 border border-border">
              {artist.image ? (
                <img
                  src={artist.image}
                  alt={artist.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-gray-600">
                  <User className="w-6 h-6" />
                </div>
              )}
            </div>

            <div className="min-w-0">
              <h4 className="text-sm font-bold text-brandText truncate">
                {artist.name}
              </h4>
              <p className="text-xs font-semibold text-primary truncate">
                {artist.role}
              </p>
              {artist.bio && (
                <p className="text-[11px] text-brandText-secondary line-clamp-1 mt-0.5">
                  {artist.bio}
                </p>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
