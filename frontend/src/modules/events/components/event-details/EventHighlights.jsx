import React from 'react';
import {
  Sparkles,
  Headphones,
  Flame,
  Utensils,
  Crown,
  Mic,
  Volume2,
  MapPin,
  CheckCircle,
  Package,
  Coffee,
  Music,
  Drama,
  Briefcase,
  DollarSign,
  Cpu,
  Eye,
  Compass,
  Palette,
  Camera,
  Building,
  Terminal,
  Pizza,
  Home,
  Popcorn,
  Star
} from 'lucide-react';

const iconMap = {
  Headphones,
  Flame,
  Utensils,
  Crown,
  Mic,
  Volume2,
  MapPin,
  CheckCircle,
  Package,
  Coffee,
  Music,
  Sparkles,
  Drama,
  Briefcase,
  DollarSign,
  Cpu,
  Eye,
  Compass,
  Palette,
  Camera,
  Building,
  Terminal,
  Pizza,
  Home,
  Popcorn,
  Star
};

export function EventHighlights({ highlights = [] }) {
  if (!highlights || highlights.length === 0) return null;

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-bold text-brandText tracking-tight">Event Highlights</h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {highlights.map((hl, idx) => {
          const IconComponent = iconMap[hl.icon] || Sparkles;
          return (
            <div
              key={idx}
              className="flex items-start gap-3.5 p-4 rounded-2xl bg-white border border-border/80 shadow-xs hover:border-gray-300 transition-all"
            >
              <div className="w-10 h-10 rounded-xl bg-primary-50 text-primary flex items-center justify-center flex-shrink-0">
                <IconComponent className="w-5 h-5" />
              </div>
              <div className="space-y-0.5">
                <h4 className="text-sm font-bold text-brandText">{hl.title}</h4>
                <p className="text-xs text-brandText-secondary leading-relaxed">{hl.description}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
