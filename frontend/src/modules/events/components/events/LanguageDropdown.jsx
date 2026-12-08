import React, { useState, useRef, useEffect } from 'react';
import { Languages, Check, ChevronDown, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export function LanguageDropdown({ languageValue = 'all', onLanguageChange }) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  const options = [
    { id: 'all', label: 'All Languages', native: 'All' },
    { id: 'Telugu', label: 'Telugu', native: 'తెలుగు' },
    { id: 'Hindi', label: 'Hindi', native: 'हिंदी' },
    { id: 'English', label: 'English', native: 'English' },
    { id: 'Urdu', label: 'Urdu', native: 'اردو' }
  ];

  const currentOption = options.find((o) => o.id.toLowerCase() === languageValue.toLowerCase()) || options[0];

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const isFiltered = languageValue && languageValue !== 'all';

  return (
    <div className="relative inline-block text-left" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`search-filter-control flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-semibold shadow-xs transition-all ${
          isFiltered
            ? 'bg-primary-50 border-primary/50 text-primary hover:bg-primary-100/60 ring-2 ring-primary/20'
            : 'bg-white border-border/80 text-brandText hover:border-gray-300'
        }`}
        aria-expanded={isOpen}
      >
        <Languages className={`w-3.5 h-3.5 ${isFiltered ? 'text-primary' : 'text-primary'}`} />
        <span>
          Language:{' '}
          <strong className={`font-bold ${isFiltered ? 'text-primary' : 'text-brandText'}`}>
            {currentOption.label}
          </strong>
        </span>
        <ChevronDown
          className={`w-3 h-3 transition-transform ${isFiltered ? 'text-primary' : 'text-brandText-secondary'} ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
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
            <div className="px-3 py-1.5 mb-1 text-[10px] font-bold uppercase tracking-wider text-brandText-muted">
              Select Language
            </div>
            {options.map((option) => {
              const isSelected = option.id.toLowerCase() === languageValue.toLowerCase();
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => {
                    onLanguageChange(option.id);
                    setIsOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium text-left transition-colors ${
                    isSelected ? 'bg-primary-50 text-primary font-bold' : 'hover:bg-gray-50 text-brandText'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span>{option.label}</span>
                    {option.native !== option.label && (
                      <span className="text-[10px] text-brandText-muted font-normal">
                        ({option.native})
                      </span>
                    )}
                  </div>
                  {isSelected && <Check className="w-3.5 h-3.5 text-primary flex-shrink-0" />}
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
