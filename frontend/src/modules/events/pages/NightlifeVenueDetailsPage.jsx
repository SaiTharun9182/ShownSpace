import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  MapPin,
  Clock,
  BadgeCheck,
  Star,
  Heart,
  Share2,
  Phone,
  Mail,
  ShieldCheck,
  Accessibility,
  Sparkles,
  Calendar,
  Music2,
  Ticket,
  UtensilsCrossed,
  Edit3,
  CheckCircle2,
  AlertCircle,
  X,
  PlayCircle,
  Users,
  RefreshCw,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { nightlifeService } from '../services/nightlifeService';
import { useAppStore } from '../store/appStore';
import { DetailsSkeleton } from '../components/common/LoadingSkeleton';
import { ErrorState } from '../components/common/ErrorState';
import { EventCompanionHub } from '../components/companion/EventCompanionHub';
import { NightlifeReviewsSection } from '../components/nightlife/NightlifeReviewsSection';
import { NightlifeSquadModal } from '../components/nightlife/NightlifeSquadModal';
import { formatCurrency } from '../utils/currency';

export function NightlifeVenueDetailsPage() {
  const { slug } = useParams();
  const { wishlist, toggleWishlist, authUser, addToast } = useAppStore();

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [venue, setVenue] = useState(null);
  const [reviewsData, setReviewsData] = useState({ averageRating: 0, reviewCount: 0, reviews: [], ratingBreakdown: {} });
  const [timelineTab, setTimelineTab] = useState('upcoming'); // 'current' | 'upcoming' | 'future' | 'past'
  const [lightboxItem, setLightboxItem] = useState(null);
  const [aboutExpanded, setAboutExpanded] = useState(false);
  const [squadModalOpen, setSquadModalOpen] = useState(false);
  const [squadTargetEvent, setSquadTargetEvent] = useState(null);
  const [lastSyncedAt, setLastSyncedAt] = useState(null);

  // Organizer/Admin quick schedule editor state
  const [editingEventId, setEditingEventId] = useState(null);
  const [editDoorsTime, setEditDoorsTime] = useState('');
  const [editCutoffTime, setEditCutoffTime] = useState('');
  const [editStatus, setEditStatus] = useState('UPCOMING');
  const [savingEdit, setSavingEdit] = useState(false);

  const isOrganizerOrAdmin = authUser?.role === 'ADMIN' || authUser?.role === 'ORGANIZER';

  const loadVenue = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const data = await nightlifeService.getVenueDetails(slug);
      setVenue(data);
      const rev = await nightlifeService.getVenueReviews(data.id).catch(() => ({
        averageRating: data.averageRating,
        reviewCount: data.reviewCount,
        reviews: []
      }));
      setReviewsData(rev);

      if (data.timeline?.current?.length > 0) setTimelineTab('current');
      else if (data.timeline?.upcoming?.length > 0) setTimelineTab('upcoming');
      else if (data.timeline?.future?.length > 0) setTimelineTab('future');
      else setTimelineTab('past');
    } catch (err) {
      setErrorMsg(err.message || 'Unable to load venue details.');
    } finally {
      setLoading(false);
    }
  };

  const silentRefreshVenue = async () => {
    try {
      const data = await nightlifeService.getVenueDetails(slug);
      setVenue(data);
      setLastSyncedAt(new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    } catch {
      // Keep existing state on background poll failure
    }
  };

  useEffect(() => {
    loadVenue();
    const timer = setInterval(() => {
      silentRefreshVenue();
    }, 15000);
    return () => clearInterval(timer);
  }, [slug]);

  const handleSaveEdit = async (eventId) => {
    setSavingEdit(true);
    try {
      const res = await nightlifeService.updateEventSchedule(eventId, {
        doorsOpenTime: editDoorsTime || undefined,
        entryCutoffTime: editCutoffTime || undefined,
        status: editStatus
      });
      addToast({
        title: 'Schedule Updated & Holders Notified',
        message: `${res.affectedHoldersNotified || 0} confirmed booking holder(s) notified.`,
        type: 'success'
      });
      setEditingEventId(null);
      loadVenue();
    } catch (err) {
      addToast({ title: 'Update Failed', message: err.message, type: 'error' });
    } finally {
      setSavingEdit(false);
    }
  };

  if (loading) return <DetailsSkeleton />;
  if (errorMsg || !venue) {
    return (
      <div className="py-10">
        <ErrorState
          title="Venue Not Available"
          message={errorMsg || 'Venue not found.'}
          onRetry={loadVenue}
        />
      </div>
    );
  }

  const isSaved = wishlist.includes(venue.id);
  const timelineEvents = venue.timeline?.[timelineTab] || [];

  // Companion compatibility object
  const companionEventObj = {
    id: venue.id,
    title: venue.name,
    venue: venue.name,
    city: venue.city,
    neighborhood: venue.locality,
    address: venue.address,
    latitude: venue.latitude,
    longitude: venue.longitude,
    dateTime: timelineEvents[0]
      ? `${timelineEvents[0].eventDate} • ${timelineEvents[0].doorsOpenTime?.slice(0, 5)}`
      : `Today • ${venue.openTime}`
  };

  return (
    <div className="space-y-8 pb-16">
      <div>
        <Link
          to="/events/parties-nightlife"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-brandText-secondary hover:text-primary"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Parties & Nightlife</span>
        </Link>
      </div>

      {/* Hero Cover Section */}
      <div className="bg-white rounded-3xl border border-border/80 shadow-card overflow-hidden">
        <div className="relative h-64 sm:h-80 w-full bg-gray-900">
          <img
            src={venue.bannerImageUrl || venue.coverImageUrl}
            alt={venue.name}
            className="w-full h-full object-cover opacity-90"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />

          <div className="absolute top-4 right-4 flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                toggleWishlist(venue.id, venue.name);
                nightlifeService.toggleVenueSave(venue.id, !isSaved).catch(() => {});
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 backdrop-blur-md shadow-sm ${
                isSaved ? 'bg-primary text-white' : 'bg-white/95 text-brandText'
              }`}
            >
              <Heart className={`w-4 h-4 ${isSaved ? 'fill-white' : ''}`} />
              <span>{isSaved ? 'Saved' : 'Save'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(window.location.href);
                addToast({ title: 'Venue Link Copied', message: 'Share link copied.', type: 'info' });
              }}
              className="px-3.5 py-2 rounded-xl bg-white/95 text-brandText text-xs font-bold flex items-center gap-1.5 backdrop-blur-md shadow-sm"
            >
              <Share2 className="w-4 h-4" />
              <span>Share</span>
            </button>
          </div>

          <div className="absolute bottom-5 left-5 right-5 text-white space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-primary text-white text-[10px] font-extrabold uppercase">
                {venue.venueType?.replace(/_/g, ' ')}
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-white/20 backdrop-blur-md text-white text-[10px] font-bold">
                {venue.setting?.replace(/_/g, ' ')}
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                  venue.isOpenNow ? 'bg-emerald-500 text-white' : 'bg-gray-700 text-gray-200'
                }`}
              >
                {venue.isOpenNow ? 'Open Now' : 'Closed Now'} ({venue.openTime} – {venue.closeTime})
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <h1 className="text-2xl sm:text-4xl font-black flex items-center gap-2">
                <span>{venue.name}</span>
                {venue.verified && <BadgeCheck className="w-6 h-6 text-sky-400" />}
              </h1>

              {venue.reviewCount > 0 && (
                <div className="flex items-center gap-1.5 bg-white/15 backdrop-blur-md px-3.5 py-1.5 rounded-2xl border border-white/20">
                  <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                  <span className="text-sm font-black">{Number(venue.averageRating).toFixed(1)}</span>
                  <span className="text-xs text-gray-200">({venue.reviewCount} verified reviews)</span>
                </div>
              )}
            </div>

            <p className="text-xs sm:text-sm text-gray-200 flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-primary" />
              <span>{venue.address}</span>
            </p>
          </div>
        </div>

        {/* Venue-supplied & last-updated metadata bar */}
        <div className="px-6 py-3 bg-gray-50 border-t border-border/70 flex flex-wrap items-center justify-between gap-3 text-[11px] text-brandText-secondary">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>
              {venue.venueSuppliedInfo ? 'Venue-supplied & verified details' : 'Catalog details'} • Timezone: <strong>{venue.timezone}</strong>
            </span>
          </div>
          {venue.lastUpdatedAt && (
            <span>Last updated: {String(venue.lastUpdatedAt).slice(0, 16).replace('T', ' ')}</span>
          )}
        </div>
      </div>

      {/* Sticky Section Jump Mini-Bar */}
      <nav aria-label="Venue sections" className="sticky top-[68px] z-30 bg-white/95 backdrop-blur-md rounded-2xl border border-[#ECECEF] shadow-xs px-4 py-2.5 flex items-center justify-between gap-3 overflow-x-auto">
        <div className="flex items-center gap-2 text-xs font-bold whitespace-nowrap">
          <a href="#venue-about" className="px-3 py-1.5 rounded-xl hover:bg-gray-100 text-brandText">Overview & Highlights</a>
          <a href="#venue-gallery" className="px-3 py-1.5 rounded-xl hover:bg-gray-100 text-brandText">Gallery</a>
          <a href="#venue-schedule" className="px-3 py-1.5 rounded-xl hover:bg-gray-100 text-brandText">Timeline & Passes</a>
          <a href="#companion-map" className="px-3 py-1.5 rounded-xl hover:bg-gray-100 text-brandText">Venue & Map</a>
          <a href="#venue-reviews" className="px-3 py-1.5 rounded-xl hover:bg-gray-100 text-brandText">Reviews ({reviewsData.reviewCount || 0})</a>
        </div>
        <div className="flex items-center gap-2 shrink-0 text-[11px] font-bold">
          <button
            type="button"
            onClick={silentRefreshVenue}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-gray-100 hover:bg-gray-200 text-brandText transition-colors"
            title="Refresh live ticket & table availability"
          >
            <RefreshCw className="w-3 h-3 text-primary" />
            <span>Live{lastSyncedAt ? ` • ${lastSyncedAt}` : ''}</span>
          </button>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <span>Open {venue.openTime}–{venue.closeTime}</span>
          </span>
        </div>
      </nav>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* Left 2 Columns */}
        <div className="lg:col-span-2 space-y-8">
          {/* Overview & Pub Highlights */}
          <section id="venue-about" className="bg-white rounded-3xl border border-border/80 shadow-card p-6 sm:p-8 space-y-5">
            <div className="space-y-2">
              <h2 className="text-lg font-extrabold text-brandText">Overview — {venue.name}</h2>
              <p className={`text-xs sm:text-sm text-brandText-secondary leading-relaxed ${!aboutExpanded ? 'line-clamp-3' : ''}`}>
                {venue.description}
              </p>
              <button
                type="button"
                onClick={() => setAboutExpanded((v) => !v)}
                className="text-xs font-bold text-primary hover:underline inline-flex items-center gap-1"
              >
                {aboutExpanded ? (
                  <><span>Show Less</span><ChevronUp className="w-3.5 h-3.5" /></>
                ) : (
                  <><span>Read Full Pub Overview</span><ChevronDown className="w-3.5 h-3.5" /></>
                )}
              </button>
            </div>

            {/* Pub Highlights Grid */}
            {(venue.vibeTags?.length > 0 || venue.facilities?.length > 0) && (
              <div className="pt-4 border-t border-border/70 space-y-3">
                <h3 className="text-sm font-extrabold text-brandText flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-primary" />
                  <span>Pub Highlights & Signature Experience</span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {(venue.vibeTags || []).map((tag, idx) => (
                    <div key={`hl-v-${idx}`} className="flex items-center gap-2 p-2.5 rounded-xl bg-primary-50/40 border border-primary/15 text-xs font-semibold text-brandText">
                      <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                      <span>{tag}</span>
                    </div>
                  ))}
                  {(venue.facilities || []).slice(0, 4).map((fac, idx) => (
                    <div key={`hl-f-${idx}`} className="flex items-center gap-2 p-2.5 rounded-xl bg-gray-50 border border-border/70 text-xs font-semibold text-brandText">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>{fac}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Gallery */}
            {(venue.gallery?.length > 0 || venue.videoUrls?.length > 0) && (
              <div id="venue-gallery" className="pt-4 border-t border-border/70 space-y-3">
                <h3 className="text-sm font-extrabold text-brandText">Venue Gallery</h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {(venue.gallery || []).map((g, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setLightboxItem({ type: 'image', url: g.url, caption: g.caption || venue.name })}
                      className="group rounded-2xl overflow-hidden border border-border aspect-[4/3] bg-gray-100 relative text-left"
                    >
                      <img src={g.url} alt={g.caption || venue.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                      {g.caption && (
                        <span className="absolute bottom-0 inset-x-0 bg-black/60 text-white text-[10px] px-2 py-1 truncate">
                          {g.caption}
                        </span>
                      )}
                    </button>
                  ))}
                  {(venue.videoUrls || []).map((vUrl, i) => (
                    <button
                      key={`vid-${i}`}
                      type="button"
                      onClick={() => setLightboxItem({ type: 'video', url: vUrl, caption: `${venue.name} Highlight Video` })}
                      className="rounded-2xl overflow-hidden border border-border aspect-[4/3] bg-gray-900 relative flex flex-col items-center justify-center text-white gap-1.5 hover:bg-black transition-colors"
                    >
                      <PlayCircle className="w-9 h-9 text-primary" />
                      <span className="text-[11px] font-bold">Watch Venue Reel</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* Event Timeline: Current, Upcoming, Future, Past */}
          <section id="venue-schedule" className="bg-white rounded-3xl border border-border/80 shadow-card p-6 sm:p-8 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border/70">
              <div>
                <h2 className="text-lg font-extrabold text-brandText">Events & Performance Schedule</h2>
                <p className="text-xs text-brandText-secondary">All times shown in {venue.timezone}</p>
              </div>
              <div className="flex items-center gap-1 bg-gray-100 p-1 rounded-2xl text-xs font-bold">
                {[
                  { id: 'current', label: `Today (${venue.timeline?.current?.length || 0})` },
                  { id: 'upcoming', label: `Upcoming (${venue.timeline?.upcoming?.length || 0})` },
                  { id: 'future', label: `Future (${venue.timeline?.future?.length || 0})` },
                  { id: 'past', label: `Past (${venue.timeline?.past?.length || 0})` }
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTimelineTab(t.id)}
                    className={`px-3 py-1.5 rounded-xl transition-all ${
                      timelineTab === t.id ? 'bg-white text-primary shadow-xs' : 'text-brandText-secondary'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {timelineEvents.length === 0 ? (
              <p className="text-xs text-brandText-secondary py-6 text-center">
                No events in this timeline window. Check another tab above.
              </p>
            ) : (
              <div className="space-y-4">
                {timelineEvents.map((ev) => (
                  <div key={ev.id} className="p-5 rounded-2xl border border-border/80 bg-gray-50/70 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-[10px] font-bold uppercase">
                          <span className="px-2 py-0.5 rounded-full bg-primary-50 text-primary">
                            {ev.eventType?.replace(/_/g, ' ')}
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-white border border-border text-brandText-secondary">
                            {ev.setting?.replace(/_/g, ' ')}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full ${
                              ev.status === 'CANCELLED'
                                ? 'bg-rose-100 text-rose-700'
                                : ev.status === 'COMPLETED'
                                ? 'bg-gray-200 text-gray-700'
                                : 'bg-emerald-100 text-emerald-800'
                            }`}
                          >
                            {ev.status}
                          </span>
                        </div>
                        <h3 className="text-base font-extrabold text-brandText">{ev.title}</h3>
                        <p className="text-xs text-brandText-secondary">{ev.description}</p>
                        <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-brandText pt-1">
                          <span className="inline-flex items-center gap-1"><Calendar className="w-3.5 h-3.5 text-primary" /> {ev.eventDate}</span>
                          <span className="inline-flex items-center gap-1"><Clock className="w-3.5 h-3.5 text-primary" /> Doors {ev.doorsOpenTime?.slice(0, 5)}</span>
                          {ev.entryCutoffTime && (
                            <span className="text-[11px] text-rose-700 font-semibold">
                              Entry Cutoff: {ev.entryCutoffTime.slice(0, 5)}
                            </span>
                          )}
                        </div>
                      </div>

                      {ev.status !== 'COMPLETED' && ev.status !== 'CANCELLED' && (
                        <div className="flex flex-col sm:flex-row gap-2 flex-shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setSquadTargetEvent(ev);
                              setSquadModalOpen(true);
                            }}
                            className="px-3.5 py-2.5 rounded-xl bg-gray-900 hover:bg-black text-white text-xs font-bold flex items-center justify-center gap-1.5"
                          >
                            <Users className="w-3.5 h-3.5" />
                            <span>Plan Squad</span>
                          </button>
                          <Link
                            to={`/events/nightlife/${ev.slug}/book`}
                            className="px-4 py-2.5 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-hover shadow-sm text-center"
                          >
                            Book Passes / Tables
                          </Link>
                        </div>
                      )}
                    </div>

                    {/* Chronological Night Timeline Flow */}
                    <div className="p-3.5 rounded-2xl bg-white border border-border/70 space-y-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-brandText-muted block">
                        Night Timeline Flow ({ev.timezone})
                      </span>
                      <div className="flex flex-wrap items-center gap-2 text-[11px]">
                        <span className="px-2.5 py-1 rounded-lg bg-gray-100 font-semibold text-brandText">
                          1. Doors Open: {ev.doorsOpenTime?.slice(0, 5) || '19:30'}
                        </span>
                        <span>→</span>
                        {(ev.performances || []).map((p, pIdx) => (
                          <React.Fragment key={p.id}>
                            <span className={`px-2.5 py-1 rounded-lg font-semibold ${p.headliner ? 'bg-primary/10 text-primary border border-primary/20' : 'bg-gray-100 text-brandText'}`}>
                              {pIdx + 2}. {p.artistName} ({String(p.setStartTime).slice(11, 16)}–{String(p.setEndTime).slice(11, 16)})
                            </span>
                            <span>→</span>
                          </React.Fragment>
                        ))}
                        {ev.entryCutoffTime && (
                          <>
                            <span className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 font-semibold">
                              Entry Cutoff: {ev.entryCutoffTime.slice(0, 5)}
                            </span>
                            <span>→</span>
                          </>
                        )}
                        <span className="px-2.5 py-1 rounded-lg bg-gray-900 text-white font-semibold">
                          Closing: {venue.closeTime || '01:00'}
                        </span>
                      </div>
                    </div>

                    {/* Performances / Set Times */}
                    {ev.performances?.length > 0 && (
                      <div className="space-y-1.5 pt-2 border-t border-border/60">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-brandText-muted block">
                          Artist Set Times ({ev.timezone})
                        </span>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {ev.performances.map((p) => (
                            <div key={p.id} className="p-2.5 rounded-xl bg-white border border-border/70 flex items-center gap-2.5">
                              <Music2 className="w-4 h-4 text-primary flex-shrink-0" />
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-brandText truncate">{p.artistName}</p>
                                <p className="text-[11px] text-brandText-secondary truncate">
                                  {String(p.setStartTime).slice(11, 16)} – {String(p.setEndTime).slice(11, 16)} • {p.stageName}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Ticket & Table Summary */}
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-2 border-t border-border/60">
                      <div className="flex flex-wrap gap-3">
                        <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                          <Ticket className="w-3.5 h-3.5" />
                          {ev.availableTickets} passes left ({ev.ticketTiers?.[0] ? `from ${formatCurrency(ev.ticketTiers[0].price)}` : 'Check tiers'})
                        </span>
                        {ev.tableCategories?.length > 0 && (
                          <span className="inline-flex items-center gap-1 font-semibold text-amber-700">
                            <UtensilsCrossed className="w-3.5 h-3.5" />
                            {ev.availableTables} tables left
                          </span>
                        )}
                      </div>
                      {ev.reviewCount > 0 && (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-brandText">
                          <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                          Event Rating: {Number(ev.averageRating).toFixed(1)} ({ev.reviewCount})
                        </span>
                      )}
                    </div>

                    {/* Organizer/Admin Inline Schedule Editor */}
                    {isOrganizerOrAdmin && (
                      <div className="pt-2 border-t border-border/60">
                        {editingEventId === ev.id ? (
                          <div className="p-3 rounded-xl bg-white border border-primary/30 space-y-2 text-xs">
                            <p className="font-bold text-primary">Organizer Schedule Update (Notifies Confirmed Holders)</p>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                              <input
                                type="time"
                                value={editDoorsTime}
                                onChange={(e) => setEditDoorsTime(e.target.value)}
                                className="px-2.5 py-1.5 rounded-lg border border-border"
                              />
                              <input
                                type="time"
                                value={editCutoffTime}
                                onChange={(e) => setEditCutoffTime(e.target.value)}
                                className="px-2.5 py-1.5 rounded-lg border border-border"
                              />
                              <select
                                value={editStatus}
                                onChange={(e) => setEditStatus(e.target.value)}
                                className="px-2.5 py-1.5 rounded-lg border border-border bg-white"
                              >
                                <option value="UPCOMING">UPCOMING</option>
                                <option value="LIVE_NOW">LIVE_NOW</option>
                                <option value="SOLD_OUT">SOLD_OUT</option>
                                <option value="CANCELLED">CANCELLED</option>
                              </select>
                            </div>
                            <div className="flex gap-2">
                              <button
                                type="button"
                                disabled={savingEdit}
                                onClick={() => handleSaveEdit(ev.id)}
                                className="px-3 py-1.5 rounded-lg bg-primary text-white font-bold"
                              >
                                {savingEdit ? 'Saving...' : 'Save & Notify Holders'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingEventId(null)}
                                className="px-3 py-1.5 rounded-lg bg-gray-100 font-semibold"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingEventId(ev.id);
                              setEditDoorsTime(ev.doorsOpenTime?.slice(0, 5) || '20:00');
                              setEditCutoffTime(ev.entryCutoffTime?.slice(0, 5) || '22:30');
                              setEditStatus(ev.status || 'UPCOMING');
                            }}
                            className="text-xs font-bold text-primary hover:underline inline-flex items-center gap-1"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>Edit Schedule / Status (Organizer)</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Tendy & Trendy Tickets Companion Map, Routes, Weather & Ride Links */}
          <div id="companion-map">
            <EventCompanionHub event={companionEventObj} />
          </div>

          {/* Verified Attendee Reviews */}
          <div id="venue-reviews">
            <NightlifeReviewsSection
              title={`Venue Reviews for ${venue.name}`}
              averageRating={reviewsData.averageRating}
              reviewCount={reviewsData.reviewCount}
              ratingBreakdown={reviewsData.ratingBreakdown}
              reviews={reviewsData.reviews}
              onReported={loadVenue}
            />
          </div>
        </div>

        {/* Right Sticky Column: Policies, Facilities, Contact */}
        <aside className="lg:col-span-1 space-y-5 lg:sticky lg:top-24">
          <div className="bg-white rounded-3xl border border-border/80 shadow-card p-6 space-y-4 text-xs">
            <h3 className="text-base font-extrabold text-brandText border-b border-border/70 pb-3">
              Entry Policy & Venue Details
            </h3>

            <div className="space-y-2.5">
              <div>
                <span className="font-bold text-brandText block">Age Eligibility</span>
                <p className="text-brandText-secondary">{venue.ageEligibility}</p>
              </div>
              <div>
                <span className="font-bold text-brandText block">Dress Code</span>
                <p className="text-brandText-secondary">{venue.dressCode}</p>
              </div>
              <div>
                <span className="font-bold text-brandText block">Entry Policy</span>
                <p className="text-brandText-secondary leading-relaxed">{venue.entryPolicy}</p>
              </div>
              <div>
                <span className="font-bold text-brandText block">Table & Reservation Conditions</span>
                <p className="text-brandText-secondary leading-relaxed">{venue.reservationConditions}</p>
              </div>
              <div>
                <span className="font-bold text-brandText block">Cancellation Policy</span>
                <p className="text-brandText-secondary leading-relaxed">{venue.cancellationPolicy}</p>
              </div>
            </div>

            <div className="pt-3 border-t border-border/70 space-y-2">
              <span className="font-bold text-brandText block">Operating Hours</span>
              {Object.entries(venue.operatingHours || {}).map(([day, hrs]) => (
                <div key={day} className="flex justify-between text-brandText-secondary">
                  <span>{day}</span>
                  <span className="font-semibold text-brandText">{hrs}</span>
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-border/70 space-y-2">
              <span className="font-bold text-brandText block">Facilities</span>
              <div className="flex flex-wrap gap-1.5">
                {(venue.facilities || []).map((f, i) => (
                  <span key={i} className="px-2.5 py-1 rounded-lg bg-gray-100 text-brandText font-medium text-[11px]">
                    {f}
                  </span>
                ))}
              </div>
            </div>

            <div className="pt-3 border-t border-border/70 space-y-2">
              <span className="font-bold text-brandText flex items-center gap-1.5">
                <Accessibility className="w-4 h-4 text-primary" />
                <span>Accessibility</span>
              </span>
              <div className="flex flex-wrap gap-1.5">
                {(venue.accessibilityFeatures || []).map((a, i) => (
                  <span key={i} className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 font-medium text-[11px]">
                    {a}
                  </span>
                ))}
              </div>
            </div>

            <div className="pt-3 border-t border-border/70 space-y-1.5">
              <span className="font-bold text-brandText block">Venue Contact</span>
              {venue.contactPhone && (
                <a href={`tel:${venue.contactPhone}`} className="flex items-center gap-2 text-primary font-semibold hover:underline">
                  <Phone className="w-3.5 h-3.5" /> {venue.contactPhone}
                </a>
              )}
              {venue.contactEmail && (
                <a href={`mailto:${venue.contactEmail}`} className="flex items-center gap-2 text-brandText-secondary hover:text-primary">
                  <Mail className="w-3.5 h-3.5" /> {venue.contactEmail}
                </a>
              )}
            </div>
          </div>
        </aside>
      </div>

      {/* Nightlife Squad Modal (No seat numbers — pass numbers only) */}
      <NightlifeSquadModal
        venue={squadTargetEvent ? { ...venue, nextEvent: squadTargetEvent } : venue}
        isOpen={squadModalOpen}
        onClose={() => setSquadModalOpen(false)}
      />

      {/* Media Lightbox Modal */}
      {lightboxItem && (
        <div
          className="fixed inset-0 z-[150] bg-black/85 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setLightboxItem(null)}
        >
          <div className="relative max-w-4xl w-full bg-gray-950 rounded-3xl overflow-hidden border border-white/15 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setLightboxItem(null)}
              aria-label="Close media lightbox"
              className="absolute top-3 right-3 z-10 w-10 h-10 rounded-full bg-black/70 text-white hover:bg-primary flex items-center justify-center"
            >
              <X className="w-5 h-5" />
            </button>
            {lightboxItem.type === 'video' ? (
              <video src={lightboxItem.url} controls autoPlay className="w-full max-h-[75vh] bg-black" />
            ) : (
              <img src={lightboxItem.url} alt={lightboxItem.caption} className="w-full max-h-[75vh] object-contain bg-black" />
            )}
            {lightboxItem.caption && (
              <p className="px-5 py-3 text-xs font-semibold text-gray-200 border-t border-white/10">
                {lightboxItem.caption}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

