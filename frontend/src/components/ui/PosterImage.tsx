import React, { useState } from 'react';

interface PosterImageProps {
  src?: string;
  title: string;
  className?: string;
  /** 'poster' = tall card art, 'backdrop' = wide banner art */
  variant?: 'poster' | 'backdrop';
}

const MOVIE_ARTWORK_OVERRIDES: Record<string, Partial<Record<'poster' | 'backdrop', string>>> = {
  'jailer 2': { backdrop: '/images/Jailer%202.png' },
  ranabali: {
    poster: '/images/Ranabali.png',
    backdrop: '/images/ranaballi-poster.png',
  },
  ranabaali: {
    poster: '/images/ranaballi-poster.png',
    backdrop: '/images/Ranabali.png',
  },
};

function hueFor(title: string): number {
  let h = 0;
  for (let i = 0; i < title.length; i++) h = (h * 31 + title.charCodeAt(i)) % 360;
  return h;
}

/**
 * Movie artwork with a built-in fallback. When a movie has no poster URL (or the URL fails to load)
 * a generated gradient poster with the title is drawn instead, so the catalogue never shows broken images.
 */
export const PosterImage: React.FC<PosterImageProps> = ({ src, title, className = '', variant = 'poster' }) => {
  const [failed, setFailed] = useState(false);
  const normalizedTitle = title.trim().toLowerCase();
  const imageSrc = MOVIE_ARTWORK_OVERRIDES[normalizedTitle]?.[variant] || src;

  if (imageSrc && !failed) {
    return (
      <img
        src={imageSrc}
        alt={title}
        className={className}
        loading={variant === 'backdrop' ? 'eager' : 'lazy'}
        decoding="async"
        onError={() => setFailed(true)}
      />
    );
  }

  const hue = hueFor(title);
  const hue2 = (hue + 50) % 360;
  return (
    <div
      role="img"
      aria-label={title}
      className={`${className} flex items-center justify-center text-center overflow-hidden`}
      style={{
        background: `radial-gradient(circle at 25% 15%, hsl(${hue} 70% 38%) 0%, transparent 55%), linear-gradient(160deg, hsl(${hue} 55% 18%), hsl(${hue2} 60% 10%))`,
      }}
    >
      <span
        className={`font-black text-white/90 leading-tight px-4 drop-shadow ${
          variant === 'poster' ? 'text-xl sm:text-2xl' : 'text-3xl sm:text-5xl'
        }`}
      >
        {title}
      </span>
    </div>
  );
};
