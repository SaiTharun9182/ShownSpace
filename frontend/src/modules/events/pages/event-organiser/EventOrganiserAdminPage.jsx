import React, { useEffect, useState } from 'react';
import { CalendarDays, Plus, Trash2 } from 'lucide-react';
import { useAppStore } from '../../store/appStore';
import { EVENT_ORGANISER_CATEGORIES, EVENT_ORGANISER_VENUES } from '../../data/eventOrganiser';
import { useEventOrganiserStore } from '../../store/eventOrganiserStore';

const tabs = ['Categories & sub-types', 'Venues & pricing', 'Availability', 'Bookings', 'Enquiries'];
const slugify = (value) => value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export function EventOrganiserAdminPage() {
  const { authUser, setDemoAuthModalOpen } = useAppStore();
  const { categories, venues, bookings, enquiries, addCategory, updateCategory, removeCategory, addVenue, updateVenue, removeVenue, updateBooking, updateEnquiry, loadAdminData } = useEventOrganiserStore();
  const [tab, setTab] = useState(tabs[0]);
  const [newCategory, setNewCategory] = useState('');
  const [newSubTypes, setNewSubTypes] = useState({});
  const [newVenue, setNewVenue] = useState({ name: '', area: '', capacity: '200', price: '50000', categorySlug: categories[0]?.slug || '' });
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (authUser?.token) loadAdminData().catch((err) => setError(err.message || 'Unable to load organizer data.'));
  }, [authUser?.token, loadAdminData]);

  const createCategory = (event) => {
    event.preventDefault();
    const name = newCategory.trim();
    if (!name) return;
    const slug = slugify(name);
    if (categories.some((item) => item.slug === slug)) return setNotice('A category with this name already exists.');
    addCategory({ id: `custom-${Date.now()}`, slug, name, shortName: name, icon: 'Sparkles', image: EVENT_ORGANISER_CATEGORIES[0].image, description: `${name} venue options`, subTypes: [] })
      .then(() => { setNewCategory(''); setNotice('Category added.'); })
      .catch((err) => setError(err.message || 'Unable to add category.'));
  };
  const addSubType = (category) => {
    const name = (newSubTypes[category.id] || '').trim();
    if (!name) return;
    if (category.subTypes.includes(name)) return setNotice('That sub-type already exists.');
    updateCategory(category.id, { subTypes: [...category.subTypes, name] })
      .then(() => { setNewSubTypes((current) => ({ ...current, [category.id]: '' })); setNotice('Sub-type added.'); })
      .catch((err) => setError(err.message || 'Unable to update category.'));
  };
  const createVenue = (event) => {
    event.preventDefault();
    const name = newVenue.name.trim();
    const area = newVenue.area.trim();
    if (!name || !area || !newVenue.categorySlug) return;
    const slug = slugify(name);
    if (venues.some((item) => item.slug === slug)) return setNotice('A venue with this name already exists.');
    const seed = EVENT_ORGANISER_VENUES[0];
    addVenue({
      ...seed,
      id: slug,
      slug,
      name,
      area,
      address: `${area}, Hyderabad, Telangana`,
      categorySlugs: [newVenue.categorySlug],
      capacity: Number(newVenue.capacity),
      startingPrice: Number(newVenue.price),
      packages: [{ name: 'Venue only', price: Number(newVenue.price), detail: 'Venue access with standard seating and event support.' }],
      popularity: 50
    }).then(() => { setNewVenue((current) => ({ ...current, name: '', area: '' })); setNotice('Venue added.'); })
      .catch((err) => setError(err.message || 'Unable to add venue.'));
  };

  if (!authUser?.token) return <section className="mx-auto max-w-2xl rounded-3xl border border-border bg-white p-8 text-center shadow-card"><h1 className="text-2xl font-black">Organizer access required</h1><p className="mt-2 text-sm text-brandText-secondary">Sign in with an organizer or admin account to manage venue data.</p><button onClick={() => setDemoAuthModalOpen(true)} className="mt-5 rounded-xl bg-primary px-5 py-3 text-sm font-bold text-white">Sign in</button></section>;
  if (String(authUser.role || '').toUpperCase() !== 'ADMIN') return <section className="mx-auto max-w-2xl rounded-3xl border border-border bg-white p-8 text-center shadow-card"><h1 className="text-2xl font-black">Not authorized</h1><p className="mt-2 text-sm text-brandText-secondary">This administration page is available to administrators.</p></section>;

  return (
    <div className="space-y-6 pb-16">
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-white p-5 shadow-card sm:p-7">
        <div><p className="text-xs font-bold uppercase tracking-widest text-primary">Event Organiser · Management</p><h1 className="mt-1 text-2xl font-black">Manage venues and bookings</h1><p className="mt-2 text-sm text-brandText-secondary">Changes are saved to the Tendy & Trendy Tickets backend.</p></div>
        <button type="button" onClick={() => loadAdminData().then(() => setNotice('Organizer data refreshed.')).catch((err) => setError(err.message))} className="rounded-lg border border-border px-3 py-2 text-xs font-bold text-brandText-secondary hover:border-primary">Refresh data</button>
      </header>
      {notice && <p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm font-semibold text-emerald-800">{notice}</p>}
      {error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm font-semibold text-rose-800">{error}</p>}
      <nav className="flex gap-2 overflow-x-auto rounded-2xl border border-border bg-white p-2">{tabs.map((item) => <button key={item} onClick={() => setTab(item)} className={`shrink-0 rounded-xl px-4 py-2.5 text-xs font-bold ${tab === item ? 'bg-primary text-white' : 'text-brandText-secondary hover:bg-background'}`}>{item}</button>)}</nav>

      {tab === 'Categories & sub-types' && <section className="space-y-4">
        <form onSubmit={createCategory} className="flex flex-wrap gap-2 rounded-2xl border border-border bg-white p-4"><input value={newCategory} onChange={(event) => setNewCategory(event.target.value)} placeholder="New event category name" className="min-w-[220px] flex-1 rounded-lg border border-border px-3 py-2 text-sm" required /><button className="flex items-center gap-1 rounded-lg bg-primary px-4 py-2 text-xs font-bold text-white"><Plus className="h-4 w-4" /> Add category</button></form>
        {categories.map((category) => <article key={category.id} className="rounded-2xl border border-border bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3"><input aria-label="Category name" defaultValue={category.name} onBlur={(event) => { const name = event.target.value.trim(); if (name && name !== category.name) updateCategory(category.id, { name, shortName: name }).then(() => setNotice('Category saved.')).catch((err) => setError(err.message)); }} className="min-w-[200px] flex-1 rounded-lg border border-border px-3 py-2 text-sm font-extrabold" /><button type="button" onClick={() => { if (window.confirm(`Remove ${category.name}?`)) removeCategory(category.id).then(() => setNotice('Category removed.')).catch((err) => setError(err.message)); }} className="flex items-center gap-1 rounded-lg px-3 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50"><Trash2 className="h-4 w-4" /> Remove category</button></div>
          <div className="mt-4 flex flex-wrap gap-2">{category.subTypes.map((subType) => <span key={subType} className="inline-flex items-center gap-1 rounded-full bg-background px-3 py-1.5 text-xs">{subType}<button type="button" onClick={() => updateCategory(category.id, { subTypes: category.subTypes.filter((value) => value !== subType) }).catch((err) => setError(err.message))} className="ml-1 font-bold text-brandText-muted hover:text-rose-600" aria-label={`Remove ${subType}`}>×</button></span>)}</div>
          <div className="mt-3 flex gap-2"><input value={newSubTypes[category.id] || ''} onChange={(event) => setNewSubTypes((current) => ({ ...current, [category.id]: event.target.value }))} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); addSubType(category); } }} placeholder="Add event sub-type" className="min-w-[200px] flex-1 rounded-lg border border-border px-3 py-2 text-xs" /><button type="button" onClick={() => addSubType(category)} className="rounded-lg border border-border px-3 py-2 text-xs font-bold hover:border-primary">Add sub-type</button></div>
        </article>)}
      </section>}

      {tab === 'Venues & pricing' && <section className="space-y-4">
        <form onSubmit={createVenue} className="grid gap-2 rounded-2xl border border-border bg-white p-4 sm:grid-cols-2 lg:grid-cols-5">
          <input required value={newVenue.name} onChange={(event) => setNewVenue({ ...newVenue, name: event.target.value })} placeholder="Venue name" className="rounded-lg border border-border px-3 py-2 text-xs" />
          <input required value={newVenue.area} onChange={(event) => setNewVenue({ ...newVenue, area: event.target.value })} placeholder="Area" className="rounded-lg border border-border px-3 py-2 text-xs" />
          <input required min="1" type="number" value={newVenue.capacity} onChange={(event) => setNewVenue({ ...newVenue, capacity: event.target.value })} aria-label="Capacity" placeholder="Capacity" className="rounded-lg border border-border px-3 py-2 text-xs" />
          <input required min="0" type="number" value={newVenue.price} onChange={(event) => setNewVenue({ ...newVenue, price: event.target.value })} aria-label="Starting price" placeholder="Starting price" className="rounded-lg border border-border px-3 py-2 text-xs" />
          <div className="flex gap-2"><select value={newVenue.categorySlug} onChange={(event) => setNewVenue({ ...newVenue, categorySlug: event.target.value })} aria-label="Venue category" className="min-w-0 flex-1 rounded-lg border border-border bg-white px-2 text-xs">{categories.map((category) => <option key={category.slug} value={category.slug}>{category.shortName}</option>)}</select><button className="flex shrink-0 items-center gap-1 rounded-lg bg-primary px-3 py-2 text-xs font-bold text-white"><Plus className="h-4 w-4" />Add</button></div>
        </form>
        {venues.map((venue) => <article key={venue.id} className="grid gap-3 rounded-2xl border border-border bg-white p-4 sm:grid-cols-[1fr_150px_150px_auto] sm:items-center"><div><b className="text-sm">{venue.name}</b><p className="text-xs text-brandText-secondary">{venue.area} · {venue.city} · capacity {venue.capacity}</p></div><label className="text-[10px] font-bold text-brandText-secondary">Starting price<input type="number" min="0" defaultValue={venue.startingPrice} onBlur={(event) => { const amount = Number(event.target.value); updateVenue(venue.id, { startingPrice: amount, packages: venue.packages.map((pkg, index) => index === 0 ? { ...pkg, price: amount } : pkg) }).catch((err) => setError(err.message)); }} className="mt-1 w-full rounded-lg border border-border px-2 py-1.5 text-xs text-brandText" /></label><label className="text-[10px] font-bold text-brandText-secondary">Venue type<select value={venue.type} onChange={(event) => updateVenue(venue.id, { type: event.target.value }).catch((err) => setError(err.message))} className="mt-1 w-full rounded-lg border border-border bg-white px-2 py-1.5 text-xs text-brandText"><option value="indoor">Indoor</option><option value="outdoor">Outdoor</option></select></label><button type="button" onClick={() => { if (window.confirm(`Remove ${venue.name}?`)) removeVenue(venue.id).catch((err) => setError(err.message)); }} className="rounded-lg p-2 text-rose-600 hover:bg-rose-50" aria-label={`Remove ${venue.name}`}><Trash2 className="h-4 w-4" /></button></article>)}
      </section>}

      {tab === 'Availability' && <section className="rounded-2xl border border-border bg-white p-5"><h2 className="flex items-center gap-2 text-lg font-extrabold"><CalendarDays className="h-5 w-5 text-primary" />Venue availability calendar</h2><p className="mt-1 text-xs text-brandText-secondary">Dates on pending or approved bookings are blocked for new requests.</p><div className="mt-4 overflow-x-auto"><table className="w-full min-w-[700px] text-left text-xs"><thead className="bg-background text-brandText-secondary"><tr>{['Date', 'Venue', 'Event', 'Time slot', 'Booking status'].map((head) => <th key={head} className="p-3 font-bold">{head}</th>)}</tr></thead><tbody>{bookings.filter((booking) => !['Cancelled', 'Rejected'].includes(booking.status)).sort((a, b) => a.eventDate.localeCompare(b.eventDate)).map((booking) => <tr key={booking.id} className="border-t border-border-light"><td className="p-3 font-bold">{booking.eventDate}</td><td className="p-3">{booking.venueName}</td><td className="p-3">{booking.categoryName} · {booking.subType}</td><td className="p-3">{booking.timeSlot}</td><td className="p-3">{booking.status}</td></tr>)}</tbody></table>{!bookings.length && <p className="py-8 text-center text-sm text-brandText-secondary">No booked dates yet.</p>}</div></section>}

      {tab === 'Bookings' && <section className="space-y-3">{bookings.map((booking) => <article key={booking.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-white p-4"><div><b className="text-sm">{booking.venueName} · {booking.id}</b><p className="mt-1 text-xs text-brandText-secondary">{booking.eventDate} · {booking.customer?.name} · {booking.guestCount} guests · ₹{(booking.price?.total ?? booking.quote?.total ?? 0).toLocaleString('en-IN')}</p></div><select aria-label={`Update status for ${booking.id}`} value={booking.status} onChange={(event) => updateBooking(booking.id, { status: event.target.value }).then(() => setNotice('Booking status updated.')).catch((err) => setError(err.message))} className="rounded-lg border border-border bg-white px-3 py-2 text-xs font-bold"><option>Pending</option><option>Approved</option><option>Rejected</option><option>Completed</option><option>Cancelled</option></select></article>)}{!bookings.length && <p className="rounded-xl bg-white p-8 text-center text-sm text-brandText-secondary">New booking requests will appear here.</p>}</section>}

      {tab === 'Enquiries' && <section className="space-y-3">{enquiries.map((enquiry) => <article key={enquiry.id} className="grid gap-3 rounded-2xl border border-border bg-white p-4 sm:grid-cols-[1fr_auto] sm:items-center"><div><b className="text-sm">{enquiry.venueName} · {enquiry.name}</b><p className="mt-1 text-xs text-brandText-secondary">{enquiry.email} · {enquiry.phone} {enquiry.eventDate ? `· ${enquiry.eventDate}` : ''}</p><p className="mt-2 text-xs">{enquiry.message || 'No additional message.'}</p></div><select aria-label={`Update enquiry ${enquiry.id}`} value={enquiry.status} onChange={(event) => updateEnquiry(enquiry.id, { status: event.target.value }).catch((err) => setError(err.message))} className="rounded-lg border border-border bg-white px-3 py-2 text-xs font-bold"><option>New</option><option>Contacted</option><option>Closed</option></select></article>)}{!enquiries.length && <p className="rounded-xl bg-white p-8 text-center text-sm text-brandText-secondary">No venue enquiries yet.</p>}</section>}
    </div>
  );
}
