import React from 'react';
import { useStore } from '../../store/useStore';
import { useTrackedShow } from '../../hooks/useTrackedShow';
import { rememberDismissed } from '../../utils/auditoriumClock';
import { Movie } from '../../types';
import { AuditoriumStatusCard } from './AuditoriumStatusCard';
import { OffersPanel } from './OffersPanel';
import { NowShowingPanel } from './NowShowingPanel';

interface Props {
  movies: Movie[];
  onSelectMovie: (movie: Movie) => void;
}

/**
 * BookMyShow-style right-hand side panel:
 *  1. Auditorium Status time bar (appears once a booking succeeds, until the movie ends)
 *  2. Offers
 *  3. Trending / releasing soon
 */
export const SidePanel: React.FC<Props> = ({ movies, onSelectMovie }) => {
  const tracked = useTrackedShow();
  const setTrackedShow = useStore((s) => s.setTrackedShow);

  return (
    <div className="space-y-4">
      {tracked && (
        <AuditoriumStatusCard
          key={tracked.bookingCode}
          show={tracked}
          onDismiss={() => {
            rememberDismissed(tracked.bookingCode);
            setTrackedShow(null);
          }}
        />
      )}
      <OffersPanel />
      <NowShowingPanel movies={movies} onSelect={onSelectMovie} />
    </div>
  );
};
