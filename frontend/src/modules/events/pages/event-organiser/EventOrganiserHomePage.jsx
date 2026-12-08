import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  BadgeCheck,
  Beer,
  BriefcaseBusiness,
  Cake,
  CalendarCheck,
  Compass,
  Dumbbell,
  HeartHandshake,
  Hotel,
  MapPin,
  Music2,
  Search,
  Sparkles,
  Trees,
  Trophy,
  Utensils,
  UsersRound
} from 'lucide-react';
import {
  EVENT_ORGANISER_CITIES,
  EVENT_ORGANISER_HIDDEN_CATEGORY_SLUGS,
  EVENT_ORGANISER_SPACE_CATEGORY_SLUGS,
  EVENT_ORGANISER_TYPE_IMAGE_CREDITS,
  EVENT_ORGANISER_TYPE_IMAGES
} from '../../data/eventOrganiser';
import { useAppStore } from '../../store/appStore';
import { useEventOrganiserStore } from '../../store/eventOrganiserStore';
import { EventTypeCard } from '../../components/event-organiser/EventTypeCard';
import { VenueCard } from '../../components/event-organiser/VenueCard';

const groupOrder = [
  'corporate-business',
  'social-other-events',
  'pubs-lounges',
  'gyms-fitness',
  'cafes-restaurants',
  'sports-venues',
  'gardens',
  'resorts',
  'live-concert-venues',
  'tours-experiences'
];
const hiddenCategorySlugs = new Set(EVENT_ORGANISER_HIDDEN_CATEGORY_SLUGS);
const spaceCategorySlugs = new Set(EVENT_ORGANISER_SPACE_CATEGORY_SLUGS);
const iconMap = { Beer, BriefcaseBusiness, Cake, Compass, Dumbbell, HeartHandshake, Hotel, Music2, Trees, Trophy, Utensils, UsersRound };

export function EventOrganiserHomePage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { selectedCity, setSelectedCity } = useAppStore();
  const { categories, venues } = useEventOrganiserStore();
  const [search, setSearch] = useState('');
  const [city, setCity] = useState(selectedCity);
  const selectedCategory = categories.find((category) => category.slug === searchParams.get('category'));
  const visibleCategories = categories.filter((category) => !hiddenCategorySlugs.has(category.slug));
  const heroImage = `${import.meta.env.BASE_URL}images/Luxurious Purple-Gold Wedding Hall.png`;

  const findVenues = (event) => {
    event.preventDefault();
    setSelectedCity(city);
    const params = new URLSearchParams({ city });
    const query = search.trim();
    if (query) params.set('search', query);
    const matchedVenue = query
      ? venues.find((venue) => `${venue.name} ${venue.area} ${venue.city} ${venue.description}`.toLowerCase().includes(query.toLowerCase()))
      : null;
    const categorySlug = matchedVenue?.categorySlugs.find((slug) => spaceCategorySlugs.has(slug)) || 'social-other-events';
    navigate(`/event-organiser/category/${categorySlug}?${params.toString()}`);
  };

  return (
    <div className="space-y-10 pb-16">
      <section className="relative isolate overflow-hidden rounded-3xl bg-slate-950 px-6 py-12 text-white sm:px-10 sm:py-16">
        <img src={heroImage} alt="" className="absolute inset-0 -z-20 h-full w-full object-cover object-center" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-slate-950/95 via-slate-950/75 to-slate-950/5" />
        <div className="max-w-3xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider"><Sparkles className="h-3.5 w-3.5 text-amber-300" /> Find your kind of space</span>
          <h1 className="mt-5 text-3xl font-black leading-tight sm:text-5xl">Find a space for<br className="hidden sm:block" /> whatever brings you together.</h1>
          <p className="mt-4 max-w-xl text-sm leading-6 text-white/75">Explore event spaces, pubs, gyms, gardens, resorts, concert venues, tours and more.</p>
          <form onSubmit={findVenues} className="mt-7 grid gap-2 rounded-2xl bg-white p-2 text-brandText sm:grid-cols-[1fr_190px_auto]">
            <label className="flex min-w-0 items-center gap-2 rounded-lg px-3 transition-colors focus-within:bg-primary/10">
              <Search className="h-4 w-4 shrink-0 text-brandText-muted" />
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search venue, area or event" className="search-filter-control w-full border-0 bg-transparent py-2 text-sm outline-none placeholder:text-brandText-muted" aria-label="Search venues" />
            </label>
            <label className="flex items-center gap-2 border-t border-border-light px-3 sm:border-l sm:border-t-0">
              <MapPin className="h-4 w-4 shrink-0 text-primary" />
              <select value={city} onChange={(event) => setCity(event.target.value)} className="search-filter-control w-full bg-transparent py-2 text-sm font-semibold outline-none" aria-label="City">
                {EVENT_ORGANISER_CITIES.map((name) => <option key={name}>{name}</option>)}
              </select>
            </label>
            <button type="submit" className="rounded-xl bg-primary px-6 py-3 text-sm font-bold text-white hover:bg-primary-hover">Find venues</button>
          </form>
          <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-xs text-white/80">
            <span className="inline-flex items-center gap-1.5"><CalendarCheck className="h-4 w-4 text-emerald-300" /> Check dates instantly</span>
            <span className="inline-flex items-center gap-1.5"><BadgeCheck className="h-4 w-4 text-emerald-300" /> Curated venues</span>
          </div>
        </div>
      </section>

      <section>
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-primary">Explore spaces</p>
            <h2 className="mt-1 text-2xl font-black text-brandText">
              {selectedCategory ? `Choose an event in ${selectedCategory.name}` : 'What are you looking for?'}
            </h2>
          </div>
          <div className="flex items-center gap-4"><Link to="/bookings" className="text-xs font-bold text-primary hover:underline">Space booking <ArrowRight className="ml-1 inline h-3.5 w-3.5" /></Link></div>
        </div>
        {selectedCategory?.subTypes?.length ? (
          <div>
            <Link to="/event-organiser" className="mb-4 inline-flex items-center gap-1 text-sm font-bold text-primary hover:underline">
              <ArrowRight className="h-4 w-4 rotate-180" /> All spaces
            </Link>
            <div className="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 lg:grid-cols-4">
              {(selectedCategory.subTypes || []).map((eventName) => {
                const sourceCategory = categories.find((category) => hiddenCategorySlugs.has(category.slug) && category.subTypes?.includes(eventName));
                const image = EVENT_ORGANISER_TYPE_IMAGES[`${selectedCategory.slug}:${eventName}`]
                  || (sourceCategory && EVENT_ORGANISER_TYPE_IMAGES[`${sourceCategory.slug}:${eventName}`])
                  || selectedCategory.image
                  || EVENT_ORGANISER_TYPE_IMAGES['social-other-events:Other custom events'];
                return (
                  <EventTypeCard
                    key={`${selectedCategory.id}-${eventName}`}
                    category={selectedCategory}
                    eventName={eventName}
                    image={image}
                    imageCredit={EVENT_ORGANISER_TYPE_IMAGE_CREDITS[`${selectedCategory.slug}:${eventName}`]}
                  />
                );
              })}
            </div>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {[...visibleCategories]
              .sort((a, b) => {
                const aIndex = groupOrder.indexOf(a.slug);
                const bIndex = groupOrder.indexOf(b.slug);
                return (aIndex === -1 ? groupOrder.length : aIndex) - (bIndex === -1 ? groupOrder.length : bIndex);
              })
              .map((category) => {
                const Icon = iconMap[category.icon] || Sparkles;
                return (
                  <Link key={category.id} to={category.subTypes?.length ? `/event-organiser?category=${encodeURIComponent(category.slug)}` : `/event-organiser/category/${category.slug}`} className="group relative isolate min-h-56 overflow-hidden rounded-2xl bg-slate-900 p-5 text-white shadow-card">
                    <img src={category.image} alt="" className="absolute inset-0 -z-20 h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                    <div className="absolute inset-0 -z-10 bg-gradient-to-t from-slate-950 via-slate-950/50 to-transparent" />
                    <div className="flex h-full min-h-48 flex-col justify-between">
                      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15 backdrop-blur"><Icon className="h-5 w-5" /></span>
                      <div>
                        <h3 className="text-lg font-extrabold">{category.name}</h3>
                        <p className="mt-1 max-w-md text-xs leading-5 text-white/75">{category.description}</p>
                        <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold">Explore spaces <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-1" /></span>
                      </div>
                    </div>
                  </Link>
                );
              })}
          </div>
        )}
      </section>

      <section>
        <div className="mb-5 flex items-end justify-between gap-3">
          <div><p className="text-xs font-bold uppercase tracking-widest text-primary">Handpicked spaces</p><h2 className="mt-1 text-2xl font-black text-brandText">Popular venues in {selectedCity}</h2></div>
          <Link to="/event-organiser/category/social-other-events" className="text-xs font-bold text-primary hover:underline">View all venues <ArrowRight className="ml-1 inline h-3.5 w-3.5" /></Link>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {[...venues].sort((a, b) => b.popularity - a.popularity).slice(0, 3).map((venue) => <VenueCard key={venue.id} venue={venue} />)}
        </div>
      </section>
      <section className="rounded-2xl border border-[#D6A34A]/20 bg-[#101F35] p-5 text-center shadow-card sm:p-8">
        <h2 className="text-xl font-extrabold text-[#F8F6F0]">Need help planning something unique?</h2>
        <p className="mx-auto mt-2 max-w-xl text-sm text-[#AEBBD0]">Share your requirements with a venue and make the details yours. Vendors and event services can be added as your plans evolve.</p>
      </section>
    </div>
  );
}


