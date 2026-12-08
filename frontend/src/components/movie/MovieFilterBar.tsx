import React from 'react';

interface MovieFilterBarProps {
  selectedLanguage: string;
  onLanguageChange: (lang: string) => void;
  selectedGenre: string;
  onGenreChange: (genre: string) => void;
  languages?: string[];
  genres?: string[];
}


export const MovieFilterBar: React.FC<MovieFilterBarProps> = ({
  selectedLanguage,
  onLanguageChange,
  selectedGenre,
  onGenreChange,
  languages = [],
  genres = [],
}) => {
  const [isOpen, setIsOpen] = React.useState(false);
  const filterBarRef = React.useRef<HTMLDivElement>(null);
  const LANGUAGES = ['All', ...languages];
  const GENRES = ['All', ...genres];

  React.useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (event.target instanceof Node && filterBarRef.current && !filterBarRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  return (
    <div ref={filterBarRef} className="relative z-20 mb-6 border-b border-[#D6A34A]/20 py-4">
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => setIsOpen((open) => !open)}
          aria-expanded={isOpen}
          aria-controls="movie-filters-panel"
          aria-label={`Movie filters. Language: ${selectedLanguage}. Genre: ${selectedGenre}`}
          className="inline-flex items-center gap-2 rounded-xl border border-[#D6A34A]/35 bg-[#152842] px-3.5 py-2 text-sm font-semibold text-[#F8F6F0] transition hover:border-[#D6A34A]/70 hover:bg-[#203650] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F2B45C]/40"
        >
          <span>Filters</span>
          <span className="max-w-36 truncate text-xs font-medium text-[#D7C9A5]">
            {selectedLanguage} · {selectedGenre}
          </span>
          <span aria-hidden="true" className={`text-[#F2B45C] transition-transform ${isOpen ? 'rotate-180' : ''}`}>
            ▾
          </span>
        </button>
      </div>

      {isOpen && (
        <div
          id="movie-filters-panel"
          className="absolute left-0 top-full z-50 mt-2 max-h-[min(70vh,32rem)] w-full max-w-3xl overflow-y-auto rounded-2xl border border-[#D6A34A]/30 bg-[#101F35] p-4 shadow-2xl shadow-black/40 sm:p-5"
        >
          <div className="space-y-5">
            <section aria-labelledby="movie-language-filter">
              <h3 id="movie-language-filter" className="mb-3 text-xs font-bold uppercase tracking-[0.12em] text-[#F2B45C]">
                Language
              </h3>
              <div className="flex flex-wrap gap-2">
                {LANGUAGES.map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => onLanguageChange(lang)}
                    aria-pressed={selectedLanguage === lang}
                    className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-all ${
                      selectedLanguage === lang
                        ? 'bg-[#F2B45C] text-[#071326] shadow-md shadow-[#F2B45C]/20'
                        : 'border border-[#D6A34A]/25 bg-[#152842] text-[#F8F6F0] hover:border-[#D6A34A]/60 hover:bg-[#203650]'
                    }`}
                  >
                    {lang}
                  </button>
                ))}
              </div>
            </section>

            <section aria-labelledby="movie-genre-filter">
              <h3 id="movie-genre-filter" className="mb-3 text-xs font-bold uppercase tracking-[0.12em] text-[#F2B45C]">
                Genre
              </h3>
              <div className="flex flex-wrap gap-2">
                {GENRES.map((genre) => (
                  <button
                    key={genre}
                    type="button"
                    onClick={() => onGenreChange(genre)}
                    aria-pressed={selectedGenre === genre}
                    className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-all ${
                      selectedGenre === genre
                        ? 'bg-[#F2B45C] text-[#071326] shadow-md shadow-[#F2B45C]/20'
                        : 'border border-[#D6A34A]/25 bg-[#152842] text-[#F8F6F0] hover:border-[#D6A34A]/60 hover:bg-[#203650]'
                    }`}
                  >
                    {genre}
                  </button>
                ))}
              </div>
            </section>
          </div>
        </div>
      )}
      </div>
  );
};
