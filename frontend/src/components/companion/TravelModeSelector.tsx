import React from 'react';
import { Car, Bike, Bus, Footprints } from 'lucide-react';

interface TravelModeSelectorProps {
  currentMode: 'driving' | 'two-wheeler' | 'transit' | 'walking';
  onChange: (mode: 'driving' | 'two-wheeler' | 'transit' | 'walking') => void;
}

const MODES = [
  { id: 'driving' as const, label: 'Four-Wheeler', icon: Car, hint: 'Car / Cab' },
  { id: 'two-wheeler' as const, label: 'Two-Wheeler', icon: Bike, hint: 'Bike / Scooter' },
  { id: 'transit' as const, label: 'Transit', icon: Bus, hint: 'Metro / Bus' },
  { id: 'walking' as const, label: 'Walking', icon: Footprints, hint: 'Pedestrian' },
];

export const TravelModeSelector: React.FC<TravelModeSelectorProps> = ({
  currentMode,
  onChange,
}) => {
  return (
    <div className="grid grid-cols-4 gap-2 p-1.5 bg-slate-950/80 border border-slate-800/80 rounded-2xl">
      {MODES.map((item) => {
        const Icon = item.icon;
        const isActive = currentMode === item.id;
        return (
          <button
            key={item.id}
            onClick={() => onChange(item.id)}
            className={`flex flex-col items-center justify-center py-2 px-1 rounded-xl transition-all duration-200 ${
              isActive
                ? 'bg-gradient-to-b from-rose-600 to-rose-700 text-white shadow-lg shadow-rose-950/60 scale-[1.02]'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
            }`}
          >
            <Icon className="w-4 h-4 mb-1" />
            <span className="text-[11px] font-bold tracking-tight">{item.label}</span>
            <span className={`text-[9px] ${isActive ? 'text-rose-200' : 'text-slate-500'}`}>
              {item.hint}
            </span>
          </button>
        );
      })}
    </div>
  );
};
