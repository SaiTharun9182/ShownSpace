import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useStore } from '../store/useStore';
import { fetchMovies, fetchTheatres, fetchTheatresAndShows } from '../services/api';
import { Movie, TheatreShows, Show, Theatre } from '../types';
import { MovieHeroBanner } from '../components/movie/MovieHeroBanner';
import { MovieCard } from '../components/movie/MovieCard';
import { MovieFilterBar } from '../components/movie/MovieFilterBar';
import { MovieDetailModal } from '../components/movie/MovieDetailModal';
import { DatePickerBar } from '../components/showtimes/DatePickerBar';
import { TheatreShowList } from '../components/showtimes/TheatreShowList';
import { CompanionDrawer } from '../components/companion/CompanionDrawer';
import { OriginInputModal } from '../components/companion/OriginInputModal';
import { InAppRideModal } from '../components/companion/InAppRideModal';
import { SeatLayoutModal } from '../components/seatmap/SeatLayoutModal';
import { CheckoutModal } from '../components/booking/CheckoutModal';
import { ETicketModal } from '../components/booking/ETicketModal';
import { Skeleton } from '../components/ui/Skeleton';
import { Badge } from '../components/ui/Badge';
import { TheatreCompanionPanel } from '../components/showtimes/TheatreCompanionPanel';
import { SidePanel } from '../components/sidebar/SidePanel';
import {
  Compass,
  Navigation,
  CloudSun,
  Ticket,
  Film,
  Sparkles,
  ChevronLeft,
  Calendar,
  ArrowLeft,
  ChevronDown,
  Search,
} from 'lucide-react';

export function MoviesPage() {
  const location = useLocation();
  const {
    selectedCity,
    setSelectedCity,
    userLocation,
    setIsOriginModalOpen,
    selectedMovie,
    setSelectedMovie,
    selectedDate,
    setSelectedDate,
    selectedTheatre,
    setSelectedTheatre,
    selectedShow,
    setSelectedShow,
    companionDrawerOpen,
    setCompanionDrawerOpen,
    travelMode,
    isolatedTheatreId,
    setIsolatedTheatreId,
  } = useStore();

  const [movies, setMovies] = useState<Movie[]>([]);
  const [loadingMovies, setLoadingMovies] = useState(true);
  const [searchQuery, setSearchQuery] = useState<string>(() => {
    const routeSearch = (location.state as { searchQuery?: unknown } | null)?.searchQuery;
    return typeof routeSearch === 'string' ? routeSearch : '';
  });
  const [availableCities, setAvailableCities] = useState<string[]>([]);
  const [selectedLanguage, setSelectedLanguage] = useState('All');
  const [selectedGenre, setSelectedGenre] = useState('All');
  const [trailerMovie, setTrailerMovie] = useState<Movie | null>(null);

  useEffect(() => {
    let isMounted = true;
    fetchTheatres()
      .then((theatres) => {
        if (isMounted) {
          setAvailableCities(Array.from(new Set(theatres.map((theatre) => theatre.city).filter(Boolean))).sort());
        }
      })
      .catch((error) => {
        console.error('Failed to load city options:', error);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const cityOptions = React.useMemo(
    () => Array.from(new Set([selectedCity, ...availableCities])),
    [selectedCity, availableCities]
  );

  // Theatre shows for selected movie
  const [theatreShows, setTheatreShows] = useState<TheatreShows[]>([]);
  const [loadingShows, setLoadingShows] = useState(false);

  // Languages and genres offered in the filter bar come from the real movie data
  const [allMovies, setAllMovies] = useState<Movie[]>([]);
  useEffect(() => {
    fetchMovies().then(setAllMovies).catch(() => undefined);
  }, []);
  const languageOptions = React.useMemo(
    () => Array.from(new Set(allMovies.map((m) => m.language).filter(Boolean))).sort(),
    [allMovies]
  );
  const genreOptions = React.useMemo(
    () =>
      Array.from(
        new Set(allMovies.flatMap((m) => (m.genre || '').split(',').map((g) => g.trim()).filter(Boolean)))
      ).sort(),
    [allMovies]
  );

  // 1. Fetch Movies on mount / filter change
  useEffect(() => {
    setLoadingMovies(true);
    fetchMovies(selectedLanguage, selectedGenre)
      .then((data) => {
        setMovies(data);
        setLoadingMovies(false);
      })
      .catch((err) => {
        console.error('Failed to load movies:', err);
        setLoadingMovies(false);
      });
  }, [selectedLanguage, selectedGenre]);

  // 2. Fetch Theatres & Shows when movie, date, or city changes
  useEffect(() => {
    if (!selectedMovie) return;

    setLoadingShows(true);
    fetchTheatresAndShows(selectedMovie.id, selectedDate, selectedCity)
      .then((data) => {
        setTheatreShows(data);
        setLoadingShows(false);

        // Pre-select the first theatre if none selected or if city changed
        if (data.length > 0 && (!selectedTheatre || selectedTheatre.city.toLowerCase() !== selectedCity.toLowerCase())) {
          const first = data[0];
          setSelectedTheatre({
            id: first.theatreId,
            name: first.theatreName,
            city: first.city,
            address: first.address,
            latitude: first.latitude,
            longitude: first.longitude,
            amenities: first.amenities,
            cancellationAvailable: first.cancellationAvailable,
          });
        }
      })
      .catch((err) => {
        console.error('Failed to load theatre shows:', err);
        setLoadingShows(false);
      });
  }, [selectedMovie, selectedDate, selectedCity]);

  // Filter movies by search query
  const filteredMovies = React.useMemo(() => {
    if (!searchQuery.trim()) return movies;
    const q = searchQuery.toLowerCase();
    return movies.filter(
      (m) =>
        m.title.toLowerCase().includes(q) ||
        m.genre.toLowerCase().includes(q) ||
        m.language.toLowerCase().includes(q) ||
        m.formats.toLowerCase().includes(q)
    );
  }, [movies, searchQuery]);

  const featuredMovies = React.useMemo(() => movies.slice(0, 2), [movies]);

  const handleOpenCompanionForTheatre = (theatre: Theatre, showTime?: string) => {
    setSelectedTheatre(theatre);
    setIsolatedTheatreId(theatre.id);
  };

  const isolatedTheatreItem = theatreShows.find((t) => t.theatreId === isolatedTheatreId);

  return (
    <div className="relative flex min-h-screen flex-col bg-background font-sans text-brandText">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(214,163,74,0.12),transparent_24%),radial-gradient(circle_at_bottom,_rgba(36,74,125,0.16),transparent_30%)]" />

      <main className="relative z-10 flex-1 max-w-[1500px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="mb-6 grid grid-cols-1 gap-3 rounded-2xl border border-[#D6A34A]/25 bg-[#101F35]/85 p-3 shadow-lg sm:grid-cols-[minmax(140px,190px)_minmax(0,1fr)_auto] sm:items-center">
          <label className="relative min-w-0">
            <span className="sr-only">Filter by city</span>
            <select
              value={selectedCity}
              onChange={(event) => setSelectedCity(event.target.value)}
              className="search-filter-control h-10 w-full appearance-none rounded-xl border border-[#D6A34A]/30 bg-[#152842] px-3 pr-9 text-sm font-semibold text-[#F8F6F0] outline-none transition focus:border-[#F2B45C]/70 focus:ring-2 focus:ring-[#F2B45C]/15"
            >
              {cityOptions.map((city) => (
                <option key={city} value={city}>{city}</option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#F2B45C]" />
          </label>

          <label className="relative min-w-0">
            <span className="sr-only">Search movies, theatres, genres, or formats</span>
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#F2B45C]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search movies, theatres, genres, or formats..."
              className="search-filter-control h-10 w-full rounded-xl border border-[#D6A34A]/25 bg-[#0C1B2E] pl-10 pr-4 text-sm text-[#F8F6F0] outline-none transition placeholder:text-[#AEBBD0] focus:border-[#F2B45C]/70 focus:ring-2 focus:ring-[#F2B45C]/15"
            />
          </label>

          <button
            type="button"
            onClick={() => setIsOriginModalOpen(true)}
            title="Change your travel starting point or GPS coordinates"
            className="flex h-10 items-center gap-2 rounded-xl border border-[#D6A34A]/25 bg-[#152842] px-3 text-left transition hover:border-[#D6A34A]/50 hover:bg-[#203650] sm:min-w-[180px]"
          >
            <Navigation className="h-4 w-4 shrink-0 text-cyan-400" />
            <span className="flex min-w-0 flex-col">
              <span className="text-[10px] leading-tight text-[#D7C9A5]">My Location</span>
              <span className="truncate text-xs font-semibold leading-tight text-[#F5EAD9]">
                {userLocation.label.split(',')[0]}
              </span>
            </span>
          </button>
        </div>

        <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,1fr)_370px] lg:gap-6 items-start">
        <div className="min-w-0">

        {/* VIEW 1: MOVIE SHOWCASE CATALOG (When no movie is actively selected for showtimes) */}
        {!selectedMovie ? (
          <div>
            {/* Hero Billboard */}
            {featuredMovies.length > 0 && !searchQuery && (
              <MovieHeroBanner
                movies={featuredMovies}
                onBookClick={(movie) => setSelectedMovie(movie)}
                onTrailerClick={(movie) => setTrailerMovie(movie)}
              />
            )}

            {/* Filter Bar */}
            <MovieFilterBar
              selectedLanguage={selectedLanguage}
              onLanguageChange={setSelectedLanguage}
              selectedGenre={selectedGenre}
              onGenreChange={setSelectedGenre}
              languages={languageOptions}
              genres={genreOptions}
            />

            {/* Catalog Section Header */}
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="text-2xl font-extrabold text-white flex items-center gap-2">
                  <Film className="w-5 h-5 text-rose-500" />
                  <span>Now Showing in {selectedCity}</span>
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Explore cinema blockbusters with in-tab travel route polylines and hyper-local venue weather.
                </p>
              </div>

              <Badge variant="outline" className="border-slate-800 text-slate-400">
                {filteredMovies.length} Movies Available
              </Badge>
            </div>

            {/* Loading Grid Skeleton */}
            {loadingMovies && (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                {[...Array(6)].map((_, i) => (
                  <Skeleton key={i} className="aspect-[2/3] w-full rounded-2xl" />
                ))}
              </div>
            )}

            {/* Movies Grid */}
            {!loadingMovies && (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4 xl:grid-cols-5 gap-4 sm:gap-5">
                {filteredMovies.map((movie) => (
                  <MovieCard
                    key={movie.id}
                    movie={movie}
                    onSelect={(m) => setSelectedMovie(m)}
                    onQuickView={(m) => setTrailerMovie(m)}
                  />
                ))}
              </div>
            )}

            {/* Empty Search Result */}
            {!loadingMovies && filteredMovies.length === 0 && (
              <div className="text-center py-16 bg-slate-900/40 rounded-3xl border border-slate-800/80 my-8">
                <Ticket className="w-12 h-12 text-slate-600 mx-auto mb-3" />
                <h3 className="text-lg font-bold text-slate-300">No movies match your search</h3>
                <p className="text-xs text-slate-500 mt-1">
                  Try clearing the search query or changing language/genre filters.
                </p>
              </div>
            )}

            {/* Feature Highlight Banner: In-Tab Logistics & Weather Companion */}
            <div className="mt-14 p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-rose-950/40 via-slate-900 to-cyan-950/40 border border-slate-800/80 shadow-2xl relative overflow-hidden">
              <div className="relative z-10 max-w-2xl">
                <Badge variant="primary" className="mb-3">
                  <Sparkles className="w-3 h-3 text-amber-300 mr-1" />
                  Exclusive UX Capability
                </Badge>
                <h3 className="text-xl sm:text-2xl font-extrabold text-white mb-2">
                  Never leave the booking tab to check Google Maps or Weather
                </h3>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed mb-4">
                  Our integrated <strong>Pre-Show Travel & Weather Companion</strong> computes accurate driving/transit distance and live route polylines from your doorstep to the cinema, along with hyper-local weather sensors within a 2 km micro-radius of the auditorium!
                </p>
                <div className="flex items-center gap-3 text-xs text-slate-400 flex-wrap">
                  <span className="flex items-center gap-1.5 text-cyan-300">
                    <Navigation className="w-3.5 h-3.5" /> Door-to-Door ETA
                  </span>
                  <span>•</span>
                  <span className="flex items-center gap-1.5 text-amber-300">
                    <CloudSun className="w-3.5 h-3.5" /> 2km Venue Micro-Weather
                  </span>
                  <span>•</span>
                  <span className="flex items-center gap-1.5 text-rose-300">
                    <Compass className="w-3.5 h-3.5" /> Zero Tab-Switching
                  </span>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* VIEW 2: THEATRES & SHOWTIMES BROWSER WITH IN-TAB COMPANION SPLIT VIEW */
          <div>
            {/* Top Back Navigation & Selected Movie Details */}
            <div className="mb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-5 bg-slate-900/90 border border-slate-800 rounded-3xl shadow-lg">
              <div className="flex items-center gap-4">
                <button
                  onClick={() => setSelectedMovie(null)}
                  className="p-2.5 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-all flex items-center justify-center border border-slate-700"
                  title="Back to Movies"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h1 className="text-xl sm:text-2xl font-extrabold text-white">
                      {selectedMovie.title}
                    </h1>
                    <Badge variant="secondary" size="sm">{selectedMovie.certification}</Badge>
                    <Badge variant="outline" size="sm" className="text-slate-300">{selectedMovie.language}</Badge>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {selectedMovie.genre} • {Math.floor(selectedMovie.durationMinutes / 60)}h {selectedMovie.durationMinutes % 60}m • {selectedMovie.formats}
                  </p>
                </div>
              </div>

              {/* In-Tab Companion Quick Trigger */}
              <button
                onClick={() => setCompanionDrawerOpen(true)}
                className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-rose-600 to-rose-700 hover:from-rose-500 hover:to-rose-600 text-white rounded-xl text-xs font-bold shadow-md shadow-rose-950/50 transition-all self-stretch sm:self-auto justify-center"
              >
                <Compass className="w-4 h-4 text-amber-300" />
                <span>Open Pre-Show Companion Drawer</span>
              </button>
            </div>

            {/* Date Picker Bar */}
            <DatePickerBar
              selectedDate={selectedDate}
              onSelectDate={(date) => setSelectedDate(date)}
            />

            {/* THEATRE SHOWTIMES SECTION */}
            {isolatedTheatreItem ? (
              /* VIEW 2B: SELECTED THEATRE ISOLATION VIEW (Side-by-side with Live Companion) */
              <div className="w-full mt-6 animate-in fade-in duration-300">
                {/* Back to all theatres button banner */}
                <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
                  <button
                    onClick={() => setIsolatedTheatreId(null)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 bg-slate-900 hover:bg-slate-800 border border-slate-700/90 hover:border-slate-600 rounded-xl text-xs font-bold text-slate-200 hover:text-white transition-all shadow-md group"
                  >
                    <ArrowLeft className="w-4 h-4 text-rose-500 group-hover:-translate-x-1 transition-transform" />
                    <span>Back to all theatres in {selectedCity}</span>
                  </button>

                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="border-cyan-800/80 text-cyan-300 bg-cyan-950/40 text-xs font-semibold">
                      Focused Cinema Companion
                    </Badge>
                    <span className="text-xs text-slate-400 hidden sm:flex items-center gap-1.5 bg-slate-900/80 px-3.5 py-1.5 rounded-full border border-slate-800">
                      <Calendar className="w-3.5 h-3.5 text-rose-400" />
                      Showing for {selectedDate}
                    </span>
                  </div>
                </div>

                {/* Side-by-Side Split: Left = Isolated Theatre Card (5 cols), Right = Live Companion Side Panel (7 cols) */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  
                  {/* Left Column: ONLY the selected theatre card */}
                  <div className="lg:col-span-5">
                    <TheatreShowList
                      theatreShows={[isolatedTheatreItem]}
                      onSelectShow={(show) => {
                        setSelectedShow(show);
                      }}
                      onOpenCompanion={() => {
                        // Clicking hub button on already active card toggles back to all theatres
                        setIsolatedTheatreId(null);
                      }}
                      userCoords={userLocation}
                      isIsolatedView={true}
                    />
                  </div>

                  {/* Right Column: Live Travel & Weather Companion Side Panel */}
                  <div className="lg:col-span-7">
                    <div className="sticky top-24">
                      <TheatreCompanionPanel
                        theatre={{
                          id: isolatedTheatreItem.theatreId,
                          name: isolatedTheatreItem.theatreName,
                          city: isolatedTheatreItem.city,
                          address: isolatedTheatreItem.address,
                          latitude: isolatedTheatreItem.latitude,
                          longitude: isolatedTheatreItem.longitude,
                          amenities: isolatedTheatreItem.amenities,
                          cancellationAvailable: isolatedTheatreItem.cancellationAvailable,
                        }}
                        showTimeStr={selectedShow?.showTime || isolatedTheatreItem.shows[0]?.showTime || '19:30'}
                        onClose={() => setIsolatedTheatreId(null)}
                        selectedMovie={selectedMovie}
                        selectedShow={selectedShow}
                      />
                    </div>
                  </div>

                </div>
              </div>
            ) : (
              /* VIEW 2A: FULL-WIDTH ALL THEATRES LIST */
              <div className="w-full mt-6 animate-in fade-in duration-300">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2.5">
                    <Film className="w-5 h-5 text-rose-500" />
                    <h3 className="text-sm sm:text-base font-extrabold uppercase tracking-wider text-slate-100">
                      Cinema Theatres in {selectedCity}
                    </h3>
                    <Badge variant="outline" className="border-slate-800 text-slate-400 text-xs">
                      {theatreShows.length} Cinemas Available
                    </Badge>
                  </div>
                  <span className="text-xs text-slate-400 flex items-center gap-1.5 bg-slate-900/80 px-3.5 py-1.5 rounded-full border border-slate-800 shadow-sm">
                    <Calendar className="w-3.5 h-3.5 text-rose-400" />
                    Showing for {selectedDate}
                  </span>
                </div>

                {loadingShows ? (
                  <div className="space-y-4">
                    <Skeleton className="h-40 w-full rounded-2xl" />
                    <Skeleton className="h-40 w-full rounded-2xl" />
                    <Skeleton className="h-40 w-full rounded-2xl" />
                  </div>
                ) : (
                  <TheatreShowList
                    theatreShows={theatreShows}
                    onSelectShow={(show) => {
                      setSelectedShow(show);
                      const t = theatreShows.find((ts) => ts.theatreId === show.theatreId);
                      if (t) {
                        setSelectedTheatre({
                          id: t.theatreId,
                          name: t.theatreName,
                          city: t.city,
                          address: t.address,
                          latitude: t.latitude,
                          longitude: t.longitude,
                          amenities: t.amenities,
                          cancellationAvailable: t.cancellationAvailable,
                        });
                      }
                    }}
                    onOpenCompanion={handleOpenCompanionForTheatre}
                    userCoords={userLocation}
                    isIsolatedView={false}
                  />
                )}
              </div>
            )}
          </div>
        )}

        </div>

        <aside className="mt-8 lg:mt-0 lg:sticky lg:top-24" aria-label="Side panel">
          <SidePanel movies={allMovies} onSelectMovie={(m) => setSelectedMovie(m)} />
        </aside>
        </div>

      </main>

      {/* Modals & Slide-over Drawers */}
      <CompanionDrawer />
      <OriginInputModal />
      <InAppRideModal />
      <SeatLayoutModal />
      <CheckoutModal />
      <ETicketModal />
      <MovieDetailModal
        movie={trailerMovie}
        onClose={() => setTrailerMovie(null)}
        onBookClick={(m) => {
          setTrailerMovie(null);
          setSelectedMovie(m);
        }}
      />

    </div>
  );
}

export default MoviesPage;
