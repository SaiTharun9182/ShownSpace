import React from 'react';
import { CalendarX, Search, RotateCcw } from 'lucide-react';

export function EmptyState({
  title = 'No events found',
  description = 'Try adjusting your search criteria, switching categories, or selecting another city.',
  actionLabel = 'Reset all filters',
  onAction,
  icon: Icon = CalendarX
}) {
  return (
    <div className="flex flex-col items-center justify-center p-12 text-center bg-white rounded-2xl border border-border/80 shadow-card my-6">
      <div className="w-16 h-16 rounded-2xl bg-primary-50 text-primary flex items-center justify-center mb-4">
        <Icon className="w-8 h-8" />
      </div>
      <h3 className="text-xl font-bold text-brandText mb-2">{title}</h3>
      <p className="text-sm text-brandText-secondary max-w-md mb-6 leading-relaxed">
        {description}
      </p>
      {onAction && (
        <button
          type="button"
          onClick={onAction}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-white text-sm font-semibold hover:bg-primary-hover shadow-sm transition-all"
        >
          <RotateCcw className="w-4 h-4" />
          {actionLabel}
        </button>
      )}
    </div>
  );
}
