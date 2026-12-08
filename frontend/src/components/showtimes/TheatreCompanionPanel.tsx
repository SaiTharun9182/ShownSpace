import React, { useEffect, useState } from 'react';
import { useStore } from '../../store/useStore';
import { fetchCompanionHub } from '../../services/api';
import { Theatre, CompanionHubData, Movie, Show } from '../../types';
import { CompanionMap } from '../companion/CompanionMap';
import { TravelModeSelector } from '../companion/TravelModeSelector';
import { RouteMetricsCard } from '../companion/RouteMetricsCard';
import { HyperLocalWeatherCard } from '../companion/HyperLocalWeatherCard';
import { ShowtimeForecastWidget } from '../companion/ShowtimeForecastWidget';
import { Skeleton } from '../ui/Skeleton';
import { Badge } from '../ui/Badge';
import { TheatreNavigatorModal } from './TheatreNavigatorModal';
import {
  Navigation,
  Compass,
  Car,
  ParkingSquare,
  Maximize2,
  X,
  RefreshCw,
  Layers,
  MapPinned,
} from 'lucide-react';

interface TheatreCompanionPanelProps {
  theatre: Theatre;
  showTimeStr?: string;
  onClose: () => void;
  selectedMovie: Movie | null;
  selectedShow: Show | null;
}

export const TheatreCompanionPanel: React.FC<TheatreCompanionPanelProps> = ({
  theatre,
  showTimeStr = '19:30',
  onClose,
  selectedMovie,
  selectedShow,
}) => {
  const {
    userLocation,
    travelMode,
    setTravelMode,
    setCompanionDrawerOpen,
    setIsRideModalOpen,
    setIsOriginModalOpen,
    setSelectedTheatre,
  } = useStore();

  const [navOpen, setNavOpen] = useState(false);
  const [hubData, setHubData] = useState<CompanionHubData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch companion logistics dynamically for this specific theatre
  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    setError(null);

    fetchCompanionHub(
      theatre.id,
      userLocation.latitude,
      userLocation.longitude,
      travelMode,
      showTimeStr
    )
      .then((data) => {
        if (isMounted) {
          setHubData(data);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (isMounted) {
          setError(err.message || 'Unable to compute route and weather');
          setLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [theatre.id, userLocation.latitude, userLocation.longitude, travelMode, showTimeStr]);

  const handleOpenFullDrawer = () => {
    setSelectedTheatre(theatre);
    setCompanionDrawerOpen(true);
  };

  return (
    <div className="p-5 sm:p-6 bg-slate-900/95 border border-slate-800 rounded-3xl shadow-2xl backdrop-blur-md animate-in fade-in slide-in-from-right-4 duration-300 space-y-4">
      
      {/* Companion Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-slate-800/70">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-cyan-500/20 via-rose-500/20 to-amber-500/20 border border-cyan-500/30 flex items-center justify-center shadow-md">
            <Compass className="w-4 h-4 text-cyan-400" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h4 className="font-extrabold text-sm sm:text-base text-white">
                Live Travel & Weather Companion
              </h4>
              <Badge variant="primary" size="sm" className="bg-cyan-950/80 text-cyan-300 border-cyan-800 text-[10px]">
                In-Tab Realtime
              </Badge>
            </div>
            <p className="text-xs text-slate-400 mt-0.5 flex items-center gap-1.5 flex-wrap">
              <span>Venue: <strong className="text-slate-200">{theatre.name}</strong></span>
              <span>•</span>
              <span className="text-cyan-400 flex items-center gap-1">
                <Navigation className="w-3 h-3" /> From {userLocation.label.split(',')[0]}
              </span>
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2 self-stretch sm:self-auto justify-end">
          <button
            onClick={() => setNavOpen(true)}
            className="flex items-center gap-1 px-2.5 py-1.5 bg-slate-950 hover:bg-slate-800 border border-slate-800 text-[11px] text-slate-300 hover:text-white rounded-lg transition-all"
            title="Find your way inside the theatre"
          >
            <MapPinned className="w-3 h-3 text-cyan-400" />
            <span className="hidden sm:inline">Inside theatre</span>
          </button>
          <button
            onClick={() => setIsOriginModalOpen(true)}
            className="px-2.5 py-1.5 bg-slate-950 hover:bg-slate-800 border border-slate-800 text-[11px] text-slate-300 hover:text-white rounded-lg transition-all"
            title="Change Origin"
          >
            Change Origin
          </button>
          
          <button
            onClick={handleOpenFullDrawer}
            className="flex items-center gap-1 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 hover:text-white rounded-lg transition-all"
            title="Open Full Screen Drawer"
          >
            <Maximize2 className="w-3 h-3 text-cyan-400" />
            <span className="hidden sm:inline">Full Drawer</span>
          </button>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-white transition-all"
            title="Close Companion Panel"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Travel Mode Selector Bar */}
      <div>
        <TravelModeSelector currentMode={travelMode} onChange={setTravelMode} />
      </div>

      {/* Loading Skeleton */}
      {loading && (
        <div className="space-y-4">
          <Skeleton className="h-[340px] w-full rounded-2xl" />
          <Skeleton className="h-28 w-full rounded-2xl" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <Skeleton className="h-44 w-full rounded-2xl" />
            <Skeleton className="h-44 w-full rounded-2xl" />
          </div>
        </div>
      )}

      {/* Error State */}
      {!loading && error && (
        <div className="p-6 bg-rose-950/20 border border-rose-800/40 rounded-2xl text-center space-y-3">
          <p className="text-xs text-rose-300 font-semibold">{error}</p>
          <button
            onClick={() => {
              setLoading(true);
              fetchCompanionHub(theatre.id, userLocation.latitude, userLocation.longitude, travelMode, showTimeStr)
                .then((d) => { setHubData(d); setLoading(false); })
                .catch(() => setLoading(false));
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-rose-900/60 hover:bg-rose-800 text-rose-100 rounded-lg text-xs font-bold transition-all"
          >
            <RefreshCw className="w-3 h-3" /> Retry Calculation
          </button>
        </div>
      )}

      {/* Active Companion Content */}
      {!loading && hubData && (
        <div className="space-y-4">
          
          {/* Interactive Route Map (OSM Default) */}
          <div className="relative rounded-2xl overflow-hidden border border-slate-800 shadow-xl bg-slate-950">
            <CompanionMap
              origin={{
                latitude: userLocation.latitude,
                longitude: userLocation.longitude,
                label: userLocation.label,
              }}
              destination={{
                latitude: theatre.latitude,
                longitude: theatre.longitude,
              }}
              polyline={hubData.route.polyline}
              theatreName={theatre.name}
              theatreId={theatre.id}
              travelMode={travelMode}
            />
          </div>

          {/* Route Metrics Card */}
          <RouteMetricsCard
            route={hubData.route}
            showTimeStr={showTimeStr}
            travelMode={travelMode}
            rainProbability={(hubData.weather?.current.precipitationProb ?? 0)}
            weatherCondition={(hubData.weather?.current.condition ?? 'Unavailable')}
            theatreName={theatre.name}
          />

          {/* Weather & Forecast Grid */}
          {hubData.weather && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <HyperLocalWeatherCard weather={hubData.weather} />
            <ShowtimeForecastWidget
              showtimeForecast={hubData.weather.showtimeForecast}
              hourlyForecast={hubData.weather.hourlyForecast}
              selectedShowTime={showTimeStr}
              selectedMovie={selectedMovie}
              selectedShow={selectedShow}
              currentWeather={hubData.weather.current}
            />
          </div>
          )}

          {/* Venue Parking & Ride-Hailing Concourse */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-1">
            <div className="p-3 bg-slate-950/70 border border-slate-800/80 rounded-xl flex items-start gap-2.5">
              <ParkingSquare className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold text-slate-200 block">Parking & Valet</span>
                <span className="text-slate-400 text-[11px] leading-tight">
                  Multi-level bays with valet assistance at Gate 2.
                </span>
              </div>
            </div>

            <div className="p-3 bg-slate-950/70 border border-slate-800/80 rounded-xl flex items-start gap-2.5">
              <Car className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
              <div className="flex-1">
                <span className="font-bold text-slate-200 block">Ride-Hailing Drop-Off</span>
                <span className="text-slate-400 text-[11px] leading-tight">
                  Designated Uber/Ola cinema pickup bay.
                </span>
                <button
                  onClick={() => setIsRideModalOpen(true)}
                  className="mt-1 text-cyan-400 hover:text-cyan-300 font-bold text-[11px] flex items-center gap-1"
                >
                  Compare Cab Fares →
                </button>
              </div>
            </div>
          </div>

        </div>
      )}

      {navOpen && <TheatreNavigatorModal theatreId={theatre.id} theatreName={theatre.name} onClose={() => setNavOpen(false)} />}
    </div>
  );
};
