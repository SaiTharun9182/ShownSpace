import React, { useRef, useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import { DISCOVERY_CATEGORIES } from '../../data/categories';

export function CategoryChips({
  selectedCategory = 'all',
  onSelectCategory
}) {
  const scrollRef = useRef(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  const checkScroll = () => {
    if (scrollRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current;
      setCanScrollLeft(scrollLeft > 10);
      setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 10);
    }
  };

  useEffect(() => {
    checkScroll();
    window.addEventListener('resize', checkScroll);
    return () => window.removeEventListener('resize', checkScroll);
  }, []);

  const handleScroll = (direction) => {
    if (scrollRef.current) {
      const offset = direction === 'left' ? -280 : 280;
      scrollRef.current.scrollBy({ left: offset, behavior: 'smooth' });
      setTimeout(checkScroll, 300);
    }
  };

  const allItems = [
    { id: 'all', slug: 'all', name: 'All Events', shortName: 'All Events' },
    ...DISCOVERY_CATEGORIES
  ];

  return (
    <div className="relative w-full my-4 py-1">
      {/* Scroll Left Button */}
      {canScrollLeft && (
        <button
          type="button"
          onClick={() => handleScroll('left')}
          className="absolute left-0 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-white/95 shadow-md border border-border flex items-center justify-center text-brandText hover:text-primary transition-all -ml-2"
          aria-label="Scroll left"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
      )}

      {/* Chips scroll container */}
      <div
        ref={scrollRef}
        onScroll={checkScroll}
        className="flex items-center gap-2 overflow-x-auto no-scrollbar scroll-smooth py-1 px-1"
        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
      >
        {allItems.map((cat) => {
          const isSelected = selectedCategory === cat.slug;

          return (
            <motion.button
              key={cat.id}
              type="button"
              onClick={() => onSelectCategory(cat.slug)}
              whileTap={{ scale: 0.95 }}
              className={`search-filter-control relative px-4 py-2 rounded-2xl text-xs font-semibold whitespace-nowrap transition-all duration-200 border flex items-center gap-1.5 focus:outline-none ${
                isSelected
                  ? 'bg-primary text-white border-primary shadow-sm shadow-primary/25'
                  : 'bg-white text-brandText-secondary border-border/80 hover:border-gray-300 hover:text-brandText shadow-xs'
              }`}
            >
              {isSelected && (
                <motion.span
                  layoutId="activeChipHighlight"
                  className="w-1.5 h-1.5 rounded-full bg-white mr-0.5 inline-block"
                />
              )}
              <span>{cat.shortName || cat.name}</span>
            </motion.button>
          );
        })}
      </div>

      {/* Scroll Right Button */}
      {canScrollRight && (
        <button
          type="button"
          onClick={() => handleScroll('right')}
          className="absolute right-0 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-white/95 shadow-md border border-border flex items-center justify-center text-brandText hover:text-primary transition-all -mr-2"
          aria-label="Scroll right"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}
