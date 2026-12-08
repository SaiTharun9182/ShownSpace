import React from 'react';
import { Link } from 'react-router-dom';

interface LogoProps {
  to?: string;
  className?: string;
  compact?: boolean;
}

export const Logo: React.FC<LogoProps> = ({ to = '/', className = '', compact = false }) => (
  <Link
    to={to}
    aria-label="Show & Space home"
    className={`group flex shrink-0 items-center justify-start transition-transform duration-200 hover:scale-[1.02] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e2b85c] ${className}`}
  >
    <img
      src="/images/show-and-space-logo.png"
      alt="Show & Space — Watch, Stream, Explore"
      className={`${compact ? 'h-16 w-24' : 'h-[90px] w-[135px]'} block object-contain object-center`}
    />
  </Link>
);
