import React, { useState, useMemo } from 'react';
import {
  Clock,
  Navigation,
  Gauge,
  ChevronDown,
  ChevronUp,
  ChevronRight,
  MapPin,
  Car,
  ExternalLink,
  ShieldAlert,
  Sparkles,
  Timer,
  Info,
  Bike
} from 'lucide-react';
import { getRideHailingOptions } from '../../services/companionService';

export function RouteMetricsCard({
  route,
  showTimeStr = '17:00',
  travelMode = 'driving',
  rainProbability = 0,
  weatherCondition = '',
  theatreName = 'Event Venue',
  squadMemberCount = 1
}) {
  const [showSteps, setShowSteps] = useState(true);
  const [showRideOptions, setShowRideOptions] = useState(true);
  const [showBufferDetails, setShowBufferDetails] = useState(false);
  const [selectedProvider, setSelectedProvider] = useState('all'); // 'all' | 'uber' | 'ola' | 'rapido'

  // Dynamic Departure Time & Buffer Calculation
  const {
    transitMinutes,
    rainBufferMinutes,
    seatingBufferMinutes,
    totalBufferMinutes,
    formattedLeaveByTime,
    countdownText,
    modeWarning,
    breakdownChips
  } = useMemo(() => {
    const transit = route?.durationMinutes || 20;
    const rain = rainProbability >= 30 ? 10 : 0;
    const seating = 15; // 15 mins to park, scan tickets, reach seats
    const total = transit + rain + seating;

    // Parse showtime (e.g. "5:00 PM" or "Today • 5:00 PM" or "17:00")
    let targetHour = 17;
    let targetMinute = 0;

    const timeMatches = (showTimeStr || '').match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
    if (timeMatches) {
      let h = parseInt(timeMatches[1], 10);
      const m = parseInt(timeMatches[2], 10);
      const ampm = timeMatches[3] ? timeMatches[3].toUpperCase() : '';

      if (ampm === 'PM' && h < 12) h += 12;
      if (ampm === 'AM' && h === 12) h = 0;
      targetHour = h;
      targetMinute = m;
    }

    const now = new Date();
    const showDate = new Date();
    showDate.setHours(targetHour, targetMinute, 0, 0);

    // If showtime is already past today, set to tomorrow
    if (showDate.getTime() < now.getTime()) {
      showDate.setDate(showDate.getDate() + 1);
    }

    // Leave-by timestamp
    const leaveByDate = new Date(showDate.getTime() - total * 60 * 1000);
    const leaveHour = leaveByDate.getHours();
    const leaveMin = leaveByDate.getMinutes();
    const ampmStr = leaveHour >= 12 ? 'PM' : 'AM';
    const displayH = leaveHour % 12 || 12;
    const displayM = leaveMin < 10 ? `0${leaveMin}` : leaveMin;
    const formattedLeaveBy = `${displayH}:${displayM} ${ampmStr}`;

    // Countdown calculation
    const diffMs = leaveByDate.getTime() - now.getTime();
    let cdText = 'Depart shortly';
    if (diffMs > 0) {
      const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
      const diffMins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
      if (diffHours > 0) {
        cdText = `Leave in ${diffHours}h ${diffMins}m`;
      } else {
        cdText = `Leave in ${diffMins} mins`;
      }
    } else {
      cdText = 'Time to leave now!';
    }

    // Rain warning for 2-wheeler or walking
    let hasWarning = false;
    let warnMsg = '';
    if (rainProbability >= 30 && (travelMode === 'two-wheeler' || travelMode === 'walking')) {
      hasWarning = true;
      warnMsg = `High rain probability (${rainProbability}%) detected along your route. Switch to a Cab (Uber / Ola / Rapido) for a dry, punctual arrival.`;
    }

    const chips = [
      { label: 'Transit ETA', time: `${transit}m` },
      { label: 'Venue Seating', time: `${seating}m` },
      ...(rain > 0 ? [{ label: 'Rain Contingency', time: `+${rain}m` }] : [])
    ];

    return {
      transitMinutes: transit,
      rainBufferMinutes: rain,
      seatingBufferMinutes: seating,
      totalBufferMinutes: total,
      formattedLeaveByTime: formattedLeaveBy,
      countdownText: cdText,
      modeWarning: { hasWarning, message: warnMsg },
      breakdownChips: chips
    };
  }, [route?.durationMinutes, rainProbability, showTimeStr, travelMode]);

  // Live Ride Hailing Options (Uber, Ola, Rapido)
  const rideHailingData = useMemo(() => {
    if (!route || !route.origin || !route.destination) return null;
    return getRideHailingOptions(
      route.origin,
      route.destination,
      theatreName,
      route.distanceKm || 10,
      travelMode
    );
  }, [route, theatreName, travelMode]);

  const trafficBadge = {
    LOW: { label: 'Light Traffic', color: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' },
    MODERATE: { label: 'Moderate Traffic', color: 'bg-amber-500/20 text-amber-400 border-amber-500/30' },
    HEAVY: { label: 'Heavy Traffic (+10m added)', color: 'bg-rose-500/20 text-rose-400 border-rose-500/30' }
  }[route?.trafficIndicator || 'MODERATE'];

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4.5 shadow-xl space-y-4">
      {/* 1. DYNAMIC "LEAVE-BY" COUNTDOWN BANNER */}
      <div className="p-4 bg-gradient-to-r from-rose-950/60 via-slate-900 to-slate-950 border border-rose-800/60 rounded-xl shadow-md space-y-2.5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-rose-600/20 border border-rose-600/40 flex items-center justify-center text-rose-400 flex-shrink-0">
              <Timer className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <span className="text-[10px] text-rose-300 uppercase font-extrabold tracking-wider block">
                Target Departure Window
              </span>
              <div className="flex items-baseline gap-2 mt-0.5">
                <span className="text-lg sm:text-xl font-black text-white">
                  Leave by {formattedLeaveByTime}
                </span>
                <span className="text-xs text-rose-300 font-semibold">
                  (for showtime)
                </span>
              </div>
            </div>
          </div>

          <span className="px-3 py-1.5 rounded-xl bg-rose-600 text-white font-extrabold text-xs shadow-md">
            {countdownText}
          </span>
        </div>

        {/* Buffer Breakdown Bar */}
        <div className="pt-2 border-t border-rose-900/40 flex items-center justify-between text-xs text-slate-300">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[10px] text-slate-400 uppercase font-semibold">Included Buffer:</span>
            {breakdownChips.map((chip, idx) => (
              <span
                key={idx}
                className="px-2 py-0.5 bg-slate-950/80 border border-slate-800 rounded-md text-[10px] font-bold text-slate-200"
              >
                {chip.label}: <strong className="text-cyan-400">{chip.time}</strong>
              </span>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowBufferDetails(!showBufferDetails)}
            className="text-[10px] text-rose-400 hover:text-rose-300 flex items-center gap-0.5 font-bold flex-shrink-0"
          >
            <Info className="w-3.5 h-3.5" />
            <span>{totalBufferMinutes}m total buffer</span>
          </button>
        </div>

        {/* Buffer Details Accordion */}
        {showBufferDetails && (
          <div className="p-3 bg-slate-950/90 rounded-lg border border-slate-800 text-[11px] text-slate-300 space-y-1 animate-in fade-in duration-150">
            <div className="font-bold text-white text-[10px] uppercase tracking-wide">
              How Departure is Calculated:
            </div>
            <p className="text-[11px] text-slate-400 leading-snug">
              • <strong>Transit Duration:</strong> ~{transitMinutes} mins based on live OSRM routing.
              <br />
              • <strong>Cinema Seating:</strong> {seatingBufferMinutes} mins for turnstile gate scan, security, and seating.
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
            <span className="font-extrabold text-xs text-white">Weather Route Advisory</span>
          </div>
          <p className="text-[11px] text-amber-300/90 leading-relaxed pl-6">
            {modeWarning.message}
          </p>
        </div>
      )}

      {/* 3. CORE ROUTE STATS (Transit ETA + Distance) */}
      <div className="grid grid-cols-2 gap-3">
        {/* Transit Duration */}
        <div className="p-3 bg-slate-950/80 border border-slate-800 rounded-xl flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-sky-950/60 border border-sky-800/60 flex items-center justify-center text-sky-400 flex-shrink-0">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] text-slate-400 uppercase font-semibold block leading-tight">
              Transit Duration
            </span>
            <div className="flex items-baseline gap-1 mt-0.5">
              <span className="text-xl font-extrabold text-white leading-none">
                {route?.durationMinutes || 22}
              </span>
              <span className="text-xs text-slate-400 font-medium">mins</span>
            </div>
            <span className="text-[10px] text-cyan-300 block mt-0.5">
              Door-to-Gate ETA
            </span>
          </div>
        </div>

        {/* Distance */}
        <div className="p-3 bg-slate-950/80 border border-slate-800 rounded-xl flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-rose-950/60 border border-rose-800/60 flex items-center justify-center text-rose-400 flex-shrink-0">
            <Navigation className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] text-slate-400 uppercase font-semibold block leading-tight">
              Total Distance
            </span>
            <div className="flex items-baseline gap-1 mt-0.5">
              <span className="text-xl font-extrabold text-white leading-none">
                {route?.distanceKm || 9.4}
              </span>
              <span className="text-xs text-slate-400 font-medium">km</span>
            </div>
            <span className="text-[10px] text-slate-400 block mt-0.5">
              Optimal Corridor
            </span>
          </div>
        </div>
      </div>

      {/* Traffic Summary Strip */}
      <div className="flex items-center justify-between text-xs py-2 px-3 bg-slate-950/60 rounded-xl border border-slate-800">
        <div className="flex items-center gap-1.5 truncate max-w-[65%]">
          <MapPin className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
          <span className="text-slate-300 truncate font-medium">
            via {route?.summary || 'Main transit corridor'}
          </span>
        </div>
        <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${trafficBadge.color}`}>
          {trafficBadge.label}
        </span>
      </div>

      {/* ========================================================================= */}
      {/* 4. RIDE-HAILING HYPERLINKS & REDIRECTIONS (UBER, OLA, RAPIDO)             */}
      {/* ========================================================================= */}
      {rideHailingData && (
        <div className="p-4 bg-slate-950 rounded-2xl border border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Car className="w-4 h-4 text-amber-400" />
              <div>
                <h4 className="text-xs font-bold text-white">
                  Ride to Venue • Direct App Redirection
                </h4>
                <span className="text-[10px] text-slate-400">
                  Prefilled pickup & destination coordinates
                </span>
              </div>
            </div>

            {/* Provider Filter Tabs */}
            <div className="flex items-center gap-1 bg-slate-900 p-0.5 rounded-lg border border-slate-800 text-[10px] font-bold">
              {['all', 'uber', 'ola', 'rapido'].map((pid) => (
                <button
                  key={pid}
                  type="button"
                  onClick={() => setSelectedProvider(pid)}
                  className={`px-2 py-1 rounded-md transition-colors ${
                    selectedProvider === pid
                      ? 'bg-amber-500 text-black font-black'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {pid.toUpperCase()}
                </button>
              ))}
            </div>
          </div>

          {/* Ride Options Grid with Direct Redirect Hyperlinks */}
          <div className="space-y-2">
            {rideHailingData.providers
              .filter((p) => selectedProvider === 'all' || p.id === selectedProvider)
              .map((provider) => (
                <div key={provider.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] px-1">
                    <span className="font-extrabold text-white flex items-center gap-1.5">
                      <span className={`w-2 h-2 rounded-full ${provider.id === 'uber' ? 'bg-white' : provider.id === 'ola' ? 'bg-emerald-400' : 'bg-amber-400'}`} />
                      <span>{provider.name}</span>
                    </span>
                    <a
                      href={provider.redirectUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[10px] text-amber-400 hover:text-amber-300 font-bold flex items-center gap-1 hover:underline"
                    >
                      <span>Open {provider.name}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                    {provider.options.map((opt, i) => (
                      <a
                        key={i}
                        href={opt.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-2.5 rounded-xl bg-slate-900/90 hover:bg-slate-850 border border-slate-800/90 hover:border-amber-500/50 transition-all group flex flex-col justify-between block"
                      >
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-white text-xs group-hover:text-amber-300 transition-colors">
                              {opt.name}
                            </span>
                            <span className="text-[10px] text-slate-400 font-mono">{opt.eta}</span>
                          </div>
                          <span className="text-[10px] text-slate-400 block mt-0.5 line-clamp-1">
                            {opt.type}
                          </span>

                          {/* Travel Mode Recommendation Tags */}
                          {travelMode === 'two-wheeler' && (opt.name.includes('Bike') || opt.name.includes('Moto')) && (
                            <span className="inline-block mt-1 px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[9px] font-bold">
                              ⚡ Fastest 2-Wheeler
                            </span>
                          )}
                          {travelMode === 'driving' && (opt.name.includes('Go') || opt.name.includes('Mini') || opt.name.includes('Economy')) && (
                            <span className="inline-block mt-1 px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300 border border-sky-500/40 text-[9px] font-bold">
                              ★ Top Value AC Cab
                            </span>
                          )}
                          {squadMemberCount > 1 && (opt.name.includes('XL') || opt.name.includes('SUV')) && (
                            <span className="inline-block mt-1 px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300 border border-purple-500/40 text-[9px] font-bold">
                              👥 6-Seater Squad SUV
                            </span>
                          )}
                        </div>

                        {/* Squad Fare Split when traveling with friends */}
                        {squadMemberCount > 1 && (
                          <div className="text-[10px] text-emerald-300 font-bold bg-emerald-950/70 px-2 py-0.5 rounded border border-emerald-800/60 mt-2 flex items-center justify-between">
                            <span className="text-[9px] text-emerald-400 font-semibold">Squad Split ({squadMemberCount}x):</span>
                            <span>₹{Math.round(opt.fareNum / squadMemberCount)}/ea</span>
                          </div>
                        )}

                        <div className="mt-2.5 pt-1.5 border-t border-slate-800 flex items-center justify-between">
                          <span className="font-extrabold text-emerald-400 text-xs">
                            {opt.fareRange}
                          </span>
                          <span className="text-[10px] font-bold text-amber-400 group-hover:underline flex items-center gap-0.5">
                            <span>Book</span>
                            <ChevronRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                          </span>
                        </div>
                      </a>
                    ))}
                  </div>
                </div>
              ))}
          </div>

          {/* Google Maps External Link Button */}
          {rideHailingData.summary.googleMapsUrl && (
            <div className="pt-1">
              <a
                href={rideHailingData.summary.googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-2.5 px-3 rounded-xl bg-slate-900 hover:bg-slate-850 border border-slate-800 text-slate-200 hover:text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors"
              >
                <Navigation className="w-3.5 h-3.5 text-sky-400" />
                <span>Open Turn-by-Turn Navigation in Google Maps</span>
                <ExternalLink className="w-3 h-3 text-slate-400" />
              </a>
            </div>
          )}
        </div>
      )}

      {/* 5. TURN-BY-TURN STEP NAVIGATION ACCORDION */}
      {route?.steps && route.steps.length > 0 && (
        <div>
          <button
            type="button"
            onClick={() => setShowSteps(!showSteps)}
            className="w-full flex items-center justify-between text-xs font-semibold text-slate-400 hover:text-slate-200 py-1 transition-colors"
          >
            <span>Turn-by-Turn Route Cues ({route.steps.length} checkpoints)</span>
            {showSteps ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>

          {showSteps && (
            <div className="mt-2 space-y-1.5 max-h-44 overflow-y-auto pr-1">
              {route.steps.map((step, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-2 text-[11px] text-slate-300 p-2 bg-slate-950/80 rounded-lg border border-slate-800"
                >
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
}
