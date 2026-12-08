import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2, MapPin, MessageCircle, Star, Users } from 'lucide-react';
import { EVENT_ORGANISER_HIDDEN_CATEGORY_SLUGS } from '../../data/eventOrganiser';
import { useEventOrganiserStore } from '../../store/eventOrganiserStore';
import { VenueCard } from '../../components/event-organiser/VenueCard';

export function EventOrganiserVenuePage() {
  const { venueSlug } = useParams();
  const { venues, categories, createEnquiry } = useEventOrganiserStore();
  const venue = venues.find((item) => item.slug === venueSlug);
  const [activeImage, setActiveImage] = useState(0);
  const [enquiryOpen, setEnquiryOpen] = useState(false);
  const [enquirySent, setEnquirySent] = useState(false);
  const [enquiryError, setEnquiryError] = useState('');

  if (!venue) return <div className="rounded-2xl bg-white p-10 text-center"><h1 className="text-xl font-bold">Venue not found</h1><Link to="/event-organiser" className="mt-3 inline-block text-sm font-bold text-primary">Explore spaces</Link></div>;

  const similar = venues.filter((item) => item.id !== venue.id && item.categorySlugs.some((slug) => venue.categorySlugs.includes(slug))).slice(0, 3);
  const hiddenCategories = new Set(EVENT_ORGANISER_HIDDEN_CATEGORY_SLUGS);
  const categoryNames = categories
    .filter((item) => !hiddenCategories.has(item.slug) && venue.categorySlugs.includes(item.slug))
    .map((item) => item.shortName);
  const submitEnquiry = async (event) => {
    event.preventDefault();
    setEnquiryError('');
    const formData = new FormData(event.currentTarget);
    try {
      await createEnquiry({
        venueId: venue.id,
        venueName: venue.name,
        name: formData.get('name'),
        phone: formData.get('phone'),
        email: formData.get('email'),
        eventDate: formData.get('eventDate'),
        message: formData.get('message')
      });
      setEnquirySent(true);
      setEnquiryOpen(false);
    } catch (error) {
      setEnquiryError(error.message || 'Unable to send your enquiry. Please try again.');
    }
  };

  return (
    <div className="space-y-7 pb-16">
      <Link to="/event-organiser" className="inline-flex items-center gap-1 text-xs font-bold text-brandText-secondary hover:text-primary"><ArrowLeft className="h-4 w-4" /> Spaces</Link>
      <section className="overflow-hidden rounded-3xl bg-white shadow-card">
        <div className="relative h-64 bg-slate-900 sm:h-[430px]">
          <img src={venue.gallery[activeImage]} alt={`${venue.name} space`} className="h-full w-full object-cover" />
          <div className="absolute inset-x-0 bottom-0 flex gap-2 overflow-x-auto bg-gradient-to-t from-black/60 p-4 pt-12">
            {venue.gallery.map((image, index) => <button key={image} type="button" onClick={() => setActiveImage(index)} aria-label={`View venue photo ${index + 1}`} className={`h-14 w-20 shrink-0 overflow-hidden rounded-lg border-2 ${activeImage === index ? 'border-white' : 'border-white/30'}`}><img src={image} alt="" className="h-full w-full object-cover" /></button>)}
          </div>
        </div>
        <div className="grid gap-6 p-5 sm:p-7 lg:grid-cols-[1fr_auto]">
          <div>
            <div className="flex flex-wrap gap-2">{categoryNames.map((name) => <span key={name} className="rounded-full bg-primary-50 px-3 py-1 text-[11px] font-bold text-primary">{name}</span>)}</div>
            <h1 className="mt-3 text-2xl font-black text-brandText sm:text-3xl">{venue.name}</h1>
            <p className="mt-2 flex items-center gap-1.5 text-sm text-brandText-secondary"><MapPin className="h-4 w-4 text-primary" /> {venue.address}</p>
            <div className="mt-4 flex flex-wrap gap-4 text-xs text-brandText-secondary"><span className="inline-flex items-center gap-1"><Star className="h-4 w-4 fill-amber-400 text-amber-400" /> <b className="text-brandText">{venue.rating}</b> ({venue.reviewCount} reviews)</span><span className="inline-flex items-center gap-1"><Users className="h-4 w-4" /> Up to {venue.capacity.toLocaleString('en-IN')} people</span><span>{venue.spaceType || venue.type} · {venue.ac ? 'AC' : 'Non-AC'}</span></div>
          </div>
          <div className="min-w-[220px] rounded-2xl bg-background p-4">
            <p className="text-xs text-brandText-secondary">Starting package</p><p className="mt-1 text-2xl font-black text-brandText">₹{venue.startingPrice.toLocaleString('en-IN')}</p><p className="text-[11px] text-brandText-muted">Venue price · final quote may vary</p>
            <Link to={`/event-organiser/book/${venue.slug}`} className="mt-4 flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-bold text-white hover:bg-primary-hover">Check Availability <ArrowRight className="h-4 w-4" /></Link>
            <button type="button" onClick={() => setEnquiryOpen(!enquiryOpen)} className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl border border-border bg-white px-4 py-2.5 text-xs font-bold text-brandText hover:border-primary"><MessageCircle className="h-4 w-4" /> Send an enquiry</button>
            {enquirySent && <p className="mt-2 text-center text-xs font-bold text-emerald-700">Enquiry received. The venue team will follow up.</p>}
            {enquiryError && <p role="alert" className="mt-2 text-center text-xs font-bold text-rose-700">{enquiryError}</p>}
          </div>
        </div>
        {enquiryOpen && <form onSubmit={submitEnquiry} className="grid gap-3 border-t border-border-light bg-background-subtle p-5 sm:grid-cols-2 sm:p-7">
          <h2 className="sm:col-span-2 text-base font-extrabold">Enquire about {venue.name}</h2>
          <input required name="name" placeholder="Your name" className="rounded-lg border border-border px-3 py-2.5 text-sm" />
          <input required name="phone" type="tel" placeholder="Phone number" className="rounded-lg border border-border px-3 py-2.5 text-sm" />
          <input required name="email" type="email" placeholder="Email address" className="rounded-lg border border-border px-3 py-2.5 text-sm" />
          <input name="eventDate" type="date" min={new Date().toISOString().slice(0, 10)} className="rounded-lg border border-border px-3 py-2.5 text-sm" aria-label="Preferred event date" />
          <textarea name="message" rows="2" placeholder="Tell us about your event" className="rounded-lg border border-border px-3 py-2.5 text-sm sm:col-span-2" />
          <button className="rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-white sm:col-span-2">Send enquiry</button>
        </form>}
      </section>

      <div className="grid items-start gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-6">
          <section className="rounded-2xl border border-border bg-white p-5 sm:p-6"><h2 className="text-lg font-extrabold">About this venue</h2><p className="mt-3 text-sm leading-6 text-brandText-secondary">{venue.description}</p><h3 className="mt-5 text-sm font-extrabold">Amenities</h3><div className="mt-3 grid gap-2 sm:grid-cols-2">{venue.amenities.map((amenity) => <span key={amenity} className="flex items-center gap-2 text-xs text-brandText-secondary"><CheckCircle2 className="h-4 w-4 text-emerald-600" />{amenity}</span>)}</div></section>
          <section className="rounded-2xl border border-border bg-white p-5 sm:p-6"><h2 className="text-lg font-extrabold">Packages & pricing</h2><div className="mt-4 grid gap-3 sm:grid-cols-3">{venue.packages.map((pkg) => <div key={pkg.name} className="rounded-xl border border-border-light bg-background-subtle p-4"><h3 className="text-sm font-extrabold">{pkg.name}</h3><p className="mt-2 text-lg font-black text-primary">₹{pkg.price.toLocaleString('en-IN')}</p><p className="mt-2 text-xs leading-5 text-brandText-secondary">{pkg.detail}</p></div>)}</div></section>
          <section className="rounded-2xl border border-border bg-white p-5 sm:p-6"><h2 className="text-lg font-extrabold">Guest reviews</h2><div className="mt-4 grid gap-3 sm:grid-cols-2">{venue.reviews.map((review) => <article key={review.name} className="rounded-xl bg-background-subtle p-4"><div className="flex items-center justify-between"><b className="text-sm">{review.name}</b><span className="flex items-center gap-1 text-xs font-bold"><Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />{review.rating}</span></div><p className="mt-2 text-xs leading-5 text-brandText-secondary">{review.text}</p></article>)}</div></section>
        </div>
        <aside className="space-y-5 lg:sticky lg:top-28">
          <section className="overflow-hidden rounded-2xl border border-border bg-white">
            <div className="flex items-center justify-between p-4"><h2 className="text-sm font-extrabold">Location</h2><a href={`https://www.google.com/maps/search/?api=1&query=${venue.latitude},${venue.longitude}`} target="_blank" rel="noreferrer" className="text-xs font-bold text-primary">Open map</a></div>
            <iframe title={`${venue.name} map`} src={`https://www.openstreetmap.org/export/embed.html?bbox=${venue.longitude - 0.02}%2C${venue.latitude - 0.015}%2C${venue.longitude + 0.02}%2C${venue.latitude + 0.015}&layer=mapnik&marker=${venue.latitude}%2C${venue.longitude}`} className="h-56 w-full border-0" loading="lazy" />
            <p className="p-4 pt-2 text-xs text-brandText-secondary">{venue.address}</p>
          </section>
          <section><h2 className="mb-3 text-lg font-extrabold">Similar venues</h2><div className="grid gap-3">{similar.map((item) => <Link key={item.id} to={`/event-organiser/venues/${item.slug}`} className="flex items-center gap-3 rounded-xl border border-border bg-white p-3 hover:border-primary/40"><img src={item.image} alt="" className="h-14 w-16 rounded-lg object-cover" /><div className="min-w-0"><b className="block truncate text-xs">{item.name}</b><span className="text-[11px] text-brandText-secondary">{item.area} · ₹{item.startingPrice.toLocaleString('en-IN')}</span></div></Link>)}</div></section>
        </aside>
      </div>
    </div>
  );
}
