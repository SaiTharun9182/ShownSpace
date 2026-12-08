import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Filter, RotateCcw, ChevronDown, Check, X } from 'lucide-react';
import { CATEGORIES, DISCOVERY_CATEGORIES } from '../../data/categories';

export function EventFilters({
  filters,
  onFilterChange,
  onResetFilters,
  totalResultsCount = 0
}) {
  const [openSections, setOpenSections] = useState({
    categories: true,
    date: true,
    language: true,
    price: true,
    format: false
  });

  const toggleSection = (section) => {
    setOpenSections((prev) => ({ ...prev, [section]: !prev[section] }));
  };

  const priceOptions = [
    { id: 'all', label: 'Any Price' },
    { id: 'free', label: 'Free' },
    { id: 'under-1000', label: 'Under ₹1,000' },
    { id: '1000-2500', label: '₹1,000 - ₹2,500' },
    { id: 'above-2500', label: 'Above ₹2,500' }
  ];

  const dateOptions = [
    { id: 'all', label: 'Any Date' },
    { id: 'today', label: '⚡ Running Today' },
    { id: 'tomorrow', label: 'Tomorrow' },
    { id: 'this-weekend', label: 'This Weekend' },
    { id: 'next-week', label: 'Next Week' }
  ];

  const formatOptions = [
    { id: 'all', label: 'All Formats' },
    { id: 'indoor', label: 'Indoor Auditoriums' },
    { id: 'outdoor', label: 'Open-Air & Arenas' }
  ];

  const languageOptions = [
    { id: 'Telugu', label: 'Telugu (తెలుగు)' },
    { id: 'Hindi', label: 'Hindi (हिंदी)' },
    { id: 'English', label: 'English' },
    { id: 'Urdu', label: 'Urdu (اردو)' }
  ];

  // Count active non-default filters
  let activeFilterCount = 0;
  if (filters.category && filters.category !== 'all') activeFilterCount++;
  if (filters.price && filters.price !== 'all') activeFilterCount++;
  if (filters.date && filters.date !== 'all') activeFilterCount++;
  if (filters.format && filters.format !== 'all') activeFilterCount++;
  if (filters.language && filters.language !== 'all') activeFilterCount++;

  return (
    <div className="search-filter-control w-full bg-white rounded-3xl border border-border/80 shadow-card p-5 space-y-6">
      {/* Top Filter Header */}
      <div className="flex items-center justify-between pb-3 border-b border-border/70">
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-primary" />
          <h3 className="text-sm font-bold text-brandText tracking-tight">
            Filters
          </h3>
          {activeFilterCount > 0 && (
            <span className="w-5 h-5 rounded-full bg-primary text-white text-[11px] font-bold flex items-center justify-center">
              {activeFilterCount}
            </span>
          )}
        </div>

        {activeFilterCount > 0 && (
          <button
            type="button"
            onClick={onResetFilters}
            className="text-xs text-primary hover:text-primary-hover font-semibold inline-flex items-center gap-1 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        )}
      </div>

      {/* Active Filter Pills */}
      {activeFilterCount > 0 && (
        <div className="flex flex-wrap gap-1.5 pb-2 border-b border-border/50">
          {filters.category && filters.category !== 'all' && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-primary-50 text-primary text-xs font-semibold">
              {CATEGORIES.find((c) => c.slug === filters.category)?.name || filters.category}
              <button
                type="button"
                onClick={() => onFilterChange('category', 'all')}
                className="hover:text-primary-hover"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          )}

          {filters.price && filters.price !== 'all' && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-primary-50 text-primary text-xs font-semibold">
              {priceOptions.find((p) => p.id === filters.price)?.label}
              <button
                type="button"
                onClick={() => onFilterChange('price', 'all')}
                className="hover:text-primary-hover"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          )}

          {filters.format && filters.format !== 'all' && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-primary-50 text-primary text-xs font-semibold">
              {formatOptions.find((f) => f.id === filters.format)?.label}
              <button
                type="button"
                onClick={() => onFilterChange('format', 'all')}
                className="hover:text-primary-hover"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          )}

          {filters.date && filters.date !== 'all' && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 text-rose-600 text-xs font-semibold">
              {dateOptions.find((d) => d.id === filters.date)?.label || filters.date}
              <button
                type="button"
                onClick={() => onFilterChange('date', 'all')}
                className="hover:text-rose-700"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          )}

          {filters.language && filters.language !== 'all' && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-primary-50 text-primary text-xs font-semibold">
              {filters.language}
              <button
                type="button"
                onClick={() => onFilterChange('language', 'all')}
                className="hover:text-primary-hover"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          )}
        </div>
      )}

      {/* 1. Category Filter Section */}
      <div>
        <button
          type="button"
          onClick={() => toggleSection('categories')}
          className="w-full flex items-center justify-between text-xs font-bold uppercase tracking-wider text-brandText mb-2"
        >
          <span>Categories</span>
          <ChevronDown
            className={`w-3.5 h-3.5 transition-transform ${openSections.categories ? 'rotate-180' : ''}`}
          />
        </button>
        <AnimatePresence>
          {openSections.categories && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="space-y-1 max-h-48 overflow-y-auto pr-1"
            >
              <button
                type="button"
                onClick={() => onFilterChange('category', 'all')}
                className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs transition-colors ${
                  filters.category === 'all'
                    ? 'bg-primary-50 text-primary font-bold'
                    : 'text-brandText-secondary hover:bg-gray-50'
                }`}
              >
                <span>All Categories</span>
                {filters.category === 'all' && <Check className="w-3.5 h-3.5" />}
              </button>
              {DISCOVERY_CATEGORIES.map((cat) => {
                const isSelected = filters.category === cat.slug;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => onFilterChange('category', cat.slug)}
                    className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs transition-colors ${
                      isSelected
                        ? 'bg-primary-50 text-primary font-bold'
                        : 'text-brandText-secondary hover:bg-gray-50'
                    }`}
                  >
                    <span>{cat.name}</span>
                    {isSelected && <Check className="w-3.5 h-3.5" />}
                  </button>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* 2. Price Filter Section */}
      <div className="pt-4 border-t border-border/60">
        <button
          type="button"
          onClick={() => toggleSection('price')}
          className="w-full flex items-center justify-between text-xs font-bold uppercase tracking-wider text-brandText mb-2"
        >
          <span>Price</span>
          <ChevronDown
            className={`w-3.5 h-3.5 transition-transform ${openSections.price ? 'rotate-180' : ''}`}
          />
        </button>
        <AnimatePresence>
          {openSections.price && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="space-y-1"
            >
              {priceOptions.map((opt) => {
                const isSelected = filters.price === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onFilterChange('price', opt.id)}
                    className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs transition-colors ${
                      isSelected
                        ? 'bg-primary-50 text-primary font-bold'
                        : 'text-brandText-secondary hover:bg-gray-50'
                    }`}
                  >
                    <span>{opt.label}</span>
                    {isSelected && <Check className="w-3.5 h-3.5" />}
                  </button>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* 3. Event Format Filter Section */}
      <div className="pt-4 border-t border-border/60">
        <button
          type="button"
          onClick={() => toggleSection('format')}
          className="w-full flex items-center justify-between text-xs font-bold uppercase tracking-wider text-brandText mb-2"
        >
          <span>Event Format</span>
          <ChevronDown
            className={`w-3.5 h-3.5 transition-transform ${openSections.format ? 'rotate-180' : ''}`}
          />
        </button>
        <AnimatePresence>
          {openSections.format && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="space-y-1"
            >
              {formatOptions.map((opt) => {
                const isSelected = filters.format === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onFilterChange('format', opt.id)}
                    className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs transition-colors ${
                      isSelected
                        ? 'bg-primary-50 text-primary font-bold'
                        : 'text-brandText-secondary hover:bg-gray-50'
                    }`}
                  >
                    <span>{opt.label}</span>
                    {isSelected && <Check className="w-3.5 h-3.5" />}
                  </button>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* 4. Date & Schedule Filter Section */}
      <div className="pt-4 border-t border-border/60">
        <button
          type="button"
          onClick={() => toggleSection('date')}
          className="w-full flex items-center justify-between text-xs font-bold uppercase tracking-wider text-brandText mb-2"
        >
          <span>Date & Schedule</span>
          <ChevronDown
            className={`w-3.5 h-3.5 transition-transform ${openSections.date ? 'rotate-180' : ''}`}
          />
        </button>
        <AnimatePresence>
          {openSections.date && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="space-y-1"
            >
              {dateOptions.map((opt) => {
                const isSelected = (filters.date || 'all') === opt.id;
                const isTodayOpt = opt.id === 'today';
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onFilterChange('date', opt.id)}
                    className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs transition-colors ${
                      isSelected
                        ? isTodayOpt
                          ? 'bg-rose-500 text-white font-bold shadow-xs'
                          : 'bg-primary-50 text-primary font-bold'
                        : isTodayOpt
                        ? 'text-rose-600 hover:bg-rose-50 font-semibold'
                        : 'text-brandText-secondary hover:bg-gray-50'
                    }`}
                  >
                    <span className="flex items-center gap-1.5">
                      {isTodayOpt && (
                        <span className="relative flex h-2 w-2">
                          <span
                            className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                              isSelected ? 'bg-white' : 'bg-rose-500'
                            }`}
                          />
                          <span
                            className={`relative inline-flex rounded-full h-2 w-2 ${
                              isSelected ? 'bg-white' : 'bg-rose-600'
                            }`}
                          />
                        </span>
                      )}
                      {opt.label}
                    </span>
                    {isSelected && <Check className={`w-3.5 h-3.5 ${isTodayOpt ? 'text-white' : 'text-primary'}`} />}
                  </button>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* 5. Language Filter Section */}
      <div className="pt-4 border-t border-border/60">
        <button
          type="button"
          onClick={() => toggleSection('language')}
          className="w-full flex items-center justify-between text-xs font-bold uppercase tracking-wider text-brandText mb-2"
        >
          <span>Languages</span>
          <ChevronDown
            className={`w-3.5 h-3.5 transition-transform ${openSections.language ? 'rotate-180' : ''}`}
          />
        </button>
        <AnimatePresence>
          {openSections.language && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="space-y-1"
            >
              <button
                type="button"
                onClick={() => onFilterChange('language', 'all')}
                className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs transition-colors ${
                  !filters.language || filters.language === 'all'
                    ? 'bg-primary-50 text-primary font-bold'
                    : 'text-brandText-secondary hover:bg-gray-50'
                }`}
              >
                <span>All Languages</span>
                {(!filters.language || filters.language === 'all') && <Check className="w-3.5 h-3.5" />}
              </button>
              {languageOptions.map((lang) => {
                const isSelected = filters.language?.toLowerCase() === lang.id.toLowerCase();
                return (
                  <button
                    key={lang.id}
                    type="button"
                    onClick={() => onFilterChange('language', lang.id)}
                    className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs transition-colors ${
                      isSelected
                        ? 'bg-primary-50 text-primary font-bold'
                        : 'text-brandText-secondary hover:bg-gray-50'
                    }`}
                  >
                    <span>{lang.label}</span>
                    {isSelected && <Check className="w-3.5 h-3.5" />}
                  </button>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
