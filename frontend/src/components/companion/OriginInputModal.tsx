import React, { useState } from 'react';
import { useStore, PRESET_ORIGINS, UserLocation } from '../../store/useStore';
import { MapPin, Navigation, Crosshair, X, Check, Search } from 'lucide-react';
import { Button } from '../ui/Button';

export const OriginInputModal: React.FC = () => {
  const {
    selectedCity,
    userLocation,
    setUserLocation,
    isOriginModalOpen,
    setIsOriginModalOpen,
  } = useStore();

  const [detecting, setDetecting] = useState(false);
  const [detectError, setDetectError] = useState<string | null>(null);

  // Manual coordinate fields
  const [customLat, setCustomLat] = useState(userLocation.latitude.toString());
  const [customLon, setCustomLon] = useState(userLocation.longitude.toString());
  const [customLabel, setCustomLabel] = useState(userLocation.label);

  if (!isOriginModalOpen) return null;

  const presets = PRESET_ORIGINS[selectedCity] || PRESET_ORIGINS['Mumbai'];

  // Handle HTML5 navigator.geolocation
  const handleDetectLocation = () => {
    if (!navigator.geolocation) {
      setDetectError('Geolocation is not supported by your browser.');
      return;
    }

    setDetecting(true);
    setDetectError(null);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setDetecting(false);
        const newLoc: UserLocation = {
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          label: 'Current Detected GPS Location',
          isAutoDetected: true,
        };
        setUserLocation(newLoc);
        setIsOriginModalOpen(false);
      },
      (err) => {
        setDetecting(false);
        setDetectError('Location access was denied or timed out. Please choose a preset below.');
      },
      { timeout: 8000, enableHighAccuracy: true }
    );
  };

  const handleApplyCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const lat = parseFloat(customLat);
    const lon = parseFloat(customLon);
    if (isNaN(lat) || isNaN(lon)) {
      setDetectError('Please enter valid numeric latitude and longitude.');
      return;
    }

    setUserLocation({
      latitude: lat,
      longitude: lon,
      label: customLabel || `Custom Point (${lat.toFixed(3)}, ${lon.toFixed(3)})`,
    });
    setIsOriginModalOpen(false);
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl">
        
        {/* Close Button */}
        <button
          onClick={() => setIsOriginModalOpen(false)}
          className="absolute top-5 right-5 p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 mb-5">
          <div className="w-10 h-10 rounded-xl bg-cyan-950/80 border border-cyan-800/80 flex items-center justify-center text-cyan-400">
            <Navigation className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-white">Select Travel Origin</h2>
            <p className="text-xs text-slate-400">
              Calculate travel duration and directions to any cinema in {selectedCity}
            </p>
          </div>
        </div>

        {/* GPS Auto-detect button */}
        <div className="mb-5">
          <button
            onClick={handleDetectLocation}
            disabled={detecting}
            className="w-full flex items-center justify-center gap-2.5 py-3 px-4 bg-gradient-to-r from-cyan-600 to-cyan-700 hover:from-cyan-500 hover:to-cyan-600 text-white font-bold text-sm rounded-xl shadow-lg shadow-cyan-950/50 transition-all active:scale-[0.98] disabled:opacity-60"
          >
            <Crosshair className={`w-4 h-4 ${detecting ? 'animate-spin' : ''}`} />
            <span>{detecting ? 'Acquiring GPS Satellite Lock...' : 'Auto-Detect My Current GPS Location'}</span>
          </button>
          {detectError && (
            <p className="text-xs text-rose-400 mt-2 text-center bg-rose-950/30 p-2 rounded-lg border border-rose-900/40">
              {detectError}
            </p>
          )}
        </div>

        {/* Popular City Presets */}
        <div className="mb-6">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block mb-2.5">
            Popular {selectedCity} Hubs:
          </span>
          <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
            {presets.map((preset, idx) => {
              const isSelected =
                Math.abs(userLocation.latitude - preset.latitude) < 0.001 &&
                Math.abs(userLocation.longitude - preset.longitude) < 0.001;

              return (
                <button
                  key={idx}
                  onClick={() => {
                    setUserLocation(preset);
                    setIsOriginModalOpen(false);
                  }}
                  className={`w-full flex items-center justify-between p-3 rounded-xl border text-left text-xs transition-all ${
                    isSelected
                      ? 'bg-rose-950/40 border-rose-600 text-white font-bold'
                      : 'bg-slate-950/60 border-slate-800 text-slate-300 hover:bg-slate-800/80 hover:text-white'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <MapPin className={`w-3.5 h-3.5 ${isSelected ? 'text-rose-500' : 'text-slate-500'}`} />
                    <span>{preset.label}</span>
                  </div>
                  {isSelected && <Check className="w-4 h-4 text-rose-500" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Custom Coordinate Form */}
        <form onSubmit={handleApplyCustom} className="pt-3 border-t border-slate-800">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-2">
            Or Specify Custom Coordinates:
          </span>
          <div className="grid grid-cols-2 gap-2 mb-2">
            <div>
              <label className="text-[10px] text-slate-400 block mb-0.5">Latitude</label>
              <input
                type="text"
                value={customLat}
                onChange={(e) => setCustomLat(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
              />
            </div>
            <div>
              <label className="text-[10px] text-slate-400 block mb-0.5">Longitude</label>
              <input
                type="text"
                value={customLon}
                onChange={(e) => setCustomLon(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
              />
            </div>
          </div>
          <div className="mb-3">
            <label className="text-[10px] text-slate-400 block mb-0.5">Location Name / Label</label>
            <input
              type="text"
              placeholder="e.g. My Apartment / Office"
              value={customLabel}
              onChange={(e) => setCustomLabel(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
            />
          </div>
          <Button type="submit" variant="secondary" size="sm" className="w-full text-xs">
            Save Custom Origin
          </Button>
        </form>

      </div>
    </div>
  );
};
