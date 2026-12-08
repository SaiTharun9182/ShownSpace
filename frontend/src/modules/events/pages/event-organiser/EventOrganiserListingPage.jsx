import React from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, SlidersHorizontal } from 'lucide-react';
import { EVENT_ORGANISER_CITIES, EVENT_ORGANISER_TYPE_IMAGES } from '../../data/eventOrganiser';
import { useAppStore } from '../../store/appStore';
import { useEventOrganiserStore } from '../../store/eventOrganiserStore';
import { filterEventOrganiserVenues } from '../../services/eventOrganiserService';
import { VenueCard } from '../../components/event-organiser/VenueCard';

export function EventOrganiserListingPage() {
  const { categorySlug } = useParams();
  const [params, setParams] = useSearchParams();
  const { selectedCity } = useAppStore();
  const { categories, venues } = useEventOrganiserStore();
  const category = categories.find((item) => item.slug === categorySlug);
  const update = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };
  const filters = {
    category: categorySlug,
    city: params.get('city') || selectedCity,
    area: params.get('area') || '',
    minCapacity: params.get('minCapacity') || '',
    minBudget: params.get('minBudget') || '',
    maxBudget: params.get('maxBudget') || '',
    type: params.get('type') || '',
    ac: params.get('ac') || '',
    parking: params.get('parking') || '',
    catering: params.get('catering') || '',
    decoration: params.get('decoration') || '',
    minRating: params.get('minRating') || '',
    subType: params.get('subType') || '',
    search: params.get('search') || '',
    sort: params.get('sort') || 'popular'
  };
  const results = filterEventOrganiserVenues(venues, filters);

  if (!category) {
    return <div className="rounded-2xl bg-white p-10 text-center"><h1 className="text-xl font-bold">Space category not found</h1><Link to="/event-organiser" className="mt-3 inline-block text-sm font-bold text-primary">Browse spaces</Link></div>;
  }

  return (
    <div className="space-y-6 pb-16">
      <Link to="/event-organiser" className="inline-flex items-center gap-1 text-xs font-bold text-brandText-secondary hover:text-primary"><ArrowLeft className="h-4 w-4" /> Spaces</Link>
      <header className="rounded-2xl bg-white p-5 shadow-card sm:p-7">
        <p className="text-xs font-bold uppercase tracking-widest text-primary">Spaces · {filters.city}</p>
        <h1 className="mt-1 text-2xl font-black text-brandText">{category.name} venues</h1>
        <p className="mt-2 text-sm text-brandText-secondary">{category.description}</p>
        {category.subTypes?.length > 0 && <div className="mt-4 flex gap-3 overflow-x-auto pb-2">
          {category.subTypes.map((subType) => {
            const subtypeImage = EVENT_ORGANISER_TYPE_IMAGES[`${category.slug}:${subType}`] || category.image;
            const images = Array.isArray(subtypeImage) ? subtypeImage : [subtypeImage];
            const isSelected = params.get('subType') === subType;
            return (
              <button
                key={subType}
                type="button"
                aria-pressed={isSelected}
                onClick={() => update('subType', isSelected ? '' : subType)}
                className={`group w-28 shrink-0 overflow-hidden rounded-xl border text-left transition hover:-translate-y-0.5 hover:shadow-card ${isSelected ? 'border-primary ring-2 ring-primary/20' : 'border-border hover:border-primary/50'}`}
              >
                <span className={`grid h-16 overflow-hidden bg-background ${images.length > 1 ? 'grid-cols-2' : 'grid-cols-1'}`}>
                  {images.map((image) => (
                    <img key={image} src={image} alt="" loading="lazy" className="h-full w-full object-cover transition duration-300 group-hover:scale-105" />
                  ))}
                </span>
                <span className={`block h-10 overflow-hidden px-2 py-1.5 text-[11px] font-semibold leading-tight ${isSelected ? 'text-primary' : 'text-brandText-secondary'}`}>
                  {subType}
                </span>
              </button>
            );
          })}
        </div>}
      </header>
      <div className="grid items-start gap-5 lg:grid-cols-[250px_1fr]">
        <aside className="search-filter-control rounded-2xl border border-border bg-white p-4 shadow-card">
          <div className="mb-4 flex items-center justify-between"><h2 className="flex items-center gap-2 text-sm font-extrabold"><SlidersHorizontal className="h-4 w-4 text-primary" /> Filters</h2><button onClick={() => setParams({ city: filters.city })} className="text-xs font-bold text-primary">Reset</button></div>
          <div className="space-y-4">
            <label className="block text-xs font-bold text-brandText-secondary">City<select value={filters.city} onChange={(event) => update('city', event.target.value)} className="search-filter-control mt-1.5 w-full rounded-lg border border-border bg-white px-3 py-2 text-sm font-normal text-brandText">{EVENT_ORGANISER_CITIES.map((city) => <option key={city}>{city}</option>)}</select></label>
            <label className="block text-xs font-bold text-brandText-secondary">Area / neighborhood<input type="text" value={filters.area} placeholder="Any area" onChange={(event) => update('area', event.target.value)} className="search-filter-control mt-1.5 w-full rounded-lg border border-border px-3 py-2 text-sm font-normal text-brandText outline-none focus:border-primary" /></label>
            <label className="block text-xs font-bold text-brandText-secondary">Minimum guest capacity<input type="number" min="0" value={filters.minCapacity} placeholder="e.g. 100" onChange={(event) => update('minCapacity', event.target.value)} className="search-filter-control mt-1.5 w-full rounded-lg border border-border px-3 py-2 text-sm font-normal text-brandText outline-none focus:border-primary" /></label>
            <div className="grid grid-cols-2 gap-2"><label className="block text-xs font-bold text-brandText-secondary">Min budget (₹)<input type="number" min="0" value={filters.minBudget} placeholder="No min" onChange={(event) => update('minBudget', event.target.value)} className="search-filter-control mt-1.5 w-full rounded-lg border border-border px-3 py-2 text-sm font-normal text-brandText outline-none focus:border-primary" /></label><label className="block text-xs font-bold text-brandText-secondary">Max budget (₹)<input type="number" min="0" value={filters.maxBudget} placeholder="No max" onChange={(event) => update('maxBudget', event.target.value)} className="search-filter-control mt-1.5 w-full rounded-lg border border-border px-3 py-2 text-sm font-normal text-brandText outline-none focus:border-primary" /></label></div>
            <label className="block text-xs font-bold text-brandText-secondary">Venue type<select value={filters.type} onChange={(event) => update('type', event.target.value)} className="search-filter-control mt-1.5 w-full rounded-lg border border-border bg-white px-3 py-2 text-sm font-normal text-brandText"><option value="">Indoor or outdoor</option><option value="indoor">Indoor</option><option value="outdoor">Outdoor</option></select></label>
            <label className="block text-xs font-bold text-brandText-secondary">Air conditioning<select value={filters.ac} onChange={(event) => update('ac', event.target.value)} className="search-filter-control mt-1.5 w-full rounded-lg border border-border bg-white px-3 py-2 text-sm font-normal text-brandText"><option value="">Any</option><option value="true">AC</option><option value="false">Non-AC</option></select></label>
            <label className="block text-xs font-bold text-brandText-secondary">Parking<select value={filters.parking} onChange={(event) => update('parking', event.target.value)} className="search-filter-control mt-1.5 w-full rounded-lg border border-border bg-white px-3 py-2 text-sm font-normal text-brandText"><option value="">Any</option><option value="true">Available</option><option value="false">Not available</option></select></label>
            <label className="block text-xs font-bold text-brandText-secondary">Catering<select value={filters.catering} onChange={(event) => update('catering', event.target.value)} className="search-filter-control mt-1.5 w-full rounded-lg border border-border bg-white px-3 py-2 text-sm font-normal text-brandText"><option value="">Any</option><option value="in-house">In-house</option><option value="outside">Outside catering</option></select></label>
            <label className="block text-xs font-bold text-brandText-secondary">Decoration<select value={filters.decoration} onChange={(event) => update('decoration', event.target.value)} className="search-filter-control mt-1.5 w-full rounded-lg border border-border bg-white px-3 py-2 text-sm font-normal text-brandText"><option value="">Any</option><option value="true">Available</option><option value="false">Not available</option></select></label>
            <label className="block text-xs font-bold text-brandText-secondary">Minimum rating<select value={filters.minRating} onChange={(event) => update('minRating', event.target.value)} className="search-filter-control mt-1.5 w-full rounded-lg border border-border bg-white px-3 py-2 text-sm font-normal text-brandText"><option value="">Any rating</option><option value="4.5">4.5+</option><option value="4">4.0+</option><option value="3.5">3.5+</option></select></label>
          </div>
        </aside>
        <section>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-brandText-secondary"><strong className="text-brandText">{results.length}</strong> venues for {params.get('subType') || category.shortName}</p>
            <label className="flex items-center gap-2 text-xs font-semibold text-brandText-secondary">Sort by<select value={filters.sort} onChange={(event) => update('sort', event.target.value)} className="search-filter-control rounded-lg border border-border bg-white px-3 py-2 text-xs font-bold text-brandText"><option value="popular">Popularity</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option><option value="rating">Rating</option></select></label>
          </div>
          {results.length ? <div className="grid gap-5 sm:grid-cols-2 2xl:grid-cols-3">{results.map((venue) => <VenueCard key={venue.id} venue={venue} />)}</div> : <div className="rounded-2xl border border-dashed border-border bg-white p-10 text-center"><h2 className="font-bold">No venues match these filters</h2><p className="mt-2 text-sm text-brandText-secondary">Try another area, category or budget.</p><button onClick={() => setParams({ city: filters.city })} className="mt-4 text-sm font-bold text-primary">Clear filters</button></div>}
        </section>
      </div>
    </div>
  );
}
