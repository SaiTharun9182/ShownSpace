import React from 'react';
import { Zap, Flame, Check } from 'lucide-react';
import { motion } from 'framer-motion';

export function TodayRunningToggle({ isRunningToday = false, onToggle, count }) {
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.96 }}
      onClick={onToggle}
      className={`group relative flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all shadow-xs border ${
        isRunningToday
          ? 'bg-gradient-to-r from-rose-600 to-primary text-white border-rose-500 ring-2 ring-rose-400/30 shadow-md font-bold'
          : 'bg-white border-border/80 text-brandText hover:border-rose-300 hover:text-rose-600'
      }`}
      title={isRunningToday ? 'Showing today running events. Click to show all dates' : 'Filter to events running today'}
    >
      {/* Live Pulsing Dot Indicator */}
      <span className="relative flex h-2 w-2">
        <span
          className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
            isRunningToday ? 'bg-white' : 'bg-rose-500'
          }`}
        />
        <span
          className={`relative inline-flex rounded-full h-2 w-2 ${
            isRunningToday ? 'bg-white' : 'bg-rose-600'
          }`}
        />
      </span>

      <span className="flex items-center gap-1 tracking-tight">
        <span>Running Today</span>
      </span>

      {count !== undefined && count > 0 && (
        <span
          className={`px-1.5 py-0.2 rounded-full text-[10px] font-extrabold ${
            isRunningToday
              ? 'bg-white/20 text-white'
              : 'bg-rose-100 text-rose-700'
          }`}
        >
          {count}
        </span>
      )}
    </motion.button>
  );
}
