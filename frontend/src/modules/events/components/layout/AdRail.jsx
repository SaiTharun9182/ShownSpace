import React, { useEffect, useState } from 'react';
import { useLocation, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, Sparkles, ArrowUpRight, X } from 'lucide-react';
import { useAppStore } from '../../store/appStore';
import { adsService } from '../../services/adsService';
import { nightlifeService } from '../../services/nightlifeService';
import { AdSlot } from '../ads/AdSlot';
import { DEMO_NIGHTLIFE_ADS } from '../../data/ads';

export function AdRail({ categorySlug = 'all' }) {
  const location = useLocation();
  const { selectedCity, isAdRailCollapsed, toggleAdRail, hiddenAdIds, hideAd } = useAppStore();
  const [skyscraperAds, setSkyscraperAds] = useState([]);
  const [squareAds, setSquareAds] = useState([]);
  const [nightlifeSponsored, setNightlifeSponsored] = useState([]);

  // Determine current page type
  const path = location.pathname;
  const isNightlifeRoute =
    path.startsWith('/events/parties-nightlife') ||
    path.startsWith('/events/venues') ||
    path.startsWith('/events/nightlife') ||
    path === '/my-events';
  const visibleNightlifeSponsored = nightlifeSponsored.filter((item) => !hiddenAdIds.includes(item.id));

  let pageType = 'events';
  if (path.includes('/checkout')) pageType = 'checkout';
  else if (path.includes('/tickets')) pageType = 'tickets';
  else if (path.includes('/category')) pageType = 'category';
  else if (path.includes('/my-events')) pageType = 'my-events';
  else if (path !== '/' && path !== '/events') pageType = 'details';

  const isCheckout = pageType === 'checkout';
  const isFocusedBooking = isCheckout
    || path.includes('/tickets')
    || /^\/events\/nightlife\/[^/]+\/book(?:\/|$)/.test(path);

  useEffect(() => {
    if (isFocusedBooking) return undefined;
    let isMounted = true;

    async function loadAds() {
      try {
        if (isNightlifeRoute) {
          const data = await nightlifeService.getSponsoredListings({
            placement: 'RAIL_LEFT',
            city: selectedCity
          });
          if (isMounted) {
            const listings = Array.isArray(data.listings) ? data.listings : [];
            setNightlifeSponsored(listings.length > 0
              ? listings
              : DEMO_NIGHTLIFE_ADS.map((item) => ({ ...item, city: selectedCity })));
            setSkyscraperAds([]);
            setSquareAds([]);
          }
          return;
        }

        const [sky, sq] = await Promise.all([
          adsService.getTargetedAds({
            pageType,
            city: selectedCity,
            category: categorySlug,
            size: 'skyscraper'
          }),
          adsService.getTargetedAds({
            pageType,
            city: selectedCity,
            category: categorySlug,
            size: 'square'
          })
        ]);

        if (isMounted) {
          setSkyscraperAds(sky);
          setSquareAds(sq);
          setNightlifeSponsored([]);
        }
      } catch (err) {
        console.error('Failed to load targeted ads', err);
        if (isMounted && isNightlifeRoute) {
          setNightlifeSponsored(DEMO_NIGHTLIFE_ADS.map((item) => ({ ...item, city: selectedCity })));
        }
      }
    }

    loadAds();
    return () => {
      isMounted = false;
    };
  }, [pageType, selectedCity, categorySlug, isNightlifeRoute, isFocusedBooking]);

  if (isFocusedBooking) return null;

  return (
    <>
      {isNightlifeRoute && visibleNightlifeSponsored.length > 0 && (
        <section className="min-[1100px]:hidden w-full flex-shrink-0 pt-3" aria-label="Featured sponsored nightlife partners">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-brandText-secondary">Featured partners</h2>
            <span className="text-[10px] font-semibold text-brandText-muted">Demo ads</span>
          </div>
          <div className="no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2">
            {visibleNightlifeSponsored.slice(0, 3).map((item) => (
              <article
                key={item.id}
                className="nightlife-sponsored-pulse group relative w-[min(82vw,320px)] shrink-0 snap-start overflow-hidden rounded-2xl border border-fuchsia-300/30 bg-white/90 shadow-card"
              >
                <button
                  type="button"
                  onClick={() => hideAd(item.id)}
                  aria-label={`Dismiss sponsored partner ${item.venueName || item.headline}`}
                  className="absolute right-2 top-2 z-10 grid h-9 w-9 place-items-center rounded-full bg-black/70 text-white hover:bg-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  <X className="h-4 w-4" />
                </button>
                <Link
                  to={item.targetUrl || `/events/venues/${item.venueSlug || item.venueId}`}
                  onClick={() => {
                    if (!item.isDemo) {
                      nightlifeService.recordSponsoredClick(item.id).catch((err) => console.error('Failed to track sponsored click', err));
                    }
                  }}
                  className="block"
                >
                  <div className="relative h-24 overflow-hidden bg-gray-900">
                    <img
                      src={item.imageUrl || 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=800&q=80'}
                      alt={item.venueName || item.headline}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    <span className="absolute bottom-2 left-2 rounded bg-black/85 px-2 py-1 text-[9px] font-extrabold uppercase tracking-wider text-white">
                      Sponsored · Demo ad
                    </span>
                  </div>
                  <div className="space-y-1.5 p-3">
                    <p className="truncate text-[10px] font-extrabold uppercase tracking-wider text-primary">{item.headline || 'Featured partner'}</p>
                    <h3 className="truncate text-sm font-extrabold text-brandText">{item.venueName || 'Featured venue'}</h3>
                    <p className="line-clamp-2 text-[11px] leading-relaxed text-brandText-secondary">
                      {item.subtitle || `${item.locality || ''} · ${item.city || selectedCity}`}
                      {Number.isFinite(item.distanceKm) ? ` · ${item.distanceKm} km away` : ''}
                    </p>
                    <span className="inline-flex min-h-11 items-center gap-1.5 text-xs font-extrabold text-primary">
                      {item.ctaText || 'View event'} <ArrowUpRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </Link>
              </article>
            ))}
          </div>
        </section>
      )}

      <aside
        aria-label="Sponsored Rail"
        className="hidden min-[1100px]:flex flex-col flex-shrink-0 self-start sticky top-20 transition-all duration-300 z-30"
        style={{ width: isAdRailCollapsed ? '48px' : '196px' }}
      >
      <div className="flex max-h-[calc(100vh-6rem)] flex-col gap-3 overflow-y-auto py-4 pr-1">
        {/* Collapse / Expand Toggle Handle */}
        <div className="flex items-center justify-between px-1">
          {!isAdRailCollapsed ? (
            <div className="flex items-center justify-between w-full pb-1 border-b border-border/70">
              <span className="text-[10px] font-bold uppercase tracking-wider text-brandText-muted flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-primary" />
                Featured Partners
              </span>
              <button
                type="button"
                onClick={toggleAdRail}
                className="text-brandText-muted hover:text-brandText p-1 rounded-md hover:bg-gray-100 transition-colors"
                title="Collapse ads rail for extra width"
                aria-label="Collapse ads rail"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2 w-full pt-1">
              <button
                type="button"
                onClick={toggleAdRail}
                className="p-2 rounded-xl bg-white border border-border shadow-sm text-primary hover:bg-primary-50 transition-colors"
                title="Expand sponsored partners"
                aria-label="Expand sponsored rail"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <span className="text-[9px] font-bold text-brandText-muted uppercase [writing-mode:vertical-rl] rotate-180 tracking-wider">
                Partners
              </span>
            </div>
          )}
        </div>

        {/* Ad Slots Container */}
        <AnimatePresence>
          {!isAdRailCollapsed && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col gap-4"
            >
              {isNightlifeRoute ? (
                nightlifeSponsored.length > 0 ? (
                  visibleNightlifeSponsored.map((item) => (
                    <div
                      key={item.id}
                      className="nightlife-sponsored-pulse group relative block overflow-hidden rounded-2xl border border-[#ECECEF] bg-white shadow-xs transition-all hover:border-primary/40 hover:shadow-md"
                    >
                      <button
                        type="button"
                        onClick={() => hideAd(item.id)}
                        aria-label={`Dismiss sponsored partner ${item.venueName || item.headline}`}
                        className="absolute right-2 top-2 z-10 grid h-9 w-9 place-items-center rounded-full bg-black/70 text-white hover:bg-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                      >
                        <X className="h-4 w-4" />
                      </button>
                      <Link
                        to={item.targetUrl || `/events/venues/${item.venueSlug || item.venueId}`}
                        onClick={() => {
                          if (!item.isDemo) {
                            nightlifeService.recordSponsoredClick(item.id).catch((err) => console.error('Failed to track sponsored click', err));
                          }
                        }}
                        className="block"
                      >
                        <div className="relative h-24 overflow-hidden bg-gray-100">
                          <img
                            src={item.imageUrl || 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=600&q=80'}
                            alt={item.venueName || item.headline}
                            loading="lazy"
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                          <span className="absolute bottom-2 left-2 rounded bg-black/80 px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-white">
                            Sponsored · Demo ad
                          </span>
                        </div>
                        <div className="space-y-1 p-2.5">
                          <p className="truncate text-[10px] font-extrabold uppercase tracking-wider text-primary">
                            {item.headline}
                          </p>
                          <h4 className="line-clamp-1 text-xs font-extrabold text-brandText">
                            {item.venueName}
                          </h4>
                          <p className="line-clamp-2 text-[11px] leading-snug text-brandText-secondary">
                            {item.subtitle || `${item.locality || ''} • ${item.city || ''}`}
                          </p>
                          <div className="flex items-center justify-between pt-1 text-[11px] font-bold text-primary">
                            <span>{item.ctaText || 'View event'}</span>
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </div>
                        </div>
                      </Link>
                    </div>
                  ))
                ) : (
                  <div className="rounded-2xl border border-dashed border-[#ECECEF] bg-white/80 p-3 text-center space-y-1">
                    <p className="text-[11px] font-bold text-brandText-secondary">No active sponsored partners</p>
                    <p className="text-[10px] text-brandText-muted">Partner slots appear here only when scheduled in backend.</p>
                  </div>
                )
              ) : (
                <>
                  {/* Slot 1: Square Unit */}
                  {squareAds.length > 0 && (
                    <AdSlot
                      ads={squareAds}
                      size="square"
                      disableRotation={isCheckout}
                    />
                  )}

                  {/* Slot 2: Skyscraper Unit */}
                  {skyscraperAds.length > 0 && (
                    <AdSlot
                      ads={skyscraperAds}
                      size="skyscraper"
                      disableRotation={isCheckout}
                    />
                  )}
                </>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      </aside>
    </>
  );
}
