import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Filter, RotateCcw } from 'lucide-react';
import { EventFilters } from './EventFilters';

export function MobileFilterDrawer({
  isOpen,
  onClose,
  filters,
  onFilterChange,
  onResetFilters,
  totalResultsCount
}) {
  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex flex-col justify-end">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
          />

          {/* Bottom Sheet Drawer */}
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 280 }}
            className="relative w-full max-h-[85vh] bg-white rounded-t-3xl shadow-2xl p-6 flex flex-col z-10 overflow-hidden"
          >
            {/* Drag Handle */}
            <div className="w-12 h-1.5 rounded-full bg-gray-300 mx-auto mb-4" />

            {/* Header */}
            <div className="flex items-center justify-between pb-4 border-b border-border">
              <div className="flex items-center gap-2">
                <Filter className="w-5 h-5 text-primary" />
                <h3 className="text-base font-bold text-brandText">Refine Events</h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-1 rounded-lg text-brandText-secondary hover:bg-gray-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Filters Scrollable Content */}
            <div className="flex-1 overflow-y-auto py-4">
              <EventFilters
                filters={filters}
                onFilterChange={onFilterChange}
                onResetFilters={onResetFilters}
                totalResultsCount={totalResultsCount}
              />
            </div>

            {/* Apply & Close Footer */}
            <div className="pt-4 border-t border-border flex gap-3">
              <button
                type="button"
                onClick={onResetFilters}
                className="flex-1 py-3 rounded-2xl bg-gray-100 text-brandText font-semibold text-xs hover:bg-gray-200 transition-colors"
              >
                Reset All
              </button>
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-3 rounded-2xl bg-primary text-white font-bold text-xs hover:bg-primary-hover shadow-sm transition-colors text-center"
              >
                Show Results
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
