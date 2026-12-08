import { useMemo } from 'react';
import { ShowtimeWeather, HourlyForecast, CurrentWeather, Show, Movie } from '../types';

interface UseShowtimeWeatherProps {
  showtimeForecast?: ShowtimeWeather;
  hourlyForecast?: HourlyForecast[];
  currentWeather?: CurrentWeather;
  selectedShow?: Show | null;
  selectedMovie?: Movie | null;
  fallbackShowTime?: string;
}

export type WeatherTheme = 'clear' | 'rain' | 'thunder' | 'cloud' | 'twilight';

export interface WeatherThemeConfig {
  theme: WeatherTheme;
  accentBorder: string;
  glowClass: string;
  gradientBackground: string;
  badgeStyle: string;
  indicatorColor: string;
}

export function useShowtimeWeather({
  showtimeForecast,
  hourlyForecast = [],
  currentWeather,
  selectedShow,
  selectedMovie,
  fallbackShowTime = '19:30',
}: UseShowtimeWeatherProps) {
  // 1. Determine raw showtime string (e.g., "19:30" or "07:30 PM")
  const rawShowTime = selectedShow?.showTime || fallbackShowTime;

  // 2. Parse start hour and minute
  const { startHour, startMinute, formattedStartTime } = useMemo(() => {
    let h = 19;
    let m = 30;

    const match24 = rawShowTime.match(/(\d{1,2}):(\d{2})/);
    if (match24) {
      h = parseInt(match24[1], 10);
      m = parseInt(match24[2], 10);
      if (rawShowTime.toLowerCase().includes('pm') && h < 12) h += 12;
      if (rawShowTime.toLowerCase().includes('am') && h === 12) h = 0;
    }

    const d = new Date();
    d.setHours(h, m, 0, 0);
    const formatted = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });

    return { startHour: h, startMinute: m, formattedStartTime: formatted };
  }, [rawShowTime]);

  // 3. Movie Duration calculation
  const durationMinutes = selectedMovie?.durationMinutes || 128; // default 2h 8m if not selected
  const formattedDuration = useMemo(() => {
    const hrs = Math.floor(durationMinutes / 60);
    const mins = durationMinutes % 60;
    return `${hrs}h ${mins > 0 ? `${mins}m` : ''}`;
  }, [durationMinutes]);

  // 4. Calculate Exit Time
  const { exitHour, exitMinute, formattedExitTime } = useMemo(() => {
    const totalMinutes = startHour * 60 + startMinute + durationMinutes;
    const endH = Math.floor((totalMinutes / 60) % 24);
    const endM = totalMinutes % 60;

    const d = new Date();
    d.setHours(endH, endM, 0, 0);
    const formatted = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });

    return { exitHour: endH, exitMinute: endM, formattedExitTime: formatted };
  }, [startHour, startMinute, durationMinutes]);

  // 5. Find hourly forecast at show start and exit
  const exitHourlyForecast = useMemo(() => {
    if (!hourlyForecast || hourlyForecast.length === 0) return null;

    // Target hour string for exit (e.g. "21:00" or "9 PM")
    const targetExitHourStr = `${exitHour.toString().padStart(2, '0')}:00`;
    
    // Find closest match
    let closest = hourlyForecast[0];
    let minDiff = 999;

    for (const hf of hourlyForecast) {
      const match = hf.time.match(/(\d{1,2})/);
      if (match) {
        let fHour = parseInt(match[1], 10);
        if (hf.time.toLowerCase().includes('pm') && fHour < 12) fHour += 12;
        if (hf.time.toLowerCase().includes('am') && fHour === 12) fHour = 0;
        const diff = Math.abs(fHour - exitHour);
        if (diff < minDiff) {
          minDiff = diff;
          closest = hf;
        }
      }
    }
    return closest;
  }, [hourlyForecast, exitHour]);

  // 6. Rain probability at exit
  const exitRainProbability = exitHourlyForecast?.rainProbability ?? (showtimeForecast?.rainProbability || 20);
  const exitCondition = exitHourlyForecast?.condition || showtimeForecast?.condition || 'Partly Cloudy';
  const exitTempC = exitHourlyForecast?.tempC ?? (showtimeForecast?.tempC || 26);

  // 7. Contextual Advisory Badges
  const exitAdvisory = useMemo(() => {
    if (exitRainProbability >= 60) {
      return {
        level: 'danger' as const,
        title: `Heavy Rain Expected at Show Exit (~${formattedExitTime})`,
        message: `High precipitation (${exitRainProbability}%) forecasted at release. Hail a cab or use covered metro walkway.`,
        badgeText: `🌧️ Rain expected at show exit (~${formattedExitTime}) — Umbrella recommended`,
        isRainy: true,
      };
    }
    if (exitRainProbability >= 30) {
      return {
        level: 'warning' as const,
        title: `Rain Likely at Show Exit (~${formattedExitTime})`,
        message: `Scattered rain showers (${exitRainProbability}%) predicted around ${formattedExitTime}. Keep an umbrella handy.`,
        badgeText: `🌧️ Rain expected at show exit (~${formattedExitTime}) — Umbrella recommended`,
        isRainy: true,
      };
    }
    return {
      level: 'success' as const,
      title: `Pleasant Exit Forecast (~${formattedExitTime})`,
      message: `Clear skies (${exitCondition}, ${Math.round(exitTempC)}°C) projected as you leave the cinema.`,
      badgeText: `✨ Pleasant conditions at show exit (~${formattedExitTime}) — ${exitCondition}`,
      isRainy: false,
    };
  }, [exitRainProbability, formattedExitTime, exitCondition, exitTempC]);

  // 8. Showtime Window Hours for Timeline Highlighting
  const showWindowHours = useMemo(() => {
    const hours: number[] = [];
    const totalMinutes = durationMinutes;
    const endMinutesTotal = startHour * 60 + startMinute + totalMinutes;
    
    for (let m = startHour * 60; m <= endMinutesTotal; m += 60) {
      hours.push(Math.floor((m / 60) % 24));
    }
    return hours;
  }, [startHour, startMinute, durationMinutes]);

  const isHourInShowWindow = (hourStr: string) => {
    const match = hourStr.match(/(\d{1,2})/);
    if (!match) return false;
    let h = parseInt(match[1], 10);
    if (hourStr.toLowerCase().includes('pm') && h < 12) h += 12;
    if (hourStr.toLowerCase().includes('am') && h === 12) h = 0;
    return showWindowHours.includes(h);
  };

  // 9. Ambient Weather Theming
  const themeConfig: WeatherThemeConfig = useMemo(() => {
    const conditionLower = (currentWeather?.condition || showtimeForecast?.condition || '').toLowerCase();
    
    if (conditionLower.includes('thunder') || conditionLower.includes('storm')) {
      return {
        theme: 'thunder',
        accentBorder: 'border-purple-500/50',
        glowClass: 'shadow-lg shadow-purple-950/40',
        gradientBackground: 'bg-gradient-to-br from-purple-950/40 via-indigo-950/30 to-slate-950',
        badgeStyle: 'bg-purple-950/80 border-purple-800 text-purple-200',
        indicatorColor: 'text-purple-400',
      };
    }

    if (conditionLower.includes('rain') || conditionLower.includes('drizzle') || exitRainProbability >= 30) {
      return {
        theme: 'rain',
        accentBorder: 'border-cyan-500/40',
        glowClass: 'shadow-lg shadow-cyan-950/40',
        gradientBackground: 'bg-gradient-to-br from-cyan-950/40 via-blue-950/30 to-slate-950',
        badgeStyle: 'bg-cyan-950/80 border-cyan-800 text-cyan-200',
        indicatorColor: 'text-cyan-400',
      };
    }

    if (startHour >= 17 || startHour <= 6 || conditionLower.includes('clear') || conditionLower.includes('sunny')) {
      return {
        theme: 'twilight',
        accentBorder: 'border-amber-500/40',
        glowClass: 'shadow-lg shadow-amber-950/30',
        gradientBackground: 'bg-gradient-to-br from-amber-950/30 via-slate-900/90 to-slate-950',
        badgeStyle: 'bg-amber-950/80 border-amber-800 text-amber-200',
        indicatorColor: 'text-amber-400',
      };
    }

    return {
      theme: 'cloud',
      accentBorder: 'border-slate-700/80',
      glowClass: 'shadow-lg shadow-slate-950/60',
      gradientBackground: 'bg-gradient-to-br from-slate-900 via-slate-950 to-slate-950',
      badgeStyle: 'bg-slate-800 border-slate-700 text-slate-200',
      indicatorColor: 'text-slate-400',
    };
  }, [currentWeather?.condition, showtimeForecast?.condition, exitRainProbability, startHour]);

  return {
    rawShowTime,
    formattedStartTime,
    durationMinutes,
    formattedDuration,
    formattedExitTime,
    exitRainProbability,
    exitCondition,
    exitTempC,
    exitAdvisory,
    showWindowHours,
    isHourInShowWindow,
    themeConfig,
  };
}
