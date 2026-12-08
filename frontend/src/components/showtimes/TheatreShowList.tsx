import React from 'react';
import { TheatreShows, Show, Theatre } from '../../types';
import { ShowtimePill } from './ShowtimePill';
import { MapPin, Navigation, CloudSun, CheckCircle2 } from 'lucide-react';
import { Badge } from '../ui/Badge';

interface TheatreShowListProps {
  theatreShows: TheatreShows[];
  onSelectShow: (show: Show) => void;
  onOpenCompanion: (theatre: Theatre, showTime?: string) => void;
  userCoords: { latitude: number; longitude: number };
  isIsolatedView?: boolean;
}

export const TheatreShowList: React.FC<TheatreShowListProps> = ({
  theatreShows,
  onSelectShow,
  onOpenCompanion,
  userCoords,
  isIsolatedView = false,
}) => {
  // Calculate approximate distance for badge
  const calculateDistance = (theatreLat: number, theatreLon: number) => {
    const R = 6371;
    const dLat = ((theatreLat - userCoords.latitude) * Math.PI) / 180;
    const dLon = ((theatreLon - userCoords.longitude) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((userCoords.latitude * Math.PI) / 180) *
        Math.cos((theatreLat * Math.PI) / 180) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return (R * c).toFixed(1);
  };

  if (theatreShows.length === 0) {
    return (
      <div className="py-16 text-center bg-slate-900/40 rounded-3xl border border-slate-800/80 my-6">
        <MapPin className="w-12 h-12 text-slate-600 mx-auto mb-3" />
        <h3 className="text-lg font-bold text-slate-300">No showtimes found</h3>
        <p className="text-sm text-slate-500 mt-1">
          Try selecting another date or switching to another city.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {theatreShows.map((item) => {
        const theatre: Theatre = {
          id: item.theatreId,
          name: item.theatreName,
          city: item.city,
          address: item.address,
          latitude: item.latitude,
          longitude: item.longitude,
          amenities: item.amenities,
          cancellationAvailable: item.cancellationAvailable,
        };

        const distance = calculateDistance(item.latitude, item.longitude);
        const firstShowTime = item.shows[0]?.showTime;

        return (
          <div
            key={item.theatreId}
            className={`p-5 bg-slate-900/80 border rounded-2xl shadow-lg transition-all duration-300 ${
              isIsolatedView
                ? 'border-cyan-500/60 ring-2 ring-cyan-500/20 shadow-cyan-950/40 bg-slate-900/95'
                : 'border-slate-800 hover:border-slate-700/80'
            }`}
          >
            {/* Theatre Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-slate-800/60">
              
              <div className="flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-extrabold text-base sm:text-lg text-white">
                    {item.theatreName}
                  </h3>
                  <Badge variant="outline" className="border-cyan-800/60 text-cyan-400 bg-cyan-950/30 gap-1 text-[11px]">
                    <Navigation className="w-2.5 h-2.5" />
                    ~{distance} km away
                  </Badge>
                  {item.cancellationAvailable && (
                    <span className="text-[11px] text-emerald-400 flex items-center gap-1 font-medium">
                      <CheckCircle2 className="w-3 h-3" />
                      Cancellation Available
                    </span>
                  )}
                  {isIsolatedView && (
                    <Badge variant="primary" className="bg-rose-500/20 text-rose-300 border-rose-500/30 text-[10px]">
                      Selected Venue
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-slate-400 mt-1 line-clamp-1">{item.address}</p>
                
                {/* Amenities */}
                {item.amenities && (
                  <div className="flex items-center gap-2 mt-2 text-[11px] text-slate-400 flex-wrap">
                    <span className="text-slate-500">Venue Highlights:</span>
                    {item.amenities.split(',').slice(0, 3).map((a, i) => (
                      <span key={i} className="bg-slate-800/80 px-2 py-0.5 rounded text-slate-300">
                        {a.trim()}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Pre-Show Companion In-Tab CTA Button */}
              <div className="flex items-center gap-2">
                <button
                  onClick={() => onOpenCompanion(theatre, firstShowTime)}
                  className={`w-full md:w-auto flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all duration-200 shadow-md group ${
                    isIsolatedView
                      ? 'bg-gradient-to-r from-cyan-600 to-rose-600 text-white border border-cyan-400 ring-2 ring-cyan-500/20 shadow-cyan-900/50'
                      : 'bg-gradient-to-r from-cyan-950/80 via-slate-900 to-rose-950/80 hover:from-cyan-900 hover:to-rose-900 border border-cyan-800/60 hover:border-rose-500 text-slate-200 hover:text-white'
                  }`}
                  aria-expanded={isIsolatedView}
                  title={isIsolatedView ? "Viewing Live Travel & Weather Companion" : "Open Travel & Weather Hub"}
                >
                  <Navigation className={`w-3.5 h-3.5 text-cyan-400 transition-transform ${isIsolatedView ? 'rotate-45' : 'group-hover:scale-110'}`} />
                  <span>{isIsolatedView ? 'Travel & Weather Active' : 'Travel & Weather Hub'}</span>
                  <CloudSun className="w-3.5 h-3.5 text-amber-400 ml-0.5" />
                </button>
              </div>

            </div>

            {/* Showtimes Grid */}
            <div className="pt-4">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5 block">
                Available Showtimes:
              </span>
              <div className="flex items-center gap-3 flex-wrap">
                {item.shows.map((show) => (
                  <ShowtimePill
                    key={show.id}
                    show={show}
                    onSelect={onSelectShow}
                    onCompanionOpen={() => onOpenCompanion(theatre, show.showTime)}
                  />
                ))}
              </div>
            </div>

          </div>
        );
      })}
    </div>
  );
};
