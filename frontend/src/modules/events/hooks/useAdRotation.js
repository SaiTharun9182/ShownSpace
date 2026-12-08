import { useState, useEffect, useRef, useCallback } from 'react';
import { useReducedMotion } from './useReducedMotion';

export function useAdRotation({
  ads = [],
  intervalMs = 9000,
  disableRotation = false
} = {}) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const prefersReduced = useReducedMotion();
  const timerRef = useRef(null);

  // Reset index when ads list length changes
  useEffect(() => {
    setCurrentIndex(0);
  }, [ads.length]);

  const nextAd = useCallback(() => {
    if (ads.length <= 1) return;
    setCurrentIndex((prev) => (prev + 1) % ads.length);
  }, [ads.length]);

  const prevAd = useCallback(() => {
    if (ads.length <= 1) return;
    setCurrentIndex((prev) => (prev - 1 + ads.length) % ads.length);
  }, [ads.length]);

  const goToAd = useCallback((index) => {
    if (ads.length <= 0) return;
    setCurrentIndex(((index % ads.length) + ads.length) % ads.length);
  }, [ads.length]);

  useEffect(() => {
    if (disableRotation || prefersReduced || isPaused || ads.length <= 1) {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }

    timerRef.current = setInterval(() => {
      nextAd();
    }, intervalMs);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [disableRotation, prefersReduced, isPaused, ads.length, intervalMs, nextAd]);

  const handleMouseEnter = () => setIsPaused(true);
  const handleMouseLeave = () => setIsPaused(false);
  const handleFocus = () => setIsPaused(true);
  const handleBlur = () => setIsPaused(false);

  return {
    currentAd: ads[currentIndex] || ads[0] || null,
    currentIndex,
    totalAds: ads.length,
    nextAd,
    prevAd,
    goToAd,
    isPaused,
    containerProps: {
      onMouseEnter: handleMouseEnter,
      onMouseLeave: handleMouseLeave,
      onFocus: handleFocus,
      onBlur: handleBlur,
    }
  };
}
