import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CalendarDays, CheckCircle2, ChevronLeft, ChevronRight, Clock3, Users } from 'lucide-react';
import {
  EVENT_ORGANISER_ADD_ONS,
  EVENT_ORGANISER_HIDDEN_CATEGORY_SLUGS,
  EVENT_ORGANISER_TIME_SLOTS
} from '../../data/eventOrganiser';
import { useAppStore } from '../../store/appStore';
import { useEventOrganiserStore } from '../../store/eventOrganiserStore';
import { eventOrganiserApi, getEventOrganiserPrice } from '../../services/eventOrganiserService';

const money = (amount) => `₹${Number(amount).toLocaleString('en-IN')}`;
const dateKey = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const hiddenCategorySlugs = new Set(EVENT_ORGANISER_HIDDEN_CATEGORY_SLUGS);

function AvailabilityCalendar({ venueId, timeSlot, selectedDate, onSelect }) {
  const [month, setMonth] = useState(() => {
    const today = new Date();
    return new Date(today.getFullYear(), today.getMonth(), 1);
  });
  const [unavailableDates, setUnavailableDates] = useState([]);
  useEffect(() => {
    const from = dateKey(new Date(month.getFullYear(), month.getMonth(), 1));
    const to = dateKey(new Date(month.getFullYear(), month.getMonth() + 1, 0));
    eventOrganiserApi.getAvailability(venueId, from, to, timeSlot)
      .then((result) => setUnavailableDates(result.unavailableDates || []))
      .catch(() => setUnavailableDates([]));
  }, [venueId, month, timeSlot]);
  const firstDay = new Date(month.getFullYear(), month.getMonth(), 1).getDay();
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const todayKey = dateKey(new Date());
  const monthLabel = month.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });

  return (
    <div className="rounded-xl border border-border p-3">
      <div className="mb-3 flex items-center justify-between">
        <button type="button" aria-label="Previous month" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} disabled={month.getFullYear() === new Date().getFullYear() && month.getMonth() === new Date().getMonth()} className="rounded-lg p-1.5 text-brandText-secondary hover:bg-background disabled:opacity-30"><ChevronLeft className="h-4 w-4" /></button>
        <b className="text-sm">{monthLabel}</b>
        <button type="button" aria-label="Next month" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))} className="rounded-lg p-1.5 text-brandText-secondary hover:bg-background"><ChevronRight className="h-4 w-4" /></button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold text-brandText-muted">{['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((day) => <span key={day} className="py-1">{day}</span>)}</div>
      <div className="grid grid-cols-7 gap-1">
        {Array.from({ length: firstDay }, (_, index) => <span key={`blank-${index}`} />)}
        {Array.from({ length: daysInMonth }, (_, index) => {
          const date = new Date(month.getFullYear(), month.getMonth(), index + 1);
          const key = dateKey(date);
          const available = key >= todayKey && !unavailableDates.includes(key);
          return <button key={key} type="button" disabled={!available} onClick={() => onSelect(key)} aria-pressed={selectedDate === key} aria-label={`${key}${available ? ', available' : ', unavailable'}`} title={available ? 'Available' : 'Unavailable'} className={`aspect-square rounded-lg text-xs font-semibold transition ${selectedDate === key ? 'bg-primary text-white' : available ? 'text-brandText hover:bg-primary-50' : 'cursor-not-allowed bg-gray-100 text-gray-300 line-through'}`}>{index + 1}</button>;
        })}
      </div>
      <p className="mt-3 text-[10px] text-brandText-muted">Grey dates are in the past or already booked.</p>
    </div>
  );
}

export function EventOrganiserBookingPage() {
  const { venueSlug } = useParams();
  const { authUser, demoUser, setDemoAuthModalOpen } = useAppStore();
  const { venues, categories, createBooking } = useEventOrganiserStore();
  const venue = venues.find((item) => item.slug === venueSlug);
  const defaultCategorySlug = venue?.categorySlugs.includes('corporate-business')
    ? 'corporate-business'
    : venue?.categorySlugs.includes('social-other-events')
      ? 'social-other-events'
      : venue?.categorySlugs.find((slug) => !hiddenCategorySlugs.has(slug)) || '';
  const [selectedDate, setSelectedDate] = useState('');
  const [timeSlot, setTimeSlot] = useState(EVENT_ORGANISER_TIME_SLOTS[0]);
  const [guestCount, setGuestCount] = useState(Math.min(100, venue?.capacity || 100));
  const [categorySlug, setCategorySlug] = useState(defaultCategorySlug);
  const [subType, setSubType] = useState('');
  const [packageName, setPackageName] = useState('Venue only');
  const [addOnIds, setAddOnIds] = useState([]);
  const [customer, setCustomer] = useState({ name: demoUser.name || '', phone: '', email: demoUser.email || '', specialRequests: '' });
  const [error, setError] = useState('');
  const [confirmed, setConfirmed] = useState(null);
  const venueCategories = categories.filter((item) => !hiddenCategorySlugs.has(item.slug) && venue?.categorySlugs.includes(item.slug));
  const selectedCategory = categories.find((item) => item.slug === categorySlug);
  const selectedPackage = venue?.packages.find((item) => item.name === packageName) || venue?.packages[0];
  const selectedAddOns = EVENT_ORGANISER_ADD_ONS.filter((addOn) => addOnIds.includes(addOn.id));
  const price = useMemo(() => venue ? getEventOrganiserPrice({ ...venue, packages: selectedPackage ? [selectedPackage] : [] }, guestCount, selectedAddOns) : null, [venue, selectedPackage, guestCount, selectedAddOns]);

  if (!venue) return <div className="rounded-2xl bg-white p-10 text-center"><h1 className="text-xl font-bold">Space not found</h1><Link to="/event-organiser" className="mt-3 inline-block text-sm font-bold text-primary">Explore spaces</Link></div>;

  const setField = (field, value) => setCustomer((current) => ({ ...current, [field]: value }));
  const toggleAddOn = (id) => setAddOnIds((current) => current.includes(id) ? current.filter((value) => value !== id) : [...current, id]);
  const submit = async (event) => {
    event.preventDefault();
    setError('');
    if (!selectedDate) return setError('Choose an available event date to continue.');
    if (Number(guestCount) > venue.capacity) return setError(`This space can host up to ${venue.capacity.toLocaleString('en-IN')} people.`);
    try {
      const availability = await eventOrganiserApi.getAvailability(venue.id, selectedDate, selectedDate, timeSlot);
      if (availability.available === false || availability.unavailableDates?.includes(selectedDate)) {
        setError('This date and time slot are no longer available. Please choose another.');
        return;
      }
      const customerPhone = customer.phone || authUser?.mobileNumber || demoUser.mobileNumber || '9876543219';
      const customerName = customer.name || authUser?.fullName || demoUser.name || 'Veera';
      const customerEmail = customer.email || authUser?.email || demoUser.email || 'veera@example.com';

      const booking = await createBooking({
        venueId: venue.id,
        categorySlug,
        subType,
        eventDate: selectedDate,
        timeSlot,
        guestCount: Number(guestCount),
        customer: {
          ...customer,
          name: customerName,
          email: customerEmail,
          phone: customerPhone
        },
        packageName: selectedPackage.name,
        addOnIds
      });
      setConfirmed(booking);
    } catch (submitError) {
      if (submitError.status === 401 || (submitError.message && submitError.message.toLowerCase().includes('sign in'))) {
        setDemoAuthModalOpen(true);
      }
      setError(submitError.message || 'Unable to submit your booking request. Please retry.');
    }
  };

  if (confirmed) {
    return <section className="mx-auto max-w-2xl rounded-3xl border border-emerald-200 bg-white p-6 text-center shadow-card sm:p-10">
      <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600"><CheckCircle2 className="h-9 w-9" /></span>
      <p className="mt-5 text-xs font-bold uppercase tracking-widest text-emerald-700">Booking request received</p>
      <h1 className="mt-2 text-3xl font-black">Your booking is in motion!</h1>
      <p className="mt-3 text-sm text-brandText-secondary">We sent your request for <b>{venue.name}</b> to the venue team. Booking status: <b>Pending</b>.</p>
      <div className="my-6 rounded-2xl bg-background p-5"><p className="text-xs text-brandText-secondary">Your space booking ID</p><p className="mt-1 text-xl font-black text-primary">{confirmed.id}</p><p className="mt-2 text-xs text-brandText-secondary">{confirmed.eventDate} · {confirmed.timeSlot} · {confirmed.guestCount} people</p><p className="mt-2 font-bold">{money(confirmed.price?.total ?? confirmed.quote?.total)}</p><p className="mt-2 text-xs text-brandText-secondary">Payment is available after the venue team approves your request.</p></div>
      <div className="flex flex-wrap justify-center gap-3"><Link to="/event-organiser/my-bookings" className="rounded-xl bg-primary px-5 py-3 text-sm font-bold text-white">View my bookings</Link><Link to="/event-organiser" className="rounded-xl border border-border px-5 py-3 text-sm font-bold">Back to Spaces</Link></div>
    </section>;
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-16">
      <Link to={`/event-organiser/venues/${venue.slug}`} className="inline-flex items-center gap-1 text-xs font-bold text-brandText-secondary hover:text-primary"><ArrowLeft className="h-4 w-4" /> Back to {venue.name}</Link>
      <header><p className="text-xs font-bold uppercase tracking-widest text-primary">Spaces · Booking</p><h1 className="mt-1 text-2xl font-black">Book {venue.name}</h1><p className="mt-2 text-sm text-brandText-secondary">Choose a date, share your plans and send a booking request.</p></header>
      <form onSubmit={submit} className="grid items-start gap-5 lg:grid-cols-[1fr_350px]">
        <div className="space-y-5">
          <section className="rounded-2xl border border-border bg-white p-5 sm:p-6">
            <h2 className="flex items-center gap-2 text-base font-extrabold"><CalendarDays className="h-5 w-5 text-primary" /> Booking details</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="text-xs font-bold text-brandText-secondary">Space category<select required value={categorySlug} onChange={(event) => { setCategorySlug(event.target.value); setSubType(''); }} className="mt-1.5 w-full rounded-lg border border-border bg-white px-3 py-2.5 text-sm font-normal text-brandText">{venueCategories.map((item) => <option key={item.slug} value={item.slug}>{item.name}</option>)}</select></label>
              <label className="text-xs font-bold text-brandText-secondary">{selectedCategory?.subTypes?.length ? 'Event type' : 'Booking details'}{selectedCategory?.subTypes?.length ? <select required value={subType} onChange={(event) => setSubType(event.target.value)} className="mt-1.5 w-full rounded-lg border border-border bg-white px-3 py-2.5 text-sm font-normal text-brandText"><option value="">Select an event type</option>{selectedCategory.subTypes.map((item) => <option key={item} value={item}>{item}</option>)}</select> : <input required value={subType} onChange={(event) => setSubType(event.target.value)} placeholder="e.g. celebration or group visit" className="mt-1.5 w-full rounded-lg border border-border px-3 py-2.5 text-sm font-normal text-brandText" />}</label>
              <label className="text-xs font-bold text-brandText-secondary">Time slot<select value={timeSlot} onChange={(event) => setTimeSlot(event.target.value)} className="mt-1.5 w-full rounded-lg border border-border bg-white px-3 py-2.5 text-sm font-normal text-brandText">{EVENT_ORGANISER_TIME_SLOTS.map((slot) => <option key={slot}>{slot}</option>)}</select></label>
              <label className="text-xs font-bold text-brandText-secondary"><span className="flex items-center gap-1"><Users className="h-3.5 w-3.5" /> Group size</span><input type="number" min="1" max={venue.capacity} required value={guestCount} onChange={(event) => setGuestCount(event.target.value)} className="mt-1.5 w-full rounded-lg border border-border px-3 py-2.5 text-sm font-normal text-brandText" /></label>
            </div>
            <div className="mt-5"><p className="mb-2 text-xs font-bold text-brandText-secondary">Select an available date</p><AvailabilityCalendar venueId={venue.id} timeSlot={timeSlot} selectedDate={selectedDate} onSelect={setSelectedDate} /></div>
          </section>
          <section className="rounded-2xl border border-border bg-white p-5 sm:p-6">
            <h2 className="text-base font-extrabold">Your contact details</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="text-xs font-bold text-brandText-secondary">Full name<input required autoComplete="name" value={customer.name} onChange={(event) => setField('name', event.target.value)} className="mt-1.5 w-full rounded-lg border border-border px-3 py-2.5 text-sm font-normal text-brandText" /></label>
              <label className="text-xs font-bold text-brandText-secondary">Phone number<input required type="tel" pattern="[+]?[0-9]{8,15}" autoComplete="tel" value={customer.phone} onChange={(event) => setField('phone', event.target.value)} className="mt-1.5 w-full rounded-lg border border-border px-3 py-2.5 text-sm font-normal text-brandText" /></label>
              <label className="text-xs font-bold text-brandText-secondary sm:col-span-2">Email address<input required type="email" autoComplete="email" value={customer.email} onChange={(event) => setField('email', event.target.value)} className="mt-1.5 w-full rounded-lg border border-border px-3 py-2.5 text-sm font-normal text-brandText" /></label>
              <label className="text-xs font-bold text-brandText-secondary sm:col-span-2">Special requests<textarea rows="3" value={customer.specialRequests} onChange={(event) => setField('specialRequests', event.target.value)} placeholder="Share any preferences or questions for the venue" className="mt-1.5 w-full rounded-lg border border-border px-3 py-2.5 text-sm font-normal text-brandText" /></label>
            </div>
          </section>
          <section className="rounded-2xl border border-border bg-white p-5 sm:p-6">
            <h2 className="text-base font-extrabold">Choose a package</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">{venue.packages.map((pkg) => <label key={pkg.name} className={`cursor-pointer rounded-xl border p-4 ${packageName === pkg.name ? 'border-primary bg-primary-50' : 'border-border'}`}><span className="flex items-center justify-between text-sm font-bold">{pkg.name}<input type="radio" name="package" checked={packageName === pkg.name} onChange={() => setPackageName(pkg.name)} /></span><span className="mt-2 block text-lg font-black">{money(pkg.price)}</span><span className="mt-1 block text-xs leading-5 text-brandText-secondary">{pkg.detail}</span></label>)}</div>
          </section>
          <section className="rounded-2xl border border-border bg-white p-5 sm:p-6">
            <h2 className="flex items-center gap-2 text-base font-extrabold"><Clock3 className="h-5 w-5 text-primary" /> Optional add-ons</h2>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">{EVENT_ORGANISER_ADD_ONS.map((addOn) => <label key={addOn.id} className="flex cursor-pointer items-start gap-3 rounded-xl border border-border-light p-3"><input type="checkbox" checked={addOnIds.includes(addOn.id)} onChange={() => toggleAddOn(addOn.id)} className="mt-1 accent-primary" /><span className="flex-1"><b className="block text-xs">{addOn.name}</b><small className="mt-1 block text-[11px] text-brandText-secondary">{addOn.description}</small></span><b className="text-xs">{money(addOn.price)}</b></label>)}</div>
          </section>
        </div>
        <aside className="space-y-4 lg:sticky lg:top-28">
          <section className="rounded-2xl border border-border bg-white p-5 shadow-card">
            <div className="flex items-center gap-3"><img src={venue.image} alt="" className="h-16 w-20 rounded-lg object-cover" /><div><h2 className="text-sm font-extrabold">{venue.name}</h2><p className="text-xs text-brandText-secondary">{venue.area}, {venue.city}</p></div></div>
            <div className="mt-5 space-y-3 border-t border-border-light pt-4 text-xs"><div className="flex justify-between"><span>Selected package</span><b>{money(price?.venuePrice || 0)}</b></div><div className="flex justify-between"><span>Add-ons</span><b>{money(price?.extrasPrice || 0)}</b></div><div className="flex justify-between"><span>Service fee</span><b>{money(price?.serviceFee || 0)}</b></div><div className="flex justify-between border-t border-border-light pt-3 text-sm"><b>Estimated total</b><b>{money(price?.total || 0)}</b></div><p className="text-[10px] leading-4 text-brandText-muted">This is a demo booking request. Final pricing is confirmed by the venue.</p></div>
            {error && <p role="alert" className="mt-3 rounded-lg bg-rose-50 p-2.5 text-xs font-semibold text-rose-700">{error}</p>}
            <button type="submit" className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-bold text-white hover:bg-primary-hover">Request booking <ArrowRight className="h-4 w-4" /></button>
          </section>
        </aside>
      </form>
    </div>
  );
}
