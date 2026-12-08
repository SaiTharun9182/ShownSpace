import React from 'react';
import { Clock } from 'lucide-react';

export function EventSchedule({ schedule = [] }) {
  if (!schedule || schedule.length === 0) return null;

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-bold text-brandText tracking-tight">
        Event Schedule & Timeline
      </h3>

      <div className="relative pl-6 space-y-6 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-primary/25">
        {schedule.map((item, idx) => (
          <div key={idx} className="relative group">
            {/* Timeline Marker */}
            <span className="absolute -left-[27px] top-1 w-3.5 h-3.5 rounded-full bg-white border-2 border-primary group-hover:scale-125 transition-transform" />

            <div className="bg-white p-4 rounded-2xl border border-border/80 shadow-xs">
              <span className="inline-flex items-center gap-1 text-xs font-bold text-primary mb-1">
                <Clock className="w-3.5 h-3.5" />
                {item.time}
              </span>
              <h4 className="text-sm font-bold text-brandText">
                {item.title}
              </h4>
              {item.description && (
                <p className="text-xs text-brandText-secondary mt-1 leading-relaxed">
                  {item.description}
                </p>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
