import React, { useState, useMemo } from 'react';
import { WeatherDetails } from '../../types';
import {
  Sun,
  CloudRain,
  CloudLightning,
  Cloud,
  CloudSun,
  Droplets,
  Wind,
  Compass,
  Radio,
  Thermometer,
  Sparkles,
} from 'lucide-react';
import { Badge } from '../ui/Badge';

interface HyperLocalWeatherCardProps {
  weather: WeatherDetails;
}

export const HyperLocalWeatherCard: React.FC<HyperLocalWeatherCardProps> = ({ weather }) => {
  const [useFahrenheit, setUseFahrenheit] = useState(false);
  const current = weather.current;

  // Dynamic ambient theming based on weather condition
  const ambientTheme = useMemo(() => {
    const cond = (current.condition || '').toLowerCase();
    const prob = current.precipitationProb || 0;

    if (cond.includes('thunder') || cond.includes('storm')) {
      return {
        cardStyle: 'bg-gradient-to-br from-purple-950/40 via-indigo-950/30 to-slate-950 border-purple-500/40 shadow-lg shadow-purple-950/40',
        badgeColor: 'bg-purple-900/60 border-purple-700/80 text-purple-200',
        accentGlow: 'text-purple-400',
        themeLabel: 'Thunderstorm Active Zone',
      };
    }
    if (cond.includes('rain') || cond.includes('drizzle') || prob >= 30) {
      return {
        cardStyle: 'bg-gradient-to-br from-cyan-950/40 via-blue-950/20 to-slate-950 border-cyan-500/40 shadow-lg shadow-cyan-950/40',
        badgeColor: 'bg-cyan-900/60 border-cyan-700/80 text-cyan-200',
        accentGlow: 'text-cyan-400',
        themeLabel: 'Precipitation Active Zone',
      };
    }
    if (cond.includes('clear') || cond.includes('sun')) {
      return {
        cardStyle: 'bg-gradient-to-br from-amber-950/30 via-rose-950/15 to-slate-950 border-amber-500/40 shadow-lg shadow-amber-950/30',
        badgeColor: 'bg-amber-900/60 border-amber-700/80 text-amber-200',
        accentGlow: 'text-amber-400',
        themeLabel: 'Clear Twilight / Golden Hour',
      };
    }
    return {
      cardStyle: 'bg-gradient-to-br from-slate-900 via-slate-950 to-slate-950 border-slate-800 shadow-lg shadow-slate-950/60',
      badgeColor: 'bg-slate-800 border-slate-700 text-slate-300',
      accentGlow: 'text-slate-400',
      themeLabel: 'Standard Micro-Radius',
    };
  }, [current.condition, current.precipitationProb]);

  // Icon mapping
  const renderWeatherIcon = (iconName: string) => {
    const props = { className: 'w-10 h-10' };
    switch (iconName) {
      case 'CloudRain':
        return <CloudRain {...props} className="w-10 h-10 text-cyan-400 animate-bounce" />;
      case 'CloudLightning':
        return <CloudLightning {...props} className="w-10 h-10 text-purple-400 animate-pulse" />;
      case 'Cloud':
        return <Cloud {...props} className="w-10 h-10 text-slate-300" />;
      case 'CloudSun':
        return <CloudSun {...props} className="w-10 h-10 text-amber-300" />;
      case 'Sun':
      default:
        return <Sun {...props} className="w-10 h-10 text-amber-400 animate-spin-slow" />;
    }
  };

  const displayTemp = useFahrenheit
    ? `${current.tempF}°F`
    : `${current.tempC}°C`;

  const displayFeelsLike = useFahrenheit
    ? `${Math.round(current.feelsLikeC * 9 / 5 + 32)}°F`
    : `${current.feelsLikeC}°C`;

  return (
    <div className={`border rounded-2xl p-4 shadow-lg space-y-3.5 transition-all duration-300 ${ambientTheme.cardStyle}`}>
      
      {/* Venue Micro-Radius Header with Ambient Theme Badge */}
      <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-xs font-bold uppercase tracking-wider text-slate-200">
            Cinema Micro-Station
          </span>
          <Badge variant="primary" size="sm" className={`text-[10px] ${ambientTheme.badgeColor}`}>
            {weather.radiusKm} km radius
          </Badge>
        </div>

        {/* Celsius / Fahrenheit Toggle */}
        <div className="flex items-center bg-slate-950 rounded-lg p-0.5 border border-slate-800 text-[11px] font-bold">
          <button
            onClick={() => setUseFahrenheit(false)}
            className={`px-2 py-0.5 rounded ${!useFahrenheit ? 'bg-rose-600 text-white' : 'text-slate-400 hover:text-white'}`}
          >
            °C
          </button>
          <button
            onClick={() => setUseFahrenheit(true)}
            className={`px-2 py-0.5 rounded ${useFahrenheit ? 'bg-rose-600 text-white' : 'text-slate-400 hover:text-white'}`}
          >
            °F
          </button>
        </div>
      </div>

      {/* Main Temperature & Condition Display */}
      <div className="flex items-center justify-between px-2">
        <div className="flex items-center gap-3.5">
          {renderWeatherIcon(current.icon)}
          <div>
            <div className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight leading-none">
              {displayTemp}
            </div>
            <span className="text-xs font-bold text-slate-200 block mt-1">
              {current.condition}
            </span>
            <span className="text-[11px] text-slate-400">
              Feels like {displayFeelsLike}
            </span>
          </div>
        </div>

        {/* Mini Precipitation / Rain Probability badge */}
        <div className="flex flex-col items-end text-right">
          <div className="flex items-center gap-1 text-cyan-400 font-extrabold text-sm">
            <Droplets className="w-4 h-4 fill-cyan-400/30 text-cyan-400" />
            <span>{current.precipitationProb}%</span>
          </div>
          <span className="text-[10px] text-slate-400 uppercase tracking-tight font-medium">
            Precipitation
          </span>
        </div>
      </div>

      {/* Sensor Grid (Humidity, Wind, UV) */}
      <div className="grid grid-cols-3 gap-2 pt-1">
        
        {/* Humidity */}
        <div className="p-2.5 bg-slate-950/70 border border-slate-800/80 rounded-xl text-center">
          <span className="text-[10px] text-slate-400 uppercase font-semibold block">Humidity</span>
          <span className="text-sm font-bold text-slate-100 mt-0.5 block">{current.humidity}%</span>
        </div>

        {/* Wind */}
        <div className="p-2.5 bg-slate-950/70 border border-slate-800/80 rounded-xl text-center">
          <span className="text-[10px] text-slate-400 uppercase font-semibold block">Wind Speed</span>
          <span className="text-sm font-bold text-slate-100 mt-0.5 block">{current.windKph} km/h</span>
        </div>

        {/* UV Index */}
        <div className="p-2.5 bg-slate-950/70 border border-slate-800/80 rounded-xl text-center">
          <span className="text-[10px] text-slate-400 uppercase font-semibold block">UV Index</span>
          <span className="text-sm font-bold text-slate-100 mt-0.5 block">{current.uvIndex || 'Moderate'}</span>
        </div>

      </div>

      {/* Sensor source metadata & condition theme footer */}
      <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1 px-1">
        <span className="flex items-center gap-1">
          <Radio className="w-3 h-3 text-emerald-500 animate-pulse" />
          {weather.source}
        </span>
        <span className="flex items-center gap-1 font-semibold text-slate-400">
          <Sparkles className="w-3 h-3 text-amber-400" />
          {ambientTheme.themeLabel}
        </span>
      </div>

    </div>
  );
};
