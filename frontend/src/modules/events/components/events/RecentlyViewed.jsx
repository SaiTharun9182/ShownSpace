import React from 'react';
import { Link } from 'react-router-dom';
import { Clock, Trash2, ArrowRight } from 'lucide-react';
import { formatCurrency } from '../../utils/currency';
import { useAppStore } from '../../store/appStore';

export function RecentlyViewed() {
  const { recentlyViewed, clearRecentlyViewed } = useAppStore();

  if (!recentlyViewed || recentlyViewed.length === 0) {
    return null;
  }

  return (
    <section className="my-10 p-6 bg-white rounded-3xl border border-border/80 shadow-card">
      <div className="flex items-center justify-between pb-4 border-b border-border/70 mb-4">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-primary" />
          <h3 className="text-sm font-bold text-brandText tracking-tight">
            Recently Viewed Experiences
          </h3>
        </div>
        <button
          type="button"
          onClick={clearRecentlyViewed}
          className="text-xs text-brandText-muted hover:text-rose-500 font-medium inline-flex items-center gap-1 transition-colors"
        >
          <Trash2 className="w-3.5 h-3.5" />
          Clear
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-4">
        {recentlyViewed.map((item) => (
          <Link
            key={item.id}
            to={`/events/${item.slug}`}
            className="group flex flex-col space-y-2 focus:outline-none"
          >
            <div className="relative aspect-[4/5] rounded-xl overflow-hidden bg-gray-100 border border-border/60 shadow-xs">
              <img
                src={item.posterUrl}
                alt={item.title}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
              <span className="absolute bottom-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/60 backdrop-blur-sm text-[9px] font-bold text-white">
                {formatCurrency(item.startingPrice)}
              </span>
            </div>
            <div>
              <p className="text-xs font-bold text-brandText group-hover:text-primary transition-colors line-clamp-1">
                {item.title}
              </p>
              <p className="text-[11px] text-brandText-secondary truncate">
                {item.city} • {item.category}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
