import React, { useState, useMemo } from 'react';
import { RouteDetails } from '../../types';
import { useRouteBuffer } from '../../hooks/useRouteBuffer';
import { getRideOptions } from '../../utils/rideHailing';
import { useStore } from '../../store/useStore';
import {
  Clock,
  Navigation,
  Gauge,
  ChevronDown,
  ChevronUp,
  ChevronRight,
  MapPin,
  AlertTriangle,
  Car,
  ExternalLink,
  ShieldAlert,
  Sparkles,
  Timer,
  Info,
  Zap,
} from 'lucide-react';
import { Badge } from '../ui/Badge';

interface RouteMetricsCardProps {
  route: RouteDetails;
  showTimeStr?: string;
  travelMode?: 'driving' | 'two-wheeler' | 'transit' | 'walking';
  rainProbability?: number;
  weatherCondition?: string;
  theatreName?: string;
}

export const RouteMetricsCard: React.FC<RouteMetricsCardProps> = ({
  route,
  showTimeStr = '19:30',
  travelMode = 'driving',
  rainProbability = 0,
  weatherCondition = '',
  theatreName = 'Cinema Theatre',
}) => {
  const { setIsRideModalOpen, setSelectedRideProviderFilter } = useStore();
  const [showSteps, setShowSteps] = useState(false);
  const [showRideOptions, setShowRideOptions] = useState(false);
  const [showBufferDetails, setShowBufferDetails] = useState(false);

  // Hook calculating the dynamic Leave-By countdown and weather transport warnings
  const {
    transitMinutes,
    rainBufferMinutes,
    cinemaBufferMinutes,
    totalTravelBufferMinutes,
    formattedLeaveByTime,
    countdownText,
    modeWarning,
    breakdownChips,
  } = useRouteBuffer({
    route,
    rawShowTime: showTimeStr,
    travelMode,
    rainProbability,
    condition: weatherCondition,
  });

  // Calculate arrival time based on now + duration
  const arrivalTime = useMemo(() => {
    const now = new Date();
    now.setMinutes(now.getMinutes() + route.durationMinutes);
    return now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
  }, [route.durationMinutes]);

  // Ride Hailing options for Uber & Ola
  const rideOptions = useMemo(() => {
    return getRideOptions(
      route.origin.latitude,
      route.origin.longitude,
      route.destination.latitude,
      route.destination.longitude,
      theatreName,
      route.distanceKm
    );
  }, [route, theatreName]);

  const trafficBadge = {
    LOW: { label: 'Light Traffic', variant: 'success' as const, color: 'text-emerald-400' },
    MODERATE: { label: 'Moderate Traffic', variant: 'warning' as const, color: 'text-amber-400' },
    HEAVY: { label: 'Heavy Traffic (+8m added)', variant: 'danger' as const, color: 'text-rose-400' },
  }[route.trafficIndicator] || { label: 'Standard Traffic', variant: 'default' as const, color: 'text-slate-300' };

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-lg space-y-3.5">
      
      {/* 1. DYNAMIC "LEAVE-BY" COUNTDOWN PILL / CARD */}
      <div className="p-3.5 bg-gradient-to-r from-rose-950/50 via-slate-900 to-slate-950 border border-rose-800/60 rounded-xl shadow-md space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-rose-600/20 border border-rose-600/40 flex items-center justify-center text-rose-400">
              <Timer className="w-4 h-4 animate-pulse" />
            </div>
            <div>
              <span className="text-[10px] text-rose-300 uppercase font-extrabold tracking-wider block">
                Target Departure Window
              </span>
              <div className="flex items-baseline gap-1.5 mt-0.5">
                <span className="text-base sm:text-lg font-black text-white">
                  Leave by {formattedLeaveByTime}
                </span>
                <span className="text-[11px] text-rose-300 font-semibold">
                  (for {showTimeStr} show)
                </span>
              </div>
            </div>
          </div>

          <Badge variant="primary" size="sm" className="bg-rose-600 font-bold text-white text-[11px] px-2.5 py-1">
            {countdownText}
          </Badge>
        </div>

        {/* Buffer Breakdown Bar */}
        <div className="pt-1 border-t border-rose-900/30 flex items-center justify-between text-[11px] text-slate-300">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[10px] text-slate-400 uppercase font-medium">Included Buffer:</span>
            {breakdownChips.map((chip, idx) => (
              <span
                key={idx}
                className="px-1.5 py-0.5 bg-slate-950/80 border border-slate-800 rounded text-[10px] font-semibold text-slate-200"
              >
                {chip.label}: <strong className="text-cyan-400">{chip.time}</strong>
              </span>
            ))}
          </div>

          <button
            onClick={() => setShowBufferDetails(!showBufferDetails)}
            className="text-[10px] text-rose-400 hover:text-rose-300 flex items-center gap-0.5 font-bold flex-shrink-0 ml-2"
          >
            <Info className="w-3 h-3" />
            <span>{totalTravelBufferMinutes}m total</span>
          </button>
        </div>

        {/* Buffer details explanation accordion */}
        {showBufferDetails && (
          <div className="p-2.5 bg-slate-950/90 rounded-lg border border-slate-800 text-[11px] text-slate-300 space-y-1 animate-in fade-in duration-150">
            <div className="font-bold text-white text-[10px] uppercase tracking-wide">
              How departure is calculated:
            </div>
            <p className="text-[11px] text-slate-400 leading-snug">
              • <strong>Transit ETA:</strong> {transitMinutes} mins based on live OSRM routing.
              <br />
              • <strong>Cinema Seating:</strong> {cinemaBufferMinutes} mins for parking, security check, and reaching screen.
              {rainBufferMinutes > 0 && (
                <>
                  <br />
                  • <strong className="text-cyan-400">Rain Contingency (+10m):</strong> Added because rain probability is ≥30%.
                </>
              )}
            </p>
          </div>
        )}
      </div>

      {/* 2. WEATHER & TRANSPORT MODE SYNCED WARNING */}
      {modeWarning.hasWarning && (
        <div className="p-3 rounded-xl bg-amber-950/40 border border-amber-800/80 text-amber-200 space-y-1 animate-in slide-in-from-top-1">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-amber-400 flex-shrink-0 animate-bounce" />
            <span className="font-extrabold text-xs text-white">{modeWarning.title}</span>
          </div>
          <p className="text-[11px] text-amber-300/90 leading-relaxed pl-6">
            {modeWarning.message}
          </p>
          <div className="pl-6 pt-0.5 flex items-center gap-2">
            <span className="text-[10px] font-bold text-amber-400 uppercase">Suggested Alternative:</span>
            <span className="text-[10px] bg-amber-900/60 px-2 py-0.5 rounded font-bold text-amber-200">
              🚖 Auto/Cab or 🚇 Metro
            </span>
          </div>
        </div>
      )}

      {/* 3. CORE ROUTE STATS (Transit ETA + Distance) */}
      <div className="grid grid-cols-2 gap-3">
        {/* Transit Duration */}
        <div className="p-3 bg-slate-950/70 border border-slate-800/80 rounded-xl flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-cyan-950/60 border border-cyan-800/60 flex items-center justify-center text-cyan-400">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] text-slate-400 uppercase font-semibold block leading-tight">
              Estimated Transit
            </span>
            <div className="flex items-baseline gap-1 mt-0.5">
              <span className="text-xl font-extrabold text-white leading-none">
                {route.durationMinutes}
              </span>
              <span className="text-xs text-slate-400 font-medium">mins</span>
            </div>
            <span className="text-[10px] text-cyan-300 block mt-0.5">
              ETA: {arrivalTime}
            </span>
          </div>
        </div>

        {/* Distance */}
        <div className="p-3 bg-slate-950/70 border border-slate-800/80 rounded-xl flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-rose-950/60 border border-rose-800/60 flex items-center justify-center text-rose-400">
            <Navigation className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] text-slate-400 uppercase font-semibold block leading-tight">
              Route Distance
            </span>
            <div className="flex items-baseline gap-1 mt-0.5">
              <span className="text-xl font-extrabold text-white leading-none">
                {route.distanceKm}
              </span>
              <span className="text-xs text-slate-400 font-medium">km</span>
            </div>
            <span className="text-[10px] text-slate-400 block mt-0.5">
              Door-to-Door
            </span>
          </div>
        </div>
      </div>

      {/* 2. IN-APP RIDE BOOKING PRIMARY ACTION BUTTON (Direct In-Tab) */}
      <div className="pt-0.5">
        <button
          onClick={() => {
            setSelectedRideProviderFilter('all');
            setIsRideModalOpen(true);
          }}
          className="w-full flex items-center justify-between p-3 rounded-xl bg-gradient-to-r from-rose-600 via-rose-500 to-amber-500 hover:from-rose-500 hover:to-amber-400 text-white font-extrabold text-xs shadow-lg shadow-rose-950/40 active:scale-[0.98] transition-all group"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-black/25 flex items-center justify-center text-white">
              <Car className="w-4 h-4 group-hover:scale-110 transition-transform" />
            </div>
            <div className="text-left">
              <span className="block leading-tight font-extrabold text-white text-xs">
                Book Ride Directly
              </span>
              <span className="text-[10px] text-rose-100 font-medium block leading-tight">
                Uber • Ola • Rapido from ₹{Math.max(25, Math.round(18 + route.distanceKm * 8.5))} (Demo, offline)
              </span>
            </div>
          </div>
          <div className="flex items-center gap-1 bg-black/20 hover:bg-black/30 px-2.5 py-1.5 rounded-lg text-[10px] font-bold">
            <span>Compare Fares</span>
            <ChevronRight className="w-3.5 h-3.5 text-white/90 group-hover:translate-x-0.5 transition-transform" />
          </div>
        </button>
      </div>

      {/* Traffic & Corridor Summary */}
      <div className="flex items-center justify-between text-xs py-2 px-3 bg-slate-950/50 rounded-xl border border-slate-800/60">
        <div className="flex items-center gap-1.5 truncate max-w-[60%]">
          <MapPin className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
          <span className="text-slate-300 truncate font-medium">
            via {route.summary || 'Arterial route'}
          </span>
        </div>
        <Badge variant={trafficBadge.variant} size="sm" className="gap-1 flex-shrink-0">
          <Gauge className="w-3 h-3" />
          {trafficBadge.label}
        </Badge>
      </div>

      {/* 4. QUICK RIDE-HAILING INTEGRATION (Uber, Ola & Rapido demo simulation) */}
      <div className="p-3 bg-slate-950/80 border border-slate-800/90 rounded-xl space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Car className="w-4 h-4 text-cyan-400" />
            <span className="text-xs font-bold text-white">Compare & Book Rides (Demo, offline)</span>
          </div>
          <button
            onClick={() => setShowRideOptions(!showRideOptions)}
            className="text-[11px] font-bold text-cyan-400 hover:text-cyan-300 flex items-center gap-1"
          >
            <span>{showRideOptions ? 'Hide Fares' : 'View Fare Estimates'}</span>
            {showRideOptions ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          </button>
        </div>

        {/* Quick Action In-App Modal Buttons across 3 Providers */}
        <div className="grid grid-cols-3 gap-2">
          {/* Uber Quick Action */}
          <button
            onClick={() => {
              setSelectedRideProviderFilter('uber');
              setIsRideModalOpen(true);
            }}
            className="flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl bg-black hover:bg-slate-900 border border-slate-700 text-white font-bold text-xs transition-colors shadow-sm"
          >
            <span className="w-2 h-2 rounded-full bg-cyan-400" />
            <span>Uber</span>
          </button>

          {/* Ola Quick Action */}
          <button
            onClick={() => {
              setSelectedRideProviderFilter('ola');
              setIsRideModalOpen(true);
            }}
            className="flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl bg-gradient-to-r from-emerald-950 to-slate-950 hover:from-emerald-900 hover:to-slate-900 border border-emerald-800/80 text-white font-bold text-xs transition-colors shadow-sm"
          >
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            <span>Ola</span>
          </button>

          {/* Rapido Quick Action */}
          <button
            onClick={() => {
              setSelectedRideProviderFilter('rapido');
              setIsRideModalOpen(true);
            }}
            className="flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl bg-gradient-to-r from-amber-950 to-slate-950 hover:from-amber-900 hover:to-slate-900 border border-amber-800/80 text-white font-bold text-xs transition-colors shadow-sm"
          >
            <span className="w-2 h-2 rounded-full bg-amber-400" />
            <span>Rapido</span>
          </button>
        </div>

        {/* Detailed Ride Options & Estimated Fare Ranges Accordion */}
        {showRideOptions && (
          <div className="pt-2 space-y-2 border-t border-slate-800/80 animate-in fade-in duration-200">
            {rideOptions.map((opt, idx) => (
              <div
                key={idx}
                onClick={() => {
                  setSelectedRideProviderFilter(opt.provider);
                  setIsRideModalOpen(true);
                }}
                className="flex items-center justify-between p-2.5 bg-slate-900/90 hover:bg-slate-850 rounded-xl border border-slate-800/80 hover:border-slate-700 cursor-pointer text-xs transition-colors"
              >
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold text-white">{opt.serviceName}</span>
                    <span className="text-[10px] text-cyan-400 bg-cyan-950/60 px-1.5 py-0.2 rounded font-semibold uppercase">
                      {opt.provider}
                    </span>
                    <span className="text-[10px] text-slate-400 font-semibold">
                      • {opt.etaMinutes}m ETA
                    </span>
                  </div>
                  <span className="text-[10px] text-slate-400 block mt-0.5">{opt.tier}</span>
                </div>

                <div className="text-right">
                  <div className="font-extrabold text-emerald-400 text-xs">
                    {opt.estimatedFareRange}
                  </div>
                  <span className="text-[10px] text-rose-400 font-bold hover:underline">
                    Book In-App ➔
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Turn-by-Turn Navigation cues */}
      {route.steps && route.steps.length > 0 && (
        <div className="pt-1">
          <button
            onClick={() => setShowSteps(!showSteps)}
            className="w-full flex items-center justify-between text-xs font-semibold text-slate-400 hover:text-slate-200 py-1 transition-colors"
          >
            <span>Turn-by-Turn Navigation ({route.steps.length} cues)</span>
            {showSteps ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>

          {showSteps && (
            <div className="mt-2 space-y-1.5 max-h-40 overflow-y-auto pr-1">
              {route.steps.map((step, idx) => (
                <div key={idx} className="flex items-start gap-2 text-[11px] text-slate-300 p-2 bg-slate-950/80 rounded-lg border border-slate-800/50">
                  <span className="w-4 h-4 rounded-full bg-slate-800 text-slate-400 flex items-center justify-center font-bold text-[9px] flex-shrink-0 mt-0.5">
                    {idx + 1}
                  </span>
                  <span>{step}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

    </div>
  );
};
