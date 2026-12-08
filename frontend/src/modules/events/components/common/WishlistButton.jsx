import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Heart } from 'lucide-react';
import { useAppStore } from '../../store/appStore';

export function WishlistButton({
  eventId,
  eventTitle,
  className = '',
  size = 'md', // sm, md, lg
  showLabel = false
}) {
  const { isWishlisted, toggleWishlist } = useAppStore();
  const active = isWishlisted(eventId);
  const [popping, setPopping] = useState(false);

  const handleClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setPopping(true);
    toggleWishlist(eventId, eventTitle);
    setTimeout(() => setPopping(false), 600);
  };

  const sizeClasses = {
    sm: 'w-8 h-8 p-1.5',
    md: 'w-10 h-10 p-2',
    lg: 'w-12 h-12 p-2.5'
  };

  const iconSizes = {
    sm: 'w-4 h-4',
    md: 'w-5 h-5',
    lg: 'w-6 h-6'
  };

  return (
    <div className="relative inline-flex items-center">
      <motion.button
        type="button"
        onClick={handleClick}
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.85 }}
        className={`relative z-10 flex items-center justify-center rounded-full backdrop-blur-md transition-colors ${
          active
            ? 'bg-rose-50 text-primary border border-rose-200'
            : 'bg-white/90 text-brandText-secondary hover:text-primary hover:bg-white border border-black/5 shadow-sm'
        } ${sizeClasses[size]} ${className}`}
        aria-label={active ? 'Remove from wishlist' : 'Save to wishlist'}
      >
        <motion.div
          animate={popping ? { scale: [1, 1.4, 0.9, 1.1, 1] } : { scale: 1 }}
          transition={{ duration: 0.5 }}
        >
          <Heart
            className={`${iconSizes[size]} ${
              active ? 'fill-primary text-primary' : 'stroke-[2.2]'
            } transition-colors`}
          />
        </motion.div>
      </motion.button>

      {/* Particle Burst Animation on Like */}
      <AnimatePresence>
        {popping && active && (
          <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
            {[...Array(6)].map((_, i) => {
              const angle = (i * 60 * Math.PI) / 180;
              const distance = 24;
              const x = Math.cos(angle) * distance;
              const y = Math.sin(angle) * distance;

              return (
                <motion.span
                  key={i}
                  initial={{ opacity: 1, scale: 0, x: 0, y: 0 }}
                  animate={{ opacity: 0, scale: 1.2, x, y }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.5, ease: 'easeOut' }}
                  className="absolute w-1.5 h-1.5 rounded-full bg-primary"
                />
              );
            })}
          </div>
        )}
      </AnimatePresence>

      {showLabel && (
        <span className="ml-2 text-xs font-medium text-brandText-secondary">
          {active ? 'Saved' : 'Save'}
        </span>
      )}
    </div>
  );
}
