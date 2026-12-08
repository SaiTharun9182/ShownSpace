import React from 'react';
import { ShowtimeWeather, HourlyForecast, Movie, Show, CurrentWeather } from '../../types';
import { useShowtimeWeather } from '../../hooks/useShowtimeWeather';
import {
  Clock,
  AlertTriangle,
  Sparkles,
  Droplets,
  CloudRain,
  Sun,
  Cloud,
  Film,
  LogOut,
  Calendar,
  CloudSun,
} from 'lucide-react';
import { Badge } from '../ui/Badge';

interface ShowtimeForecastWidgetProps {
  showtimeForecast: ShowtimeWeather;
  hourlyForecast: HourlyForecast[];
  selectedShowTime?: string;
  selectedMovie?: Movie | null;
  selectedShow?: Show | null;
  currentWeather?: CurrentWeather;
}

export const ShowtimeForecastWidget: React.FC<ShowtimeForecastWidgetProps> = ({
  showtimeForecast,
  hourlyForecast,
  selectedShowTime = '19:30',
  selectedMovie,
  selectedShow,
  currentWeather,
}) => {
  const {
    formattedStartTime,
    formattedDuration,
    formattedExitTime,
    exitRainProbability,
    exitCondition,
    exitTempC,
    exitAdvisory,
    isHourInShowWindow,
    themeConfig,
  } = useShowtimeWeather({
    showtimeForecast,
    hourlyForecast,
    currentWeather,
    selectedShow,
    selectedMovie,
    fallbackShowTime: selectedShowTime,
  });

  const renderConditionIcon = (condition: string, rainProb: number) => {
    if (rainProb >= 40 || condition.toLowerCase().includes('rain')) {
      return <CloudRain className="w-4 h-4 text-cyan-400" />;
    }
    if (condition.toLowerCase().includes('cloud')) {
      return <CloudSun className="w-4 h-4 text-amber-300" />;
    }
    return <Sun className="w-4 h-4 text-amber-400" />;
  };

  return (
    <div className={`border rounded-2xl p-4 shadow-lg space-y-3.5 transition-all duration-300 ${themeConfig.gradientBackground} ${themeConfig.accentBorder} ${themeConfig.glowClass}`}>
      
      {/* 1. CONTEXTUAL SHOWTIME EXIT ADVISORY BADGE */}
      <div
        className={`p-3 rounded-xl border flex items-start gap-2.5 transition-all ${
          exitAdvisory.isRainy
            ? 'bg-rose-950/50 border-rose-800/90 text-rose-200'
            : 'bg-emerald-950/40 border-emerald-800/70 text-emerald-200'
        }`}
      >
        {exitAdvisory.isRainy ? (
          <AlertTriangle className="w-4 h-4 text-rose-400 flex-shrink-0 mt-0.5 animate-bounce" />
        ) : (
          <Sparkles className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
        )}
        <div className="space-y-0.5">
          <div className="text-xs font-bold leading-tight">
            {exitAdvisory.badgeText}
          </div>
          <div className="text-[11px] text-slate-300/90 leading-relaxed">
            {exitAdvisory.message}
          </div>
        </div>
      </div>

      {/* 2. SHOWTIME-ANCHORED WEATHER WINDOW (Start vs Exit Split) */}
      <div className="p-3 bg-slate-950/80 border border-slate-800/90 rounded-xl space-y-2.5">
        <div className="flex items-center justify-between border-b border-slate-800/70 pb-2">
          <div className="flex items-center gap-2">
            <Film className="w-3.5 h-3.5 text-rose-500" />
            <span className="text-xs font-bold text-white truncate max-w-[200px] sm:max-w-[280px]">
              {selectedMovie?.title || selectedShow?.movieTitle || 'Movie Experience'}
            </span>
          </div>
          <Badge variant="secondary" size="sm" className="bg-slate-800 text-slate-300 text-[10px] font-semibold">
            Duration: {formattedDuration}
          </Badge>
        </div>

        {/* Start Time vs Exit Time Weather Split Grid */}
        <div className="grid grid-cols-2 gap-2 pt-0.5">
          {/* Start Window */}
          <div className="p-2.5 bg-slate-900/80 border border-slate-800 rounded-lg flex items-center justify-between">
            <div>
              <div className="flex items-center gap-1 text-[10px] uppercase font-bold text-slate-400">
                <Clock className="w-3 h-3 text-amber-400" />
                <span>Show Start ({formattedStartTime})</span>
              </div>
              <div className="text-sm font-extrabold text-white mt-1">
                {showtimeForecast.condition}
              </div>
              <span className="text-[11px] text-slate-300 font-semibold">
                {Math.round(showtimeForecast.tempC)}°C
              </span>
            </div>
            <div className="flex flex-col items-end">
              {renderConditionIcon(showtimeForecast.condition, showtimeForecast.rainProbability)}
              <span className="text-[10px] font-bold text-cyan-400 mt-1">
                {showtimeForecast.rainProbability}% Rain
              </span>
            </div>
          </div>

          {/* Exit Window */}
          <div className="p-2.5 bg-slate-900/80 border border-slate-800 rounded-lg flex items-center justify-between">
            <div>
              <div className="flex items-center gap-1 text-[10px] uppercase font-bold text-rose-300">
                <LogOut className="w-3 h-3 text-rose-400" />
                <span>Show Exit (~{formattedExitTime})</span>
              </div>
              <div className="text-sm font-extrabold text-white mt-1">
                {exitCondition}
              </div>
              <span className="text-[11px] text-slate-300 font-semibold">
                {Math.round(exitTempC)}°C
              </span>
            </div>
            <div className="flex flex-col items-end">
              {renderConditionIcon(exitCondition, exitRainProbability)}
              <span className={`text-[10px] font-bold mt-1 ${exitRainProbability >= 30 ? 'text-rose-400' : 'text-cyan-400'}`}>
                {exitRainProbability}% Rain
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 3. HOURLY VENUE PROJECTION WITH SHOW WINDOW HIGHLIGHT */}
      {hourlyForecast && hourlyForecast.length > 0 && (
        <div className="pt-1">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Hourly Venue Micro-Projection:
            </span>
            <span className="text-[10px] text-rose-400 font-bold flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
              Highlighted = Your Movie Window
            </span>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
            {hourlyForecast.map((hour, idx) => {
              const inShowWindow = isHourInShowWindow(hour.time);
              return (
                <div
                  key={idx}
                  className={`flex flex-col items-center justify-center p-2 rounded-xl min-w-[70px] text-center transition-all ${
                    inShowWindow
                      ? 'bg-rose-950/60 border-2 border-rose-500 shadow-md shadow-rose-950/70 scale-[1.03]'
                      : 'bg-slate-950/70 border border-slate-800/80'
                  }`}
                >
                  {inShowWindow && (
                    <span className="text-[8px] font-extrabold uppercase tracking-tight bg-rose-600 text-white px-1.5 py-0.2 rounded-full mb-1">
                      Show Window
                    </span>
                  )}
                  <span className={`text-[10px] font-semibold ${inShowWindow ? 'text-white font-bold' : 'text-slate-400'}`}>
                    {hour.time}
                  </span>
                  <span className="text-xs font-bold text-white my-1">
                    {Math.round(hour.tempC)}°
                  </span>
                  <div className="flex items-center gap-0.5 text-[10px] text-cyan-400 font-medium">
                    <Droplets className="w-2.5 h-2.5" />
                    <span>{hour.rainProbability}%</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

    </div>
  );
};
