import React, { useEffect, useState } from 'react';
import { useStore } from '../../store/useStore';
import { fetchCompanionHub } from '../../services/api';
import { CompanionHubData, VenueLandmark } from '../../types';
import { CompanionMap } from './CompanionMap';
import { TravelModeSelector } from './TravelModeSelector';
import { RouteMetricsCard } from './RouteMetricsCard';
import { HyperLocalWeatherCard } from './HyperLocalWeatherCard';
import { ShowtimeForecastWidget } from './ShowtimeForecastWidget';
import { Tabs } from '../ui/Tabs';
import { Skeleton } from '../ui/Skeleton';
import { X, Navigation, Compass, CloudSun, MapPin, RefreshCw, AlertCircle, Sparkles } from 'lucide-react';
import { Badge } from '../ui/Badge';
import { useShowtimeWeather } from '../../hooks/useShowtimeWeather';

export const CompanionDrawer: React.FC = () => {
  const {
    companionDrawerOpen,
    setCompanionDrawerOpen,
    selectedTheatre,
    userLocation,
    setIsOriginModalOpen,
    travelMode,
    setTravelMode,
    selectedShow: movieFlowShow,
    selectedMovie,
    companionContext,
    activeCompanionTab,
    setActiveCompanionTab,
  } = useStore();
  // the show being viewed: from the seat screen, or from a ticket in My Bookings
  const selectedShow = movieFlowShow ?? companionContext?.show ?? null;
  const [reloadKey, setReloadKey] = useState(0);

  const [data, setData] = useState<CompanionHubData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeLandmark, setActiveLandmark] = useState<VenueLandmark | null>(null);

  const showTimeStr = selectedShow?.showTime || '19:30';

  // Showtime & Weather theme hook for drawer theming
  const { themeConfig, exitAdvisory, formattedExitTime } = useShowtimeWeather({
    showtimeForecast: data?.weather?.showtimeForecast,
    hourlyForecast: data?.weather?.hourlyForecast,
    currentWeather: data?.weather?.current,
    selectedShow,
    selectedMovie,
    fallbackShowTime: showTimeStr,
  });

  // Load companion hub data whenever theatre, user origin, travel mode, or show time changes
  useEffect(() => {
    if (!companionDrawerOpen || !selectedTheatre) return;

    let isMounted = true;
    setLoading(true);
    setError(null);

    fetchCompanionHub(
      selectedTheatre.id,
      userLocation.latitude,
      userLocation.longitude,
      travelMode,
      showTimeStr
    )
      .then((res) => {
        if (isMounted) {
          setData(res);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (isMounted) {
          setError(err.message || 'Failed to fetch companion logistics');
          setLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [companionDrawerOpen, selectedTheatre, userLocation, travelMode, showTimeStr, reloadKey]);

  if (!companionDrawerOpen || !selectedTheatre) return null;

  const tabs = [
    { id: 'overview', label: 'Hub Overview', icon: <Compass className="w-3.5 h-3.5" /> },
    { id: 'route', label: 'Transit & Route', icon: <Navigation className="w-3.5 h-3.5" /> },
    { id: 'weather', label: 'Venue Weather', icon: <CloudSun className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="fixed inset-0 z-[55] flex justify-end bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      
      {/* Background click to dismiss */}
      <div className="flex-1" onClick={() => setCompanionDrawerOpen(false)} />

      {/* Drawer Panel */}
      <div className="relative w-full max-w-2xl bg-slate-950 border-l border-slate-800 shadow-2xl flex flex-col h-full overflow-hidden animate-in slide-in-from-right duration-300">
        
        {/* Drawer Header with Dynamic Weather Theming Accent */}
        <div className={`p-5 border-b border-slate-800/80 transition-all duration-300 flex items-start justify-between gap-4 ${themeConfig.gradientBackground}`}>
          <div>
            <div className="flex items-center gap-2 mb-1 flex-wrap">
              <Badge variant="primary" className="gap-1 font-bold">
                <Compass className="w-3 h-3 text-amber-300" />
                Pre-Show Logistics & Weather Engine
              </Badge>
              {data && (
                <span className="text-[10px] text-emerald-400 flex items-center gap-1 font-semibold">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                  Live Hyper-Local
                </span>
              )}
              {exitAdvisory.isRainy && (
                <span className="text-[10px] text-cyan-300 bg-cyan-950/70 border border-cyan-800 px-2 py-0.5 rounded-full font-bold">
                  🌧️ Exit Rain Alert
                </span>
              )}
            </div>
            <h2 className="text-lg sm:text-xl font-extrabold text-white leading-tight">
              {selectedTheatre.name}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5 line-clamp-1">{selectedTheatre.address}</p>
          </div>

          <button
            onClick={() => setCompanionDrawerOpen(false)}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800/80 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Origin / Travel Mode Strip */}
        <div className="px-5 py-3 bg-slate-900/60 border-b border-slate-800/80 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          
          {/* Active Origin */}
          <div className="flex items-center justify-between sm:justify-start gap-2">
            <div className="flex items-center gap-1.5 text-xs text-slate-300">
              <Navigation className="w-3.5 h-3.5 text-cyan-400" />
              <span className="text-slate-400">Starting Point:</span>
              <span className="font-bold text-white truncate max-w-[150px] sm:max-w-[200px]">
                {userLocation.label.split(',')[0]}
              </span>
            </div>
            <button
              onClick={() => setIsOriginModalOpen(true)}
              className="text-[11px] font-bold text-cyan-400 hover:text-cyan-300 underline underline-offset-2 ml-1"
            >
              Change
            </button>
          </div>

          {/* Quick Refresh */}
          <button
            onClick={() => {
              if (selectedTheatre) {
                setLoading(true);
                fetchCompanionHub(selectedTheatre.id, userLocation.latitude, userLocation.longitude, travelMode, showTimeStr)
                  .then((res) => { setData(res); setLoading(false); })
                  .catch(() => setLoading(false));
              }
            }}
            disabled={loading}
            className="flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-slate-200 px-2 py-1 rounded-lg hover:bg-slate-800 transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-rose-500' : ''}`} />
            <span>Recalculate</span>
          </button>
        </div>

        {/* Tabs Control */}
        <div className="px-5 pt-3 pb-2 bg-slate-950">
          <Tabs tabs={tabs} activeTab={activeCompanionTab} onChange={(id) => setActiveCompanionTab(id as any)} />
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          
          {/* Loading Skeleton State */}
          {loading && !data && (
            <div className="space-y-4">
              <Skeleton className="w-full h-64 rounded-2xl" />
              <div className="grid grid-cols-2 gap-3">
                <Skeleton className="h-24 rounded-2xl" />
                <Skeleton className="h-24 rounded-2xl" />
              </div>
              <Skeleton className="w-full h-32 rounded-2xl" />
            </div>
          )}

          {/* Error State */}
          {error && (
            <div className="p-4 rounded-2xl bg-rose-950/30 border border-rose-900/60 text-center space-y-2">
              <AlertCircle className="w-8 h-8 text-rose-500 mx-auto" />
              <h4 className="font-bold text-white text-sm">Failed to retrieve logistics data</h4>
              <p className="text-xs text-rose-300">{error}</p>
              <button
                onClick={() => setReloadKey((k) => k + 1)}
                className="mt-1 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-xs font-bold text-white"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Try again
              </button>
            </div>
          )}

          {/* Active Data Render */}
          {data && (
            <>
              {/* Tab 1: OVERVIEW (Map + Quick Metrics + Weather Summary) */}
              {activeCompanionTab === 'overview' && (
                <div className="space-y-4">
                  {/* Interactive Map with Landmark Pins & Free CartoDB Tiles */}
                  <CompanionMap
                    origin={{ latitude: userLocation.latitude, longitude: userLocation.longitude, label: userLocation.label }}
                    destination={{ latitude: selectedTheatre.latitude, longitude: selectedTheatre.longitude }}
                    polyline={data.route.polyline}
                    theatreName={selectedTheatre.name}
                    theatreId={selectedTheatre.id}
                    travelMode={travelMode}
                    activeLandmark={activeLandmark}
                    onLandmarkSelect={setActiveLandmark}
                  />

                  {/* Travel Mode Selector */}
                  <TravelModeSelector currentMode={travelMode} onChange={setTravelMode} />

                  {/* Route Quick Metrics with dynamic Leave-By Countdown & Uber/Ola integration */}
                  <RouteMetricsCard
                    route={data.route}
                    showTimeStr={showTimeStr}
                    travelMode={travelMode}
                    rainProbability={(data.weather?.current.precipitationProb ?? 0)}
                    weatherCondition={(data.weather?.current.condition ?? 'Unavailable')}
                    theatreName={selectedTheatre.name}
                  />

                  {/* Showtime Forecast Widget with Window & Exit Weather */}
                  {data.weather && (
                  <ShowtimeForecastWidget
                    showtimeForecast={data.weather.showtimeForecast}
                    hourlyForecast={data.weather.hourlyForecast}
                    selectedShowTime={showTimeStr}
                    selectedMovie={selectedMovie}
                    selectedShow={selectedShow}
                    currentWeather={data.weather.current}
                  />
                  )}

                  {/* Hyper-Local Weather Current Card with Ambient Theming */}
                  {data.weather ? (
                    <HyperLocalWeatherCard weather={data.weather} />
                  ) : (
                    <div className="p-4 rounded-2xl bg-amber-950/20 border border-amber-900/50 text-xs text-amber-200">
                      Live weather could not be loaded right now. Your route is still shown.{' '}
                      <button onClick={() => setReloadKey((k) => k + 1)} className="font-bold underline">Try again</button>
                    </div>
                  )}
                </div>
              )}

              {/* Tab 2: ROUTE ONLY */}
              {activeCompanionTab === 'route' && (
                <div className="space-y-4">
                  <CompanionMap
                    origin={{ latitude: userLocation.latitude, longitude: userLocation.longitude, label: userLocation.label }}
                    destination={{ latitude: selectedTheatre.latitude, longitude: selectedTheatre.longitude }}
                    polyline={data.route.polyline}
                    theatreName={selectedTheatre.name}
                    theatreId={selectedTheatre.id}
                    travelMode={travelMode}
                    activeLandmark={activeLandmark}
                    onLandmarkSelect={setActiveLandmark}
                  />

                  <TravelModeSelector currentMode={travelMode} onChange={setTravelMode} />

                  <RouteMetricsCard
                    route={data.route}
                    showTimeStr={showTimeStr}
                    travelMode={travelMode}
                    rainProbability={(data.weather?.current.precipitationProb ?? 0)}
                    weatherCondition={(data.weather?.current.condition ?? 'Unavailable')}
                    theatreName={selectedTheatre.name}
                  />
                </div>
              )}

              {/* Tab 3: WEATHER ONLY */}
              {activeCompanionTab === 'weather' && (
                <div className="space-y-4">
                  {data.weather ? (
                    <HyperLocalWeatherCard weather={data.weather} />
                  ) : (
                    <div className="p-4 rounded-2xl bg-amber-950/20 border border-amber-900/50 text-xs text-amber-200">
                      Live weather could not be loaded right now. Your route is still shown.{' '}
                      <button onClick={() => setReloadKey((k) => k + 1)} className="font-bold underline">Try again</button>
                    </div>
                  )}

                  {data.weather && (
                  <ShowtimeForecastWidget
                    showtimeForecast={data.weather.showtimeForecast}
                    hourlyForecast={data.weather.hourlyForecast}
                    selectedShowTime={showTimeStr}
                    selectedMovie={selectedMovie}
                    selectedShow={selectedShow}
                    currentWeather={data.weather.current}
                  />
                  )}

                  {/* Venue location map snippet */}
                  <div className="h-[260px]">
                    <CompanionMap
                      origin={{ latitude: userLocation.latitude, longitude: userLocation.longitude, label: userLocation.label }}
                      destination={{ latitude: selectedTheatre.latitude, longitude: selectedTheatre.longitude }}
                      polyline={[]}
                      theatreName={selectedTheatre.name}
                      theatreId={selectedTheatre.id}
                      travelMode={travelMode}
                      activeLandmark={activeLandmark}
                      onLandmarkSelect={setActiveLandmark}
                    />
                  </div>
                </div>
              )}
            </>
          )}

        </div>

      </div>

    </div>
  );
};
