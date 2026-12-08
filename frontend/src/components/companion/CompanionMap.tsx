import React, { useEffect, useState, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Polyline, Popup, Circle, useMap } from 'react-leaflet';
import L from 'leaflet';
import { Point, VenueLandmark } from '../../types';
import { getTheatreLandmarks } from '../../utils/theatreLandmarks';
import { MapPin, Navigation, Car, ParkingSquare, Train, Footprints, Layers, Sparkles, Compass } from 'lucide-react';
import { Badge } from '../ui/Badge';

interface CompanionMapProps {
  origin: Point;
  destination: Point;
  polyline: [number, number][];
  theatreName: string;
  travelMode: string;
  theatreId?: number;
  onLandmarkSelect?: (landmark: VenueLandmark | null) => void;
  activeLandmark?: VenueLandmark | null;
}

// Controller to auto-fit map view to route bounds or active landmark
const MapBoundsController: React.FC<{
  origin: Point;
  destination: Point;
  polyline: [number, number][];
  activeLandmark?: VenueLandmark | null;
}> = ({ origin, destination, polyline, activeLandmark }) => {
  const map = useMap();

  useEffect(() => {
    if (activeLandmark) {
      const bounds = L.latLngBounds([
        [destination.latitude, destination.longitude],
        [activeLandmark.latitude, activeLandmark.longitude],
      ]);
      map.fitBounds(bounds, { padding: [70, 70], maxZoom: 17 });
      return;
    }

    if (polyline.length > 0) {
      const bounds = L.latLngBounds(polyline.map((p) => [p[0], p[1]]));
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 15 });
    } else {
      const bounds = L.latLngBounds([
        [origin.latitude, origin.longitude],
        [destination.latitude, destination.longitude],
      ]);
      map.fitBounds(bounds, { padding: [60, 60], maxZoom: 14 });
    }
  }, [map, origin, destination, polyline, activeLandmark]);

  return null;
};

// Tile Providers configuration (100% Free, Zero Key, No Watermark)
const TILE_PROVIDERS = {
  voyager: {
    name: 'CartoDB Voyager',
    url: 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',
    attribution: '&copy; <a href="https://carto.com/">CARTO</a> &copy; OpenStreetMap',
    subdomains: 'abcd',
  },
  dark: {
    name: 'CartoDB Dark Matter',
    url: 'https://{s}.basemaps.cartocdn.com/rastertiles/dark_all/{z}/{x}/{y}{r}.png',
    attribution: '&copy; <a href="https://carto.com/">CARTO</a> &copy; OpenStreetMap',
    subdomains: 'abcd',
  },
  osm: {
    name: 'OpenStreetMap',
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    subdomains: 'abc',
  },
};

export const CompanionMap: React.FC<CompanionMapProps> = ({
  origin,
  destination,
  polyline,
  theatreName,
  travelMode,
  theatreId = 1,
  onLandmarkSelect,
  activeLandmark: externalActiveLandmark,
}) => {
  const tileMode = 'osm';
  type LandmarkFilter = 'all' | 'gate' | 'parking' | 'metro';
  const defaultLandmarkFilter: LandmarkFilter =
    travelMode === 'transit' || travelMode === 'walking' ? 'all' : 'parking';
  const [landmarkFilter, setLandmarkFilter] = useState<LandmarkFilter>(defaultLandmarkFilter);
  const [internalLandmark, setInternalLandmark] = useState<VenueLandmark | null>(null);

  const selectedLandmark = externalActiveLandmark !== undefined ? externalActiveLandmark : internalLandmark;

  useEffect(() => {
    setLandmarkFilter(defaultLandmarkFilter);
    setInternalLandmark(null);
    onLandmarkSelect?.(null);
  }, [defaultLandmarkFilter, onLandmarkSelect]);

  // Retrieve landmarks for this theatre
  const landmarks = useMemo(() => {
    return getTheatreLandmarks(theatreId, destination.latitude, destination.longitude);
  }, [theatreId, destination.latitude, destination.longitude]);

  // Filtered landmarks
  const visibleLandmarks = useMemo(() => {
    const relevantTypes: VenueLandmark['type'][] =
      travelMode === 'transit'
        ? ['gate', 'parking', 'metro']
        : travelMode === 'walking'
        ? ['gate']
        : ['gate', 'parking'];
    return landmarks.filter(
      (lm) =>
        relevantTypes.includes(lm.type) &&
        (landmarkFilter === 'all' || lm.type === landmarkFilter)
    );
  }, [landmarks, landmarkFilter, travelMode]);

  const handleSelectLandmark = (lm: VenueLandmark | null) => {
    setInternalLandmark(lm);
    if (onLandmarkSelect) {
      onLandmarkSelect(lm);
    }
  };

  const travelModeLabel =
    travelMode === 'driving'
      ? 'Four-Wheeler'
      : travelMode === 'two-wheeler'
      ? 'Two-Wheeler'
      : travelMode === 'transit'
      ? 'Transit'
      : 'Walking';

  const originIcon = useMemo(() => {
    const modeIcon = {
      driving: `
        <path d="M5 17h-1a2 2 0 0 1-2-2v-3l2-5h12l4 5v3a2 2 0 0 1-2 2h-1"/>
        <path d="M5 17h10M4 12h16"/>
        <circle cx="7" cy="17" r="2"/>
        <circle cx="15" cy="17" r="2"/>
      `,
      'two-wheeler': `
        <circle cx="6" cy="16" r="3"/>
        <circle cx="18" cy="16" r="3"/>
        <path d="m6 16 4-7 4 7H6m4-7h4l2 3h2"/>
        <circle cx="13" cy="5" r="1"/>
      `,
      transit: `
        <rect x="4" y="3" width="16" height="15" rx="2"/>
        <path d="M4 11h16M8 22l2-4m6 4-2-4"/>
        <circle cx="8" cy="14" r="1"/>
        <circle cx="16" cy="14" r="1"/>
      `,
      walking: `
        <circle cx="14" cy="5" r="2"/>
        <path d="m12 22 2-6-3-3 2-4 3 3 3 1"/>
        <path d="m8 13 3-4m2 7-5 2-2 4"/>
      `,
    }[travelMode as 'driving' | 'two-wheeler' | 'transit' | 'walking'];

    return L.divIcon({
      className: 'custom-map-icon',
      html: `
        <div style="
          background: #06b6d4;
          width: 34px;
          height: 34px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          border: 3px solid #0f172a;
          box-shadow: 0 4px 14px rgba(6, 182, 212, 0.7);
        ">
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            ${modeIcon}
          </svg>
        </div>
      `,
      iconSize: [34, 34],
      iconAnchor: [17, 17],
    });
  }, [travelMode]);

  const theatreIcon = useMemo(() => {
    return L.divIcon({
      className: 'custom-map-icon',
      html: `
        <div style="
          background: #e11d48;
          width: 40px;
          height: 40px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          border: 3px solid #0f172a;
          box-shadow: 0 4px 18px rgba(225, 29, 72, 0.8);
          animation: pulse 2s infinite;
        ">
          <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
            <path d="M19.82 2H4.18C2.97 2 2 2.97 2 4.18v15.64C2 21.03 2.97 22 4.18 22h15.64c1.21 0 2.18-.97 2.18-2.18V4.18C22 2.97 21.03 2 19.82 2zM7 19H4v-3h3v3zm0-5H4v-3h3v3zm0-5H4V6h3v3zm13 10h-3v-3h3v3zm0-5h-3v-3h3v3zm0-5h-3V6h3v3z"/>
          </svg>
        </div>
      `,
      iconSize: [40, 40],
      iconAnchor: [20, 20],
    });
  }, []);

  // Icon generator for landmarks
  const getLandmarkIcon = (type: 'gate' | 'parking' | 'metro', isSelected: boolean) => {
    let bg = '#10b981'; // gate
    let svgIcon = `
      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.5 2.8C2.1 10.9 2 11.2 2 11.5V16c0 .6.4 1 1 1h2"/>
        <circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/>
      </svg>
    `;

    if (type === 'parking') {
      bg = '#f59e0b';
      svgIcon = `
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <rect width="18" height="18" x="3" y="3" rx="2"/><path d="M9 17V7h4a3 3 0 0 1 0 6H9"/>
        </svg>
      `;
    } else if (type === 'metro') {
      bg = '#8b5cf6';
      svgIcon = `
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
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
          width: 32px;
          height: 32px;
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
      iconSize: [32, 32],
      iconAnchor: [16, 16],
    });
  };

  const polylineColor =
    travelMode === 'walking' ? '#10b981' : travelMode === 'transit' ? '#f59e0b' : '#38bdf8';

  const currentTileConfig = TILE_PROVIDERS[tileMode];

  return (
    <div className="space-y-2.5">
      {/* Map Filter & Tile Mode Header Bar */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        {/* Landmark Filter Pills */}
        {travelMode !== 'walking' && (
        <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800 text-[11px] font-semibold">
          {travelMode === 'transit' && (
            <button
              onClick={() => { setLandmarkFilter('all'); handleSelectLandmark(null); }}
              className={`px-2.5 py-1 rounded-lg transition-colors ${
                landmarkFilter === 'all' && !selectedLandmark
                  ? 'bg-rose-600 text-white font-bold'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              All Pins
            </button>
          )}
          <button
            onClick={() => { setLandmarkFilter('gate'); handleSelectLandmark(null); }}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-lg transition-colors ${
              landmarkFilter === 'gate'
                ? 'bg-emerald-600 text-white font-bold'
                : 'text-slate-400 hover:text-emerald-300'
            }`}
          >
            <Car className="w-3 h-3 text-emerald-400" />
            <span>Drop-off</span>
          </button>
          {travelMode !== 'walking' && (
            <button
              onClick={() => { setLandmarkFilter('parking'); handleSelectLandmark(null); }}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-lg transition-colors ${
                landmarkFilter === 'parking'
                  ? 'bg-amber-600 text-white font-bold'
                  : 'text-slate-400 hover:text-amber-300'
              }`}
            >
              <ParkingSquare className="w-3 h-3 text-amber-400" />
              <span>Valet</span>
            </button>
          )}
          {travelMode === 'transit' && (
            <button
              onClick={() => { setLandmarkFilter('metro'); handleSelectLandmark(null); }}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-lg transition-colors ${
                landmarkFilter === 'metro'
                  ? 'bg-purple-600 text-white font-bold'
                  : 'text-slate-400 hover:text-purple-300'
              }`}
            >
              <Train className="w-3 h-3 text-purple-400" />
              <span>Metro</span>
            </button>
          )}
        </div>
        )}

        {/* Single OSM Tile Engine Badge */}
        <div className="flex items-center gap-1.5 bg-slate-950 px-2.5 py-1 rounded-xl border border-slate-800 text-[10px] font-bold text-slate-300">
          <Layers className="w-3.5 h-3.5 text-cyan-400" />
          <span>OpenStreetMap (OSM)</span>
        </div>
      </div>

      {/* Main Map Container */}
      <div className="relative w-full h-[320px] rounded-2xl overflow-hidden border border-slate-800 shadow-2xl bg-slate-950">
        <MapContainer
          center={[destination.latitude, destination.longitude]}
          zoom={14}
          scrollWheelZoom={true}
          className="w-full h-full"
        >
          {/* CartoDB / OSM Clean Raster Tiles (Watermark-free, zero API key) */}
          <TileLayer
            key={tileMode}
            attribution={currentTileConfig.attribution}
            url={currentTileConfig.url}
            subdomains={currentTileConfig.subdomains}
            maxZoom={19}
          />

          {/* 2 km Micro-Radius Weather Radius Circle around Cinema */}
          <Circle
            center={[destination.latitude, destination.longitude]}
            radius={2000} // 2,000 meters = 2 km radius
            pathOptions={{
              color: '#e11d48',
              fillColor: '#e11d48',
              fillOpacity: 0.08,
              dashArray: '6, 8',
              weight: 2,
            }}
          />

          {/* Route Polyline connecting Origin to Destination */}
          {polyline && polyline.length > 0 && (
            <Polyline
              positions={polyline}
              pathOptions={{
                color: polylineColor,
                weight: 5,
                opacity: 0.85,
                lineCap: 'round',
                lineJoin: 'round',
              }}
            />
          )}

          {/* Origin Marker */}
          <Marker position={[origin.latitude, origin.longitude]} icon={originIcon}>
            <Popup>
              <div className="p-1">
                <span className="text-[10px] uppercase font-bold text-cyan-400 block">Your Starting Location</span>
                <span className="text-xs font-semibold text-slate-100">{origin.label || 'Origin Point'}</span>
                <span className="text-[10px] text-slate-400 block mt-0.5">{travelModeLabel}</span>
              </div>
            </Popup>
          </Marker>

          {/* Destination Cinema Marker */}
          <Marker position={[destination.latitude, destination.longitude]} icon={theatreIcon}>
            <Popup>
              <div className="p-1">
                <span className="text-[10px] uppercase font-bold text-rose-400 block">Cinema Destination</span>
                <span className="text-xs font-bold text-slate-100">{theatreName}</span>
                <span className="text-[11px] text-slate-400 block mt-0.5">2 km Micro-Weather Zone</span>
              </div>
            </Popup>
          </Marker>

          {/* Venue Landmark Pins (Gate, Valet, Metro) */}
          {visibleLandmarks.map((lm) => {
            const isSelected = selectedLandmark?.id === lm.id;
            return (
              <Marker
                key={lm.id}
                position={[lm.latitude, lm.longitude]}
                icon={getLandmarkIcon(lm.type, isSelected)}
                eventHandlers={{
                  click: () => handleSelectLandmark(lm),
                }}
              >
                <Popup>
                  <div className="p-1.5 space-y-1">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`text-[9px] uppercase font-bold px-1.5 py-0.5 rounded text-white ${
                          lm.type === 'gate'
                            ? 'bg-emerald-600'
                            : lm.type === 'parking'
                            ? 'bg-amber-600'
                            : 'bg-purple-600'
                        }`}
                      >
                        {lm.type === 'gate' ? 'Cab Drop-off' : lm.type === 'parking' ? 'Valet & Parking' : 'Transit Link'}
                      </span>
                      <span className="text-[10px] text-slate-300 font-semibold">{lm.walkTimeMinutes} min walk</span>
                    </div>
                    <div className="text-xs font-bold text-slate-100">{lm.name}</div>
                    <p className="text-[11px] text-slate-400 leading-tight">{lm.indoorInstructions}</p>
                    {lm.fareOrFee && (
                      <div className="text-[10px] font-semibold text-cyan-400">{lm.fareOrFee}</div>
                    )}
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
                [destination.latitude, destination.longitude],
              ]}
              pathOptions={{
                color: selectedLandmark.type === 'gate' ? '#10b981' : selectedLandmark.type === 'parking' ? '#f59e0b' : '#8b5cf6',
                weight: 4,
                dashArray: '4, 8',
                opacity: 0.9,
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

        {/* Map Legend & Active Landmark Indicator Overlay */}
        <div className="absolute bottom-3 left-3 z-[1000] bg-slate-950/90 backdrop-blur-md border border-slate-800/90 rounded-xl px-3 py-1.5 shadow-lg flex items-center gap-3 text-[11px] text-slate-300">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-cyan-400" />
            <span>Origin</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
            <span>Cinema</span>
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

      {/* Selected Landmark Guidance & Indoor Connection Card */}
      {selectedLandmark ? (
        <div className="p-3 bg-gradient-to-r from-slate-900 to-slate-950 border border-slate-700/80 rounded-xl shadow-lg space-y-2 animate-in fade-in duration-200">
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
                {selectedLandmark.type === 'gate' ? <Car className="w-4 h-4" /> : selectedLandmark.type === 'parking' ? <ParkingSquare className="w-4 h-4" /> : <Train className="w-4 h-4" />}
              </span>
              <div>
                <span className="text-[10px] text-slate-400 uppercase font-bold block leading-none">
                  Selected Venue Landmark Connection:
                </span>
                <h4 className="text-xs font-bold text-white mt-0.5">{selectedLandmark.name}</h4>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Badge variant="primary" size="sm" className="bg-slate-800 text-cyan-300 text-[10px]">
                <Footprints className="w-3 h-3 mr-1" />
                ~{selectedLandmark.walkTimeMinutes}m walk ({selectedLandmark.distanceOffsetMeters}m)
              </Badge>
              <button
                onClick={() => handleSelectLandmark(null)}
                className="text-[10px] text-slate-400 hover:text-white px-1.5 py-0.5 rounded hover:bg-slate-800"
              >
                Reset
              </button>
            </div>
          </div>

          <div className="p-2 bg-slate-950/70 border border-slate-800/80 rounded-lg text-[11px] text-slate-200 flex items-start gap-2">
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
        <div className="flex items-center justify-between text-[11px] text-slate-400 px-2 py-1 bg-slate-950/60 border border-slate-800/60 rounded-xl">
          <span className="flex items-center gap-1.5">
            <Sparkles className="w-3 h-3 text-cyan-400" />
            <span>Click any landmark pin (🚖 Drop-off, 🅿️ Valet, 🚇 Metro) for indoor directions</span>
          </span>
          <span className="text-[10px] text-slate-500 font-medium">3 Pins Available</span>
        </div>
      )}
    </div>
  );
};
