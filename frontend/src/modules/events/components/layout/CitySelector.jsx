import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MapPin, ChevronDown, Check, Sparkles } from 'lucide-react';
import { CITIES } from '../../data/cities';
import { useAppStore } from '../../store/appStore';

export function CitySelector() {
  const { selectedCity, setSelectedCity } = useAppStore();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  // Close when clicked outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (cityName) => {
    setSelectedCity(cityName);
    setIsOpen(false);
  };

  const popularCities = CITIES.filter((c) => c.isPopular);
  const otherCities = CITIES.filter((c) => !c.isPopular);

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-sm font-semibold text-brandText hover:bg-gray-100 hover:text-primary transition-all focus:outline-none"
        aria-expanded={isOpen}
        aria-label="Select city"
      >
        <MapPin className="w-4 h-4 text-primary" />
        <span className="truncate max-w-[100px] sm:max-w-none">{selectedCity}</span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-brandText-secondary transition-transform duration-200 ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.18 }}
            className="search-filter-control absolute left-0 sm:right-0 sm:left-auto top-full mt-2 w-80 bg-white rounded-2xl shadow-dropdown border border-border p-4 z-50 overflow-hidden"
          >
            {/* Header */}
            <div className="pb-3 border-b border-border/80 flex items-center justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-primary">
                  Select Your City
                </p>
                <p className="text-xs text-brandText-secondary mt-0.5">
                  Tailors events, schedules & partner perks
                </p>
              </div>
            </div>

            {/* Popular cities */}
            <div className="pt-3">
              <span className="text-[11px] font-semibold text-brandText-muted uppercase tracking-wider block mb-2">
                Popular Cities
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {popularCities.map((city) => {
                  const isSelected = city.name.toLowerCase() === selectedCity.toLowerCase();
                  return (
                    <button
                      key={city.id}
                      type="button"
                      onClick={() => handleSelect(city.name)}
                      className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium text-left transition-all ${
                        isSelected
                          ? 'bg-primary-50 text-primary font-bold border border-primary/20'
                          : 'hover:bg-gray-50 text-brandText'
                      }`}
                    >
                      <span className="truncate">{city.name}</span>
                      {isSelected && <Check className="w-3.5 h-3.5 text-primary flex-shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Other cities */}
            <div className="pt-3 mt-3 border-t border-border/60">
              <span className="text-[11px] font-semibold text-brandText-muted uppercase tracking-wider block mb-2">
                Other Cities
              </span>
              <div className="grid grid-cols-2 gap-1.5 max-h-36 overflow-y-auto pr-1">
                {otherCities.map((city) => {
                  const isSelected = city.name.toLowerCase() === selectedCity.toLowerCase();
                  return (
                    <button
                      key={city.id}
                      type="button"
                      onClick={() => handleSelect(city.name)}
                      className={`flex items-center justify-between px-3 py-1.5 rounded-xl text-xs font-medium text-left transition-all ${
                        isSelected
                          ? 'bg-primary-50 text-primary font-bold'
                          : 'hover:bg-gray-50 text-brandText'
                      }`}
                    >
                      <span className="truncate">{city.name}</span>
                      {isSelected && <Check className="w-3 h-3 text-primary flex-shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
