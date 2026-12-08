import React, { useState, useRef, useEffect } from 'react';
import { ArrowUpDown, Check, ChevronDown } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export function SortDropdown({ sortValue = 'relevance', onSortChange }) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  const options = [
    { id: 'relevance', label: 'Relevance' },
    { id: 'today-first', label: '⚡ Running Today First' },
    { id: 'popularity', label: 'Popularity & Trending' },
    { id: 'date', label: 'Date (Upcoming First)' },
    { id: 'price-low', label: 'Price: Low to High' },
    { id: 'price-high', label: 'Price: High to Low' },
    { id: 'lang-telugu', label: 'Language: Telugu First' },
    { id: 'lang-hindi', label: 'Language: Hindi First' },
    { id: 'lang-english', label: 'Language: English First' }
  ];

  const currentOption = options.find((o) => o.id === sortValue) || options[0];

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="relative inline-block text-left" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="search-filter-control flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-border/80 text-xs font-semibold text-brandText hover:border-gray-300 shadow-xs transition-all"
        aria-expanded={isOpen}
      >
        <ArrowUpDown className="w-3.5 h-3.5 text-primary" />
        <span>Sort: <strong className="font-bold text-brandText">{currentOption.label}</strong></span>
        <ChevronDown className={`w-3 h-3 text-brandText-secondary transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 5 }}
            transition={{ duration: 0.15 }}
            className="search-filter-control absolute right-0 top-full mt-2 w-56 bg-white rounded-2xl shadow-dropdown border border-border p-2 z-40"
          >
            {options.map((option) => {
              const isSelected = option.id === sortValue;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => {
                    onSortChange(option.id);
                    setIsOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium text-left transition-colors ${
                    isSelected ? 'bg-primary-50 text-primary font-bold' : 'hover:bg-gray-50 text-brandText'
                  }`}
                >
                  <span>{option.label}</span>
                  {isSelected && <Check className="w-3.5 h-3.5 text-primary" />}
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
