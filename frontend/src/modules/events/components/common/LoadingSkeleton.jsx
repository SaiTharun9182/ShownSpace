import React from 'react';

export function EventCardSkeleton({ count = 4, viewMode = 'grid' }) {
  const items = Array.from({ length: count }, (_, i) => i);

  if (viewMode === 'list') {
    return (
      <div className="space-y-4 w-full">
        {items.map((i) => (
          <div
            key={i}
            className="flex flex-col sm:flex-row gap-4 p-4 bg-white rounded-2xl border border-border/80 shadow-card animate-pulse"
          >
            <div className="w-full sm:w-48 h-40 bg-gray-200 rounded-xl flex-shrink-0" />
            <div className="flex-1 flex flex-col justify-between py-1 space-y-3">
              <div className="space-y-2">
                <div className="h-4 bg-gray-200 rounded w-1/4" />
                <div className="h-6 bg-gray-200 rounded w-3/4" />
                <div className="h-4 bg-gray-100 rounded w-1/2" />
              </div>
              <div className="flex items-center justify-between pt-2">
                <div className="h-5 bg-gray-200 rounded w-24" />
                <div className="h-8 bg-gray-200 rounded-lg w-28" />
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 w-full">
      {items.map((i) => (
        <div
          key={i}
          className="bg-white rounded-2xl border border-border/80 overflow-hidden shadow-card animate-pulse"
        >
          <div className="w-full aspect-[4/5] bg-gray-200" />
          <div className="p-4 space-y-3">
            <div className="h-3 bg-gray-200 rounded w-1/3" />
            <div className="h-5 bg-gray-200 rounded w-5/6" />
            <div className="h-3 bg-gray-100 rounded w-2/3" />
            <div className="flex items-center justify-between pt-2 border-t border-gray-100">
              <div className="h-4 bg-gray-200 rounded w-16" />
              <div className="h-4 bg-gray-200 rounded w-20" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function HeroSkeleton() {
  return (
    <div className="w-full h-80 md:h-[420px] rounded-3xl bg-gray-200 animate-pulse my-6" />
  );
}

export function DetailsSkeleton() {
  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-8 animate-pulse">
      <div className="w-full h-72 md:h-96 bg-gray-200 rounded-3xl" />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <div className="h-8 bg-gray-200 rounded w-1/2" />
          <div className="h-4 bg-gray-100 rounded w-full" />
          <div className="h-4 bg-gray-100 rounded w-4/5" />
          <div className="h-40 bg-gray-200 rounded-2xl" />
        </div>
        <div className="h-96 bg-gray-200 rounded-2xl" />
      </div>
    </div>
  );
}
