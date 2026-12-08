import React, { useEffect, useState, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Polyline, Popup, Circle, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  MapPin,
  Navigation,
  Car,
  ParkingSquare,
  Train,
  Footprints,
  Layers,
  Sparkles,
  Compass,
  Bike,
  LocateFixed,
  ExternalLink,
  ShieldCheck
} from 'lucide-react';

// Controller to auto-fit map view to route bounds or active landmark and prevent tile clipping
function MapBoundsController({ origin, destination, polyline, activeLandmark }) {
  const map = useMap();

  useEffect(() => {
    if (!map) return;
    const t = setTimeout(() => {
      map.invalidateSize();
    }, 200);
    const onResize = () => map.invalidateSize();
    window.addEventListener('resize', onResize);
    return () => {
      clearTimeout(t);
      window.removeEventListener('resize', onResize);
    };
  }, [map]);

  useEffect(() => {
    if (!map) return;

    if (activeLandmark) {
      const bounds = L.latLngBounds([
        [destination.latitude, destination.longitude],
        [activeLandmark.latitude, activeLandmark.longitude]
      ]);
      map.fitBounds(bounds, { padding: [60, 60], maxZoom: 17 });
      return;
    }

    if (polyline && polyline.length > 0) {
      const bounds = L.latLngBounds(polyline);
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 15 });
    } else if (origin && destination) {
      const bounds = L.latLngBounds([
        [origin.latitude, origin.longitude],
        [destination.latitude, destination.longitude]
      ]);
      map.fitBounds(bounds, { padding: [60, 60], maxZoom: 14 });
    }
  }, [map, origin, destination, polyline, activeLandmark]);

  return null;
}

export function CompanionMap({
  origin,
  destination,
  polyline = [],
  theatreName = 'Event Venue',
  travelMode = 'driving',
  landmarks = [],
  onLandmarkSelect,
  activeLandmark = null,
  onDetectLocation,
  isLocating = false,
  isGpsActive = false,
  onOpenLocationPicker,
  distanceKm = 0,
  durationMinutes = 0,
  onTravelModeChange
}) {
  const [mapTheme, setMapTheme] = useState('osm'); // 'osm' | 'dark' | 'hot'
  const [landmarkFilter, setLandmarkFilter] = useState('all');
  const [internalLandmark, setInternalLandmark] = useState(null);

  const TILE_CONFIGS = useMemo(
    () => ({
      osm: {
        name: 'OSM Standard',
        url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
        subdomains: 'abc',
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19
      },
      dark: {
        name: 'Dark Canvas',
        url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
        subdomains: '',
        attribution: 'Tiles &copy; Esri &mdash; Esri, DeLorme, NAVTEQ',
        maxZoom: 16
      },
      hot: {
        name: 'OSM Detail',
        url: 'https://{s}.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png',
        subdomains: 'abc',
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors, Tiles style by HOT',
        maxZoom: 19
      }
    }),
    []
  );

  const activeTileConfig = TILE_CONFIGS[mapTheme] || TILE_CONFIGS.osm;

  const selectedLandmark = activeLandmark !== undefined && activeLandmark !== null ? activeLandmark : internalLandmark;

  const handleSelectLandmark = (lm) => {
    setInternalLandmark(lm);
    if (onLandmarkSelect) {
      onLandmarkSelect(lm);
    }
  };

  const visibleLandmarks = useMemo(() => {
    if (!landmarks || landmarks.length === 0) return [];
    if (landmarkFilter === 'all') return landmarks;
    return landmarks.filter((lm) => lm.type === landmarkFilter);
  }, [landmarks, landmarkFilter]);

  // Mode Icon HTML generator for Origin Marker
  const originIcon = useMemo(() => {
    let modeSvg = `
      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
        <path d="M5 17h-1a2 2 0 0 1-2-2v-3l2-5h12l4 5v3a2 2 0 0 1-2 2h-1"/>
        <circle cx="7" cy="17" r="2"/><circle cx="15" cy="17" r="2"/>
      </svg>
    `;

    if (travelMode === 'two-wheeler') {
      modeSvg = `
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="18.5" cy="17.5" r="3.5"/><circle cx="5.5" cy="17.5" r="3.5"/><circle cx="15" cy="5" r="1"/>
          <path d="M12 17.5V14l-3-3 4-3 2 3h2"/>
        </svg>
      `;
    } else if (travelMode === 'transit') {
      modeSvg = `
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <rect width="16" height="16" x="4" y="3" rx="2"/><path d="M4 11h16"/><path d="M12 3v8"/><path d="m8 19-2 3"/><path d="m18 22-2-3"/><circle cx="8" cy="15" r="1"/><circle cx="16" cy="15" r="1"/>
        </svg>
      `;
    } else if (travelMode === 'walking') {
      modeSvg = `
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="4" r="2"/><path d="m9 20 3-6 3 6"/><path d="m6 8 6 2 6-2"/><path d="M12 10v4"/>
        </svg>
      `;
    }

    return L.divIcon({
      className: 'custom-origin-icon',
      html: `
        <div style="
          background: #0284c7;
          width: 34px;
          height: 34px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          border: 3px solid #0f172a;
          box-shadow: 0 4px 14px rgba(2, 132, 199, 0.7);
        ">
          ${modeSvg}
        </div>
      `,
      iconSize: [34, 34],
      iconAnchor: [17, 17]
    });
  }, [travelMode]);

  // Destination Cinema / Venue Beacon Marker
  const theatreIcon = useMemo(() => {
    return L.divIcon({
      className: 'custom-theatre-icon',
      html: `
        <div style="
          background: #e11d48;
          width: 38px;
          height: 38px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          border: 3px solid #ffffff;
          box-shadow: 0 4px 18px rgba(225, 29, 72, 0.8);
          animation: pulse 2s infinite;
        ">
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/>
          </svg>
        </div>
      `,
      iconSize: [38, 38],
      iconAnchor: [19, 19]
    });
  }, []);

  // Icon generator for landmarks
  const getLandmarkIcon = (type, isSelected) => {
    let bg = '#10b981'; // gate
    let svgIcon = `
      <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.5 2.8C2.1 10.9 2 11.2 2 11.5V16c0 .6.4 1 1 1h2"/>
        <circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/>
      </svg>
    `;

    if (type === 'parking') {
      bg = '#f59e0b';
      svgIcon = `
        <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <rect width="18" height="18" x="3" y="3" rx="2"/><path d="M9 17V7h4a3 3 0 0 1 0 6H9"/>
        </svg>
      `;
    } else if (type === 'metro') {
      bg = '#8b5cf6';
      svgIcon = `
        <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
          <rect width="16" height="16" x="4" y="3" rx="2"/><path d="M4 11h16"/><path d="M12 3v8"/><path d="m8 19-2 3"/><path d="m18 22-2-3"/><circle cx="8" cy="15" r="1"/><circle cx="16" cy="15" r="1"/>
        </svg>
      `;
    }

    const scale = isSelected ? 'transform: scale(1.22); border-color: #ffffff;' : '';
    const shadow = isSelected ? `box-shadow: 0 0 20px ${bg};` : 'box-shadow: 0 3px 10px rgba(0,0,0,0.5);';

    return L.divIcon({
      className: 'custom-landmark-icon',
      html: `
        <div style="
          background: ${bg};
          width: 30px;
          height: 30px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          border: 2.5px solid #0f172a;
          ${shadow}
          ${scale}
          transition: all 0.2s ease-in-out;
        ">
          ${svgIcon}
        </div>
      `,
      iconSize: [30, 30],
      iconAnchor: [15, 15]
    });
  };

  const polylineColor =
    travelMode === 'walking' ? '#10b981' : travelMode === 'two-wheeler' ? '#f59e0b' : '#0284c7';

  return (
    <div className="space-y-3">
      {/* Map Filter Controls Bar */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800 text-[11px] font-semibold">
          <button
            type="button"
            onClick={() => {
              setLandmarkFilter('all');
              handleSelectLandmark(null);
            }}
            className={`px-2.5 py-1 rounded-lg transition-colors ${
              landmarkFilter === 'all' && !selectedLandmark
                ? 'bg-rose-600 text-white font-bold'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            All Pins
          </button>
          <button
            type="button"
            onClick={() => {
              setLandmarkFilter('gate');
              handleSelectLandmark(null);
            }}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-lg transition-colors ${
              landmarkFilter === 'gate'
                ? 'bg-emerald-600 text-white font-bold'
                : 'text-slate-400 hover:text-emerald-300'
            }`}
          >
            <Car className="w-3 h-3 text-emerald-400" />
            <span>Cab Drop-off</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setLandmarkFilter('parking');
              handleSelectLandmark(null);
            }}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-lg transition-colors ${
              landmarkFilter === 'parking'
                ? 'bg-amber-600 text-white font-bold'
                : 'text-slate-400 hover:text-amber-300'
            }`}
          >
            <ParkingSquare className="w-3 h-3 text-amber-400" />
            <span>Valet & Parking</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setLandmarkFilter('metro');
              handleSelectLandmark(null);
            }}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-lg transition-colors ${
              landmarkFilter === 'metro'
                ? 'bg-purple-600 text-white font-bold'
                : 'text-slate-400 hover:text-purple-300'
            }`}
          >
            <Train className="w-3 h-3 text-purple-400" />
            <span>Metro</span>
          </button>
        </div>

        {/* Tile Provider & Map Theme Switcher (100% Free, Zero API Keys, Zero Watermarks) */}
        <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800 text-[11px] font-semibold">
          <button
            type="button"
            onClick={() => setMapTheme('osm')}
            className={`px-2 py-0.5 rounded-lg transition-colors flex items-center gap-1 ${
              mapTheme === 'osm'
                ? 'bg-sky-600 text-white font-bold shadow-xs'
                : 'text-slate-400 hover:text-white'
            }`}
            title="OpenStreetMap Standard (Free, detailed street labels)"
          >
            <Compass className="w-3 h-3 text-sky-300" />
            <span>OSM Roads</span>
          </button>
          <button
            type="button"
            onClick={() => setMapTheme('dark')}
            className={`px-2 py-0.5 rounded-lg transition-colors flex items-center gap-1 ${
              mapTheme === 'dark'
                ? 'bg-indigo-600 text-white font-bold shadow-xs'
                : 'text-slate-400 hover:text-white'
            }`}
            title="High-Contrast Dark Canvas"
          >
            <Layers className="w-3 h-3 text-indigo-300" />
            <span>Dark Canvas</span>
          </button>
          <button
            type="button"
            onClick={() => setMapTheme('hot')}
            className={`px-2 py-0.5 rounded-lg transition-colors flex items-center gap-1 ${
              mapTheme === 'hot'
                ? 'bg-emerald-600 text-white font-bold shadow-xs'
                : 'text-slate-400 hover:text-white'
            }`}
            title="Humanitarian OpenStreetMap (High detail)"
          >
            <span>OSM Detail</span>
          </button>
        </div>
      </div>

      {/* Main Leaflet Map Container with isolated stacking context */}
      <div className="relative isolate z-0 w-full h-[400px] rounded-2xl overflow-hidden border border-slate-800 shadow-2xl bg-slate-950">
        <MapContainer
          center={[destination.latitude, destination.longitude]}
          zoom={14}
          scrollWheelZoom={false}
          className="w-full h-full z-0"
        >
          {/* OpenStreetMap / ESRI Clean Raster Tiles (Free, zero watermark, zero API key) */}
          <TileLayer
            key={mapTheme}
            attribution={activeTileConfig.attribution}
            url={activeTileConfig.url}
            subdomains={activeTileConfig.subdomains || 'abc'}
            maxZoom={activeTileConfig.maxZoom}
          />

          {/* 2 km Micro-Weather Circle around Venue */}
          <Circle
            center={[destination.latitude, destination.longitude]}
            radius={2000}
            pathOptions={{
              color: '#e11d48',
              fillColor: '#e11d48',
              fillOpacity: 0.08,
              dashArray: '6, 8',
              weight: 2
            }}
          />

          {/* High-Contrast Dual Polyline: Dark Casing Border + Vibrant Core Line */}
          {polyline && polyline.length > 0 && (
            <>
              {/* Outer Casing Outline for high contrast against streets */}
              <Polyline
                positions={polyline}
                pathOptions={{
                  color: '#020617',
                  weight: 8,
                  opacity: 0.85,
                  lineCap: 'round',
                  lineJoin: 'round'
                }}
              />
              {/* Core Vibrant Route Line */}
              <Polyline
                positions={polyline}
                pathOptions={{
                  color: polylineColor,
                  weight: 4.5,
                  opacity: 1,
                  lineCap: 'round',
                  lineJoin: 'round'
                }}
              />
            </>
          )}

          {/* Origin Marker */}
          {origin && (
            <Marker position={[origin.latitude, origin.longitude]} icon={originIcon}>
              <Popup>
                <div className="p-1">
                  <span className="text-[10px] uppercase font-bold text-sky-400 block">
                    Your Starting Point
                  </span>
                  <span className="text-xs font-semibold text-slate-900">{origin.label}</span>
                </div>
              </Popup>
            </Marker>
          )}

          {/* Destination Venue Marker */}
          {destination && (
            <Marker position={[destination.latitude, destination.longitude]} icon={theatreIcon}>
              <Popup>
                <div className="p-1">
                  <span className="text-[10px] uppercase font-bold text-rose-600 block">
                    Event Venue
                  </span>
                  <span className="text-xs font-bold text-slate-900">{theatreName}</span>
                  <span className="text-[11px] text-slate-600 block mt-0.5">
                    2 km Micro-Weather Zone
                  </span>
                </div>
              </Popup>
            </Marker>
          )}

          {/* Venue Landmark Pins */}
          {visibleLandmarks.map((lm) => {
            const isSelected = selectedLandmark?.id === lm.id;
            return (
              <Marker
                key={lm.id}
                position={[lm.latitude, lm.longitude]}
                icon={getLandmarkIcon(lm.type, isSelected)}
                eventHandlers={{
                  click: () => handleSelectLandmark(lm)
                }}
              >
                <Popup>
                  <div className="p-1.5 space-y-1">
                    <span
                      className={`text-[9px] uppercase font-bold px-1.5 py-0.5 rounded text-white ${
                        lm.type === 'gate'
                          ? 'bg-emerald-600'
                          : lm.type === 'parking'
                          ? 'bg-amber-600'
                          : 'bg-purple-600'
                      }`}
                    >
                      {lm.type === 'gate'
                        ? 'Cab Drop-off'
                        : lm.type === 'parking'
                        ? 'Valet & Parking'
                        : 'Metro Link'}
                    </span>
                    <div className="text-xs font-bold text-slate-900 mt-1">{lm.name}</div>
                    <p className="text-[11px] text-slate-600">{lm.indoorInstructions}</p>
                    <div className="text-[10px] font-semibold text-cyan-600">
                      ~{lm.walkTimeMinutes} min walk ({lm.distanceOffsetMeters}m)
                    </div>
                  </div>
                </Popup>
              </Marker>
            );
          })}

          {/* Dashed Indoor Walking Path if a landmark is selected */}
          {selectedLandmark && (
            <Polyline
              positions={[
                [selectedLandmark.latitude, selectedLandmark.longitude],
                [destination.latitude, destination.longitude]
              ]}
              pathOptions={{
                color:
                  selectedLandmark.type === 'gate'
                    ? '#10b981'
                    : selectedLandmark.type === 'parking'
                    ? '#f59e0b'
                    : '#8b5cf6',
                weight: 4,
                dashArray: '4, 8',
                opacity: 0.95
              }}
            />
          )}

          {/* Dynamic Bounds Fitter */}
          <MapBoundsController
            origin={origin}
            destination={destination}
            polyline={polyline}
            activeLandmark={selectedLandmark}
          />
        </MapContainer>

        {/* Map Legend Overlay */}
        <div className="absolute bottom-3 left-3 z-20 bg-slate-950/90 backdrop-blur-md border border-slate-800 rounded-xl px-3 py-1.5 shadow-lg flex items-center gap-3 text-[11px] text-slate-300">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-sky-400" />
            <span>Origin</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
            <span>Venue</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
            <span>Drop-off</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
            <span>Valet</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-purple-400" />
            <span>Metro</span>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* NAVIGATION ACTION DECK & DEVICE LOCATION CONTROLLER BELOW MAP            */}
      {/* ========================================================================= */}
      <div className="p-3.5 bg-gradient-to-r from-slate-900 via-slate-950 to-slate-900 border border-slate-800 rounded-2xl shadow-xl space-y-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
          {/* 1. Start Travel Primary Navigation Button */}
          <a
            href={`https://www.google.com/maps/dir/?api=1&origin=${origin.latitude},${origin.longitude}&destination=${destination.latitude},${destination.longitude}&travelmode=${travelMode === 'two-wheeler' ? 'two-wheeler' : travelMode === 'transit' ? 'transit' : travelMode === 'walking' ? 'walking' : 'driving'}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black text-xs flex items-center justify-center gap-2 shadow-lg shadow-emerald-950/60 transition-all transform active:scale-98"
            id="btn-start-navigation"
          >
            <Navigation className="w-4 h-4 text-emerald-200 animate-pulse flex-shrink-0" />
            <span>Start Travel Navigation ({durationMinutes || 0} mins • {distanceKm || 0} km)</span>
            <ExternalLink className="w-3.5 h-3.5 text-emerald-200/80 flex-shrink-0" />
          </a>

          {/* 2. Detect Device GPS Location Button */}
          {onDetectLocation && (
            <button
              type="button"
              onClick={onDetectLocation}
              disabled={isLocating}
              className={`py-3 px-3.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-all disabled:opacity-50 ${
                isGpsActive
                  ? 'bg-sky-950/80 border-sky-500/60 text-sky-300 shadow-md shadow-sky-950/50'
                  : 'bg-slate-900 hover:bg-slate-850 border-slate-700 hover:border-sky-500/50 text-slate-200 hover:text-white'
              }`}
              title="Detect device GPS location"
              id="btn-detect-gps"
            >
              <LocateFixed className={`w-4 h-4 text-sky-400 ${isLocating ? 'animate-spin' : ''}`} />
              <span>{isLocating ? 'Detecting GPS...' : isGpsActive ? '✓ GPS Active' : 'Detect Device Location'}</span>
              {isGpsActive && (
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
              )}
            </button>
          )}

          {/* 3. Change Starting Point Preset Picker */}
          {onOpenLocationPicker && (
            <button
              type="button"
              onClick={onOpenLocationPicker}
              className="py-3 px-3 rounded-xl bg-slate-900 hover:bg-slate-850 border border-slate-700 text-slate-300 hover:text-white text-xs font-semibold transition-colors flex-shrink-0"
              title="Select a city hub preset"
            >
              <span>Change Hub</span>
            </button>
          )}
        </div>

        {/* Mode Selector Strip Directly Under Map */}
        {onTravelModeChange && (
          <div className="grid grid-cols-4 gap-1.5 pt-1">
            {[
              { id: 'driving', label: 'Car / Cab', icon: Car },
              { id: 'two-wheeler', label: 'Bike Taxi', icon: Bike },
              { id: 'transit', label: 'Metro', icon: Train },
              { id: 'walking', label: 'Walking', icon: Footprints }
            ].map((m) => {
              const Icon = m.icon;
              const isSelected = travelMode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onTravelModeChange(m.id)}
                  className={`py-2 px-1.5 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1.5 transition-all ${
                    isSelected
                      ? 'bg-amber-500 text-black shadow-md'
                      : 'bg-slate-950/80 border border-slate-800 text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 flex-shrink-0" />
                  <span className="truncate">{m.label}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* 4. Accurate Destination Coordinates Strip (ORM Backend Verified) */}
        <div className="flex items-center justify-between px-1 text-[11px] text-slate-400 border-t border-slate-800/80 pt-2 flex-wrap gap-2">
          <div className="flex items-center gap-1.5 truncate max-w-full sm:max-w-[75%]">
            <MapPin className="w-3.5 h-3.5 text-rose-500 flex-shrink-0" />
            <span className="text-slate-200 font-semibold truncate">{destination.venue}</span>
            <span className="text-[10px] font-mono text-slate-400 hidden sm:inline">
              ({destination.latitude.toFixed(4)}°N, {destination.longitude.toFixed(4)}°E)
            </span>
          </div>
          <span className="px-2 py-0.5 rounded-md bg-emerald-950/70 border border-emerald-800/60 text-emerald-300 text-[10px] font-extrabold flex items-center gap-1">
            <ShieldCheck className="w-3 h-3 text-emerald-400" />
            <span>ORM Verified</span>
          </span>
        </div>
      </div>

      {/* Selected Landmark Guidance Card */}
      {selectedLandmark ? (
        <div className="p-3 bg-gradient-to-r from-slate-900 to-slate-950 border border-slate-800 rounded-xl shadow-lg space-y-2 animate-in fade-in duration-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span
                className={`w-7 h-7 rounded-lg flex items-center justify-center text-white text-xs ${
                  selectedLandmark.type === 'gate'
                    ? 'bg-emerald-600'
                    : selectedLandmark.type === 'parking'
                    ? 'bg-amber-600'
                    : 'bg-purple-600'
                }`}
              >
                {selectedLandmark.type === 'gate' ? (
                  <Car className="w-4 h-4" />
                ) : selectedLandmark.type === 'parking' ? (
                  <ParkingSquare className="w-4 h-4" />
                ) : (
                  <Train className="w-4 h-4" />
                )}
              </span>
              <div>
                <span className="text-[10px] text-slate-400 uppercase font-bold block">
                  Venue Landmark Connection:
                </span>
                <h4 className="text-xs font-bold text-white">{selectedLandmark.name}</h4>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-full bg-slate-800 text-cyan-300 font-bold text-[10px] flex items-center gap-1 border border-slate-700">
                <Footprints className="w-3 h-3" />
                <span>~{selectedLandmark.walkTimeMinutes}m walk ({selectedLandmark.distanceOffsetMeters}m)</span>
              </span>
              <button
                type="button"
                onClick={() => handleSelectLandmark(null)}
                className="text-[10px] text-slate-400 hover:text-white px-1.5 py-0.5 rounded hover:bg-slate-800"
              >
                Reset
              </button>
            </div>
          </div>

          <div className="p-2 bg-slate-950/80 border border-slate-800 rounded-lg text-[11px] text-slate-200 flex items-start gap-2">
            <Compass className="w-3.5 h-3.5 text-amber-400 flex-shrink-0 mt-0.5" />
            <div className="leading-snug">{selectedLandmark.indoorInstructions}</div>
          </div>

          {selectedLandmark.fareOrFee && (
            <div className="text-[10px] text-slate-400 flex items-center justify-between px-1">
              <span>Tariff / Availability:</span>
              <span className="text-emerald-400 font-semibold">{selectedLandmark.fareOrFee}</span>
            </div>
          )}
        </div>
      ) : (
        <div className="flex items-center justify-between text-[11px] text-slate-400 px-3 py-1.5 bg-slate-900 border border-slate-800 rounded-xl">
          <span className="flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
            <span>Click any pin (🚖 Drop-off, 🅿️ Valet, 🚇 Metro) on the map for gate directions</span>
          </span>
          <span className="text-[10px] text-slate-500 font-medium">3 Venue Pins</span>
        </div>
      )}
    </div>
  );
}
