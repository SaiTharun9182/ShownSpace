import React, { useState, useEffect, useMemo } from 'react';
import {
  Compass,
  Navigation,
  MapPin,
  Car,
  Bike,
  Train,
  Footprints,
  CloudSun,
  RefreshCw,
  LocateFixed,
  Sparkles,
  ChevronDown,
  Layers,
  ArrowRight,
  ExternalLink
} from 'lucide-react';
import {
  getEventCoordinates,
  getVenueLandmarks,
  ORIGIN_PRESETS,
  CITY_COORDINATES
} from '../../utils/venueCoordinates';
import {
  fetchRouteDetails,
  fetchVenueWeather
} from '../../services/companionService';
import { CompanionMap } from './CompanionMap';
import { RouteMetricsCard } from './RouteMetricsCard';
import { HyperLocalWeatherCard } from './HyperLocalWeatherCard';

/**
 * EventCompanionHub
 * Complete Event Logistics & Venue Companion below tickets on confirmation page.
 * Features live OSRM routing, Open-Meteo hyper-local weather, dynamic leave-by timer,
 * interactive venue map with drop-off/valet pins, and direct Uber/Ola/Rapido booking links.
 */
export function EventCompanionHub({ event, booking }) {
  // Resolve Destination
  const destination = useMemo(() => {
    return getEventCoordinates(event);
  }, [event]);

  // Venue Landmarks (Drop-off, Valet, Metro)
  const landmarks = useMemo(() => {
    return getVenueLandmarks(destination.latitude, destination.longitude, destination.venue);
  }, [destination]);

  // User Starting Point State (default to Hitec City or user's city)
  const defaultOrigin = useMemo(() => {
    const city = event?.city || 'Hyderabad';
    const preset = ORIGIN_PRESETS.find((p) => p.city === city) || ORIGIN_PRESETS[0];
    return {
      latitude: preset.latitude,
      longitude: preset.longitude,
      label: preset.label
    };
  }, [event?.city]);

  const [origin, setOrigin] = useState(defaultOrigin);
  const [travelMode, setTravelMode] = useState('driving'); // 'driving' | 'two-wheeler' | 'transit' | 'walking'
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'route' | 'weather' | 'rides'
  const [activeLandmark, setActiveLandmark] = useState(null);

  // Async Route & Weather Data State
  const [routeData, setRouteData] = useState(null);
  const [weatherData, setWeatherData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isLocating, setIsLocating] = useState(false);
  const [isGpsActive, setIsGpsActive] = useState(false);
  const [showLocationModal, setShowLocationModal] = useState(false);

  const showTimeStr = booking?.selectedDate || event?.dateTime || 'Today • 5:00 PM';

  // Load Route & Weather Data
  const loadCompanionData = async () => {
    setLoading(true);
    try {
      const [routeRes, weatherRes] = await Promise.all([
        fetchRouteDetails({
          originLat: origin.latitude,
          originLon: origin.longitude,
          destLat: destination.latitude,
          destLon: destination.longitude,
          travelMode,
          originLabel: origin.label,
          destinationLabel: destination.venue
        }),
        fetchVenueWeather({
          lat: destination.latitude,
          lon: destination.longitude,
          venueName: destination.venue,
          showTimeStr
        })
      ]);

      setRouteData(routeRes);
      setWeatherData(weatherRes);
    } catch (err) {
      console.warn('Companion data loading error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCompanionData();
  }, [origin.latitude, origin.longitude, travelMode, destination.latitude, destination.longitude]);

  // Browser Geolocation Detection
  const handleDetectLocation = () => {
    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your browser.');
      return;
    }
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setOrigin({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          label: 'Your Current Device GPS'
        });
        setIsGpsActive(true);
        setIsLocating(false);
        setShowLocationModal(false);
      },
      (err) => {
        console.warn('Geolocation access failed:', err.message);
        setIsLocating(false);
        alert('Could not detect GPS location. You can select a preset city hub instead.');
      },
      { timeout: 8000, enableHighAccuracy: true }
    );
  };

  const travelModes = [
    { id: 'driving', label: 'Driving (Car/Cab)', icon: Car },
    { id: 'two-wheeler', label: 'Two-Wheeler (Bike)', icon: Bike },
    { id: 'transit', label: 'Transit (Metro/Bus)', icon: Train },
    { id: 'walking', label: 'Walking', icon: Footprints }
  ];

  return (
    <div className="bg-[#0b0f19] rounded-3xl border border-amber-500/30 text-white shadow-2xl p-6 sm:p-8 space-y-6 overflow-hidden">
      {/* Companion Hub Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-white/10">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-400">
              <Compass className="w-4 h-4" />
            </span>
            <span className="text-[11px] font-black uppercase tracking-widest text-amber-400">
              Event Travel & Venue Companion
            </span>
            <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[10px] font-extrabold flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
              Live Logistics
            </span>
          </div>

          <h3 className="text-xl sm:text-2xl font-black text-white tracking-tight">
            Plan Your Journey to {destination.venue}
          </h3>
          <p className="text-xs text-zinc-400 max-w-2xl leading-relaxed">
            Live turn-by-turn route, dynamic leave-by departure timer, hyper-local venue weather, and instant ride booking via <strong>Uber, Ola, and Rapido</strong>.
          </p>
        </div>

        {/* Refresh / Recalculate Button */}
        <button
          type="button"
          onClick={loadCompanionData}
          disabled={loading}
          className="self-start sm:self-auto px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-slate-300 hover:text-white flex items-center gap-1.5 transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-amber-400 ${loading ? 'animate-spin' : ''}`} />
          <span>Recalculate Route</span>
        </button>
      </div>

      {/* Starting Location & Travel Mode Bar */}
      <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Starting Location Picker */}
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-sky-500/20 border border-sky-500/40 flex items-center justify-center text-sky-400 flex-shrink-0">
            <MapPin className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold text-zinc-400 block">
              Your Starting Point:
            </span>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="font-extrabold text-white text-sm truncate max-w-[220px] sm:max-w-[280px]">
                {origin.label}
              </span>
              <button
                type="button"
                onClick={() => setShowLocationModal(!showLocationModal)}
                className="text-xs font-bold text-amber-400 hover:text-amber-300 underline underline-offset-2"
              >
                Change
              </button>
            </div>
          </div>
        </div>

        {/* Travel Mode Pills */}
        <div className="flex items-center gap-1.5 bg-slate-900 p-1 rounded-xl border border-slate-800 overflow-x-auto no-scrollbar">
          {travelModes.map((m) => {
            const Icon = m.icon;
            const isSelected = travelMode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setTravelMode(m.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
                  isSelected
                    ? 'bg-amber-500 text-black shadow-md'
                    : 'text-zinc-400 hover:text-white hover:bg-slate-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{m.label.split(' ')[0]}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Location Preset Dropdown Modal */}
      {showLocationModal && (
        <div className="p-4 rounded-2xl bg-slate-900 border border-amber-500/40 space-y-3 animate-in fade-in duration-150">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black uppercase text-amber-400 tracking-wider">
              Select Starting Point or Detect via GPS
            </span>
            <button
              type="button"
              onClick={handleDetectLocation}
              disabled={isLocating}
              className="px-3 py-1.5 rounded-lg bg-sky-500/20 border border-sky-500/40 text-sky-400 hover:bg-sky-500/30 text-xs font-bold flex items-center gap-1.5 transition-colors disabled:opacity-50"
            >
              <LocateFixed className={`w-3.5 h-3.5 ${isLocating ? 'animate-spin' : ''}`} />
              <span>{isLocating ? 'Detecting GPS...' : 'Use My GPS Location'}</span>
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {ORIGIN_PRESETS.map((p, i) => (
              <button
                key={i}
                type="button"
                onClick={() => {
                  setOrigin(p);
                  setIsGpsActive(false);
                  setShowLocationModal(false);
                }}
                className={`p-2 rounded-xl text-left text-xs transition-colors border ${
                  origin.label === p.label
                    ? 'bg-amber-500/20 border-amber-500 text-amber-300 font-bold'
                    : 'bg-slate-950 border-slate-800 text-zinc-300 hover:bg-slate-800'
                }`}
              >
                <span className="block truncate font-semibold">{p.label.split('(')[0]}</span>
                <span className="text-[10px] text-zinc-500 block">{p.city}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Tab Navigation Controls */}
      <div className="flex items-center gap-2 border-b border-white/10 pb-2 overflow-x-auto no-scrollbar">
        {[
          { id: 'overview', label: 'Hub Overview (Map + Route)' },
          { id: 'weather', label: 'Hyper-Local Venue Weather' },
          { id: 'map', label: 'Full Interactive Route Map' }
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
              activeTab === tab.id
                ? 'bg-white/10 text-white border border-white/20 shadow-xs'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Main Companion Body */}
      {loading && !routeData ? (
        <div className="p-12 text-center rounded-2xl bg-slate-950/60 border border-slate-800 space-y-3">
          <RefreshCw className="w-8 h-8 text-amber-400 animate-spin mx-auto" />
          <p className="text-xs font-bold text-zinc-400">
            Calculating optimal route via OSRM & fetching live micro-weather from Open-Meteo...
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* TAB 1: OVERVIEW (Interactive Map + Route Metrics + Weather Snippet) */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Map & Route Metrics Layout */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
                {/* Left: Interactive Map */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between px-1">
                    <span className="text-xs font-extrabold text-white flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-sky-400" />
                      <span>Live Route to Venue ({routeData?.distanceKm || 0} km)</span>
                    </span>
                    <span className="text-[10px] text-zinc-400 font-mono">
                      {routeData?.durationMinutes || 0} mins door-to-gate
                    </span>
                  </div>

                  <CompanionMap
                    origin={origin}
                    destination={destination}
                    polyline={routeData?.polyline || []}
                    theatreName={destination.venue}
                    travelMode={travelMode}
                    landmarks={landmarks}
                    activeLandmark={activeLandmark}
                    onLandmarkSelect={setActiveLandmark}
                    onDetectLocation={handleDetectLocation}
                    isLocating={isLocating}
                    isGpsActive={isGpsActive}
                    onOpenLocationPicker={() => setShowLocationModal(true)}
                    distanceKm={routeData?.distanceKm || 0}
                    durationMinutes={routeData?.durationMinutes || 0}
                    onTravelModeChange={setTravelMode}
                  />

                  {/* Hyper-Local Weather Card Snippet directly under map on Left Column for balanced alignment */}
                  {weatherData && (
                    <div className="pt-2">
                      <HyperLocalWeatherCard weather={weatherData} />
                    </div>
                  )}
                </div>

                {/* Right: Route Metrics Card with Dynamic Leave-By & Uber/Ola/Rapido Links */}
                <div className="space-y-4">
                  <RouteMetricsCard
                    route={routeData}
                    showTimeStr={showTimeStr}
                    travelMode={travelMode}
                    rainProbability={weatherData?.current?.precipitationProb || 0}
                    weatherCondition={weatherData?.current?.condition || ''}
                    theatreName={destination.venue}
                    squadMemberCount={booking?.quantity || (booking?.isSquadRoom ? 4 : 1)}
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: HYPER-LOCAL VENUE WEATHER */}
          {activeTab === 'weather' && weatherData && (
            <div className="space-y-6 max-w-3xl mx-auto">
              <HyperLocalWeatherCard weather={weatherData} />

              {/* Hourly Forecast Strip */}
              {weatherData.hourlyForecast?.length > 0 && (
                <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
                  <span className="text-xs font-bold text-white uppercase tracking-wider block">
                    Showtime & Hourly Micro-Forecast
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
                    {weatherData.hourlyForecast.map((h, i) => (
                      <div
                        key={i}
                        className="p-3 rounded-xl bg-slate-900 border border-slate-800 text-center space-y-1"
                      >
                        <span className="text-[10px] text-zinc-400 font-mono block">{h.time}</span>
                        <span className="text-base font-black text-white block">{h.tempC}°C</span>
                        <span className="text-[10px] text-cyan-400 font-semibold block">
                          💧 {h.rainProbability}%
                        </span>
                        <span className="text-[10px] text-zinc-400 truncate block">{h.condition}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: FULL MAP ONLY */}
          {activeTab === 'map' && (
            <div className="space-y-4">
              <CompanionMap
                origin={origin}
                destination={destination}
                polyline={routeData?.polyline || []}
                theatreName={destination.venue}
                travelMode={travelMode}
                landmarks={landmarks}
                activeLandmark={activeLandmark}
                onLandmarkSelect={setActiveLandmark}
                onDetectLocation={handleDetectLocation}
                isLocating={isLocating}
                isGpsActive={isGpsActive}
                onOpenLocationPicker={() => setShowLocationModal(true)}
                distanceKm={routeData?.distanceKm || 0}
                durationMinutes={routeData?.durationMinutes || 0}
                onTravelModeChange={setTravelMode}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
