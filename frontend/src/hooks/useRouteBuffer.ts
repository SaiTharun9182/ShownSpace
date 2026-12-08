import { useMemo } from 'react';
import { RouteDetails } from '../types';

interface UseRouteBufferProps {
  route?: RouteDetails | null;
  rawShowTime?: string;
  travelMode?: 'driving' | 'two-wheeler' | 'transit' | 'walking';
  rainProbability?: number;
  condition?: string;
}

export function useRouteBuffer({
  route,
  rawShowTime = '19:30',
  travelMode = 'driving',
  rainProbability = 0,
  condition = '',
}: UseRouteBufferProps) {
  // 1. Parse showtime hour and minute
  const { showHour, showMinute } = useMemo(() => {
    let h = 19;
    let m = 30;
    const match = rawShowTime.match(/(\d{1,2}):(\d{2})/);
    if (match) {
      h = parseInt(match[1], 10);
      m = parseInt(match[2], 10);
      if (rawShowTime.toLowerCase().includes('pm') && h < 12) h += 12;
      if (rawShowTime.toLowerCase().includes('am') && h === 12) h = 0;
    }
    return { showHour: h, showMinute: m };
  }, [rawShowTime]);

  // 2. Base transit duration
  const transitMinutes = route?.durationMinutes || 25;

  // 3. Rain buffer (+10 min if rain > 30% or condition contains rain/storm)
  const isRainy = rainProbability >= 30 || condition.toLowerCase().includes('rain') || condition.toLowerCase().includes('storm');
  const rainBufferMinutes = isRainy ? 10 : 0;

  // 4. Cinema security & seating buffer
  const cinemaBufferMinutes = 15; // 15 mins to park, clear security, take escalator and get seated

  // 5. Heavy traffic buffer
  const trafficBufferMinutes = route?.trafficIndicator === 'HEAVY' ? 8 : 0;

  // 6. Total travel buffer required
  const totalTravelBufferMinutes = transitMinutes + rainBufferMinutes + cinemaBufferMinutes + trafficBufferMinutes;

  // 7. Calculate Leave-By Time
  const { formattedLeaveByTime, minutesUntilLeaveBy, isPastLeaveBy } = useMemo(() => {
    const showTotalMinutes = showHour * 60 + showMinute;
    let leaveTotalMinutes = showTotalMinutes - totalTravelBufferMinutes;
    if (leaveTotalMinutes < 0) leaveTotalMinutes += 24 * 60;

    const leaveH = Math.floor(leaveTotalMinutes / 60) % 24;
    const leaveM = leaveTotalMinutes % 60;

    const targetDate = new Date();
    targetDate.setHours(leaveH, leaveM, 0, 0);

    const formatted = targetDate.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });

    const now = new Date();
    const currentTotalMinutes = now.getHours() * 60 + now.getMinutes();
    const diff = leaveTotalMinutes - currentTotalMinutes;

    return {
      formattedLeaveByTime: formatted,
      minutesUntilLeaveBy: diff,
      isPastLeaveBy: diff < 0 && diff > -180, // within 3 hours late
    };
  }, [showHour, showMinute, totalTravelBufferMinutes]);

  // 8. Countdown Pill Text
  const countdownText = useMemo(() => {
    if (minutesUntilLeaveBy > 60) {
      const hrs = Math.floor(minutesUntilLeaveBy / 60);
      const mins = minutesUntilLeaveBy % 60;
      return `Leave in ~${hrs}h ${mins > 0 ? `${mins}m` : ''}`;
    }
    if (minutesUntilLeaveBy > 0) {
      return `Leave in ${minutesUntilLeaveBy} mins`;
    }
    if (minutesUntilLeaveBy === 0) {
      return 'Depart now to arrive on time';
    }
    return `Target departure was ${formattedLeaveByTime}`;
  }, [minutesUntilLeaveBy, formattedLeaveByTime]);

  // 9. Weather & Transport Mode Synced Warning
  const modeWarning = useMemo(() => {
    if ((travelMode === 'walking' || travelMode === 'two-wheeler') && isRainy) {
      return {
        hasWarning: true,
        mode: travelMode,
        title: travelMode === 'two-wheeler' ? 'Slippery Road & Wet Weather Warning' : 'Rain Exposure Advisory',
        message:
          travelMode === 'two-wheeler'
            ? `Rain showers (${rainProbability}%) predicted along route. Two-wheeler ride may be hazardous. Auto/Cab or Metro recommended.`
            : `Rain showers (${rainProbability}%) predicted. Walking route lacks continuous cover. Consider Metro or Cab.`,
        suggestedMode: 'Cab or Metro',
      };
    }
    return { hasWarning: false, message: null };
  }, [travelMode, isRainy, rainProbability]);

  // 10. Buffer breakdown chips
  const breakdownChips = [
    { label: 'Transit Duration', time: `${transitMinutes}m`, tag: 'Route ETA' },
    { label: 'Cinema Entry & Popcorn', time: `${cinemaBufferMinutes}m`, tag: 'Pre-show' },
    ...(rainBufferMinutes > 0
      ? [{ label: 'Rain Weather Buffer', time: `+${rainBufferMinutes}m`, tag: 'Weather' }]
      : []),
    ...(trafficBufferMinutes > 0
      ? [{ label: 'Heavy Traffic Margin', time: `+${trafficBufferMinutes}m`, tag: 'Traffic' }]
      : []),
  ];

  return {
    transitMinutes,
    rainBufferMinutes,
    cinemaBufferMinutes,
    trafficBufferMinutes,
    totalTravelBufferMinutes,
    formattedLeaveByTime,
    minutesUntilLeaveBy,
    countdownText,
    isRainy,
    modeWarning,
    breakdownChips,
  };
}
