import React, { useEffect, useState } from 'react';
import { motion, useSpring, useTransform } from 'framer-motion';

export function AnimatedCounter({ value, duration = 0.8, prefix = '', suffix = '' }) {
  const numericValue = typeof value === 'number' ? value : parseInt(value, 10) || 0;
  const spring = useSpring(0, { mass: 0.8, stiffness: 75, damping: 15 });
  const display = useTransform(spring, (current) => Math.round(current).toLocaleString('en-IN'));
  const [renderedValue, setRenderedValue] = useState(numericValue.toLocaleString('en-IN'));

  useEffect(() => {
    spring.set(numericValue);
  }, [numericValue, spring]);

  useEffect(() => {
    return display.onChange((latest) => {
      setRenderedValue(latest);
    });
  }, [display]);

  return (
    <span className="tabular-nums font-semibold">
      {prefix}
      {renderedValue}
      {suffix}
    </span>
  );
}
