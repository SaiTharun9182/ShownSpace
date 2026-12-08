import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarClock, CalendarDays, MapPin, XCircle, CreditCard, Loader2 } from 'lucide-react';
import { useAppStore } from '../../store/appStore';
import { eventOrganiserApi } from '../../services/eventOrganiserService';
import { useEventOrganiserStore } from '../../store/eventOrganiserStore';

const money = (amount) => `₹${Number(amount || 0).toLocaleString('en-IN')}`;

async function loadRazorpayScript() {
  if (window.Razorpay) return true;
  return new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export function EventOrganiserMyBookingsPage() {
  const { authUser, setDemoAuthModalOpen } = useAppStore();
  const { bookings, loadMyBookings, cancelBooking, rescheduleBooking } = useEventOrganiserStore();
  const [rescheduleDates, setRescheduleDates] = useState({});
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');

  useEffect(() => {
    if (authUser?.token) loadMyBookings().catch((err) => setError(err.message || 'Unable to load bookings.'));
  }, [authUser?.token, loadMyBookings]);

  const sortedBookings = [...bookings].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  const handleCancel = async (booking) => {
    if (!window.confirm(`Cancel your space booking request ${booking.id}?`)) return;
    setBusyId(booking.id); setError(''); setMessage('');
    try {
      await cancelBooking(booking.id);
      setMessage(`Booking ${booking.id} was cancelled.`);
    } catch (err) { setError(err.message || 'Unable to cancel booking.'); }
    finally { setBusyId(''); }
  };

  const handleReschedule = async (booking) => {
    const newDate = rescheduleDates[booking.id];
    if (!newDate) return setError('Choose a new date before rescheduling.');
    setBusyId(booking.id); setError(''); setMessage('');
    try {
      await rescheduleBooking(booking.id, newDate, booking.timeSlot);
      setMessage(`Booking ${booking.id} was rescheduled and returned to venue review.`);
      setRescheduleDates((current) => ({ ...current, [booking.id]: '' }));
    } catch (err) { setError(err.message || 'Unable to reschedule.'); }
    finally { setBusyId(''); }
  };

  const handlePayment = async (booking) => {
    if (!authUser?.token) { setDemoAuthModalOpen(true); return; }
    setBusyId(booking.id); setError(''); setMessage('');
    try {
      const order = await eventOrganiserApi.createPaymentOrder(booking.id);
      if (order.demoModeAvailable) {
        await eventOrganiserApi.authorizeSandboxPayment(booking.id);
        await loadMyBookings();
        setMessage(`Sandbox payment verified for booking ${booking.id}.`);
        return;
      }
      const loaded = await loadRazorpayScript();
      if (!loaded || !window.Razorpay) throw new Error('Unable to load the payment checkout. Please try again.');
      const checkout = new window.Razorpay({
        key: order.keyId,
        amount: order.amount,
        currency: order.currency || 'INR',
        name: 'Show & Space Booking',
        description: `Venue booking ${booking.id}`,
        order_id: order.razorpayOrderId,
        prefill: { name: booking.customer?.name, email: booking.customer?.email, contact: booking.customer?.phone },
        handler: async (result) => {
          try {
            await eventOrganiserApi.verifyPayment({ bookingId: booking.id, ...result });
            await loadMyBookings();
            setMessage(`Payment verified for booking ${booking.id}.`);
          } catch (err) { setError(err.message || 'Payment verification failed.'); }
          finally { setBusyId(''); }
        },
        modal: { ondismiss: () => setBusyId('') },
        theme: { color: '#6d28d9' }
      });
      checkout.open();
    } catch (err) { setError(err.message || 'Payment could not be started.'); setBusyId(''); }
  };

  if (!authUser?.token) return (
    <section className="mx-auto max-w-2xl rounded-3xl border border-border bg-white p-8 text-center shadow-card">
      <CalendarDays className="mx-auto h-10 w-10 text-primary" /><h1 className="mt-3 text-2xl font-black">Sign in to view your bookings</h1>
      <p className="mt-2 text-sm text-brandText-secondary">Your venue requests and payment status are linked to your account.</p>
      <button onClick={() => setDemoAuthModalOpen(true)} className="mt-5 rounded-xl bg-primary px-5 py-3 text-sm font-bold text-white">Sign in</button>
    </section>
  );

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-16">
      <header className="rounded-2xl bg-white p-5 shadow-card sm:p-7"><p className="text-xs font-bold uppercase tracking-widest text-primary">Spaces</p><h1 className="mt-1 text-2xl font-black">My bookings</h1><p className="mt-2 text-sm text-brandText-secondary">Track approval, payment, and your booking dates.</p></header>
      {message && <p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm font-semibold text-emerald-800">{message}</p>}
      {error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm font-semibold text-rose-800">{error}</p>}
      {!sortedBookings.length ? <section className="rounded-2xl border border-dashed border-border bg-white p-10 text-center"><CalendarDays className="mx-auto h-10 w-10 text-primary" /><h2 className="mt-3 text-lg font-extrabold">No bookings yet</h2><p className="mt-2 text-sm text-brandText-secondary">Explore spaces and request a date for your next outing.</p><Link to="/event-organiser" className="mt-4 inline-block rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-white">Explore Spaces</Link></section> :
        <div className="space-y-4">{sortedBookings.map((booking) => {
          const canCancel = ['Pending', 'Approved', 'Confirmed'].includes(booking.status);
          const canReschedule = booking.status === 'Pending' && booking.paymentStatus !== 'PAID';
          return <article key={booking.id} className="rounded-2xl border border-border bg-white p-5 shadow-card sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div><div className="flex flex-wrap items-center gap-2"><h2 className="text-base font-extrabold">{booking.venueName}</h2><span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${booking.status === 'Approved' || booking.status === 'Confirmed' ? 'bg-emerald-50 text-emerald-700' : booking.status === 'Cancelled' || booking.status === 'Rejected' ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700'}`}>{booking.status}</span><span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold text-slate-700">Payment: {booking.paymentStatus || 'UNPAID'}</span></div><p className="mt-1 text-xs text-brandText-secondary">Booking ID: {booking.id}</p></div>
              <b className="text-lg">{money(booking.price?.total ?? booking.quote?.total)}</b>
            </div>
            <div className="mt-4 grid gap-2 text-xs text-brandText-secondary sm:grid-cols-3"><span className="flex items-center gap-1"><CalendarClock className="h-4 w-4 text-primary" />{booking.eventDate} · {booking.timeSlot}</span><span className="flex items-center gap-1"><MapPin className="h-4 w-4 text-primary" />{booking.area}, {booking.city}</span><span>{booking.categoryName} · {booking.subType} · {booking.guestCount} guests</span></div>
            {booking.customer?.specialRequests && <p className="mt-3 rounded-lg bg-background p-3 text-xs text-brandText-secondary">Request: {booking.customer.specialRequests}</p>}
            {booking.status === 'Approved' && booking.paymentStatus !== 'PAID' && <button disabled={busyId === booking.id} type="button" onClick={() => handlePayment(booking)} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white disabled:opacity-50">{busyId === booking.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <CreditCard className="h-4 w-4" />}Pay securely</button>}
            {(canCancel || canReschedule) && <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border-light pt-4">
              {canReschedule && <><label className="flex items-center gap-2 text-xs font-semibold text-brandText-secondary">Reschedule to<input type="date" min={new Date().toISOString().slice(0, 10)} value={rescheduleDates[booking.id] || ''} onChange={(event) => setRescheduleDates((current) => ({ ...current, [booking.id]: event.target.value }))} className="rounded-lg border border-border px-2 py-1.5 text-xs" /></label>
              <button disabled={busyId === booking.id} type="button" onClick={() => handleReschedule(booking)} className="flex items-center gap-1 rounded-lg border border-border px-3 py-2 text-xs font-bold hover:border-primary disabled:opacity-50"><CalendarClock className="h-3.5 w-3.5" /> Reschedule</button></>}
              {canCancel && <button disabled={busyId === booking.id} type="button" onClick={() => handleCancel(booking)} className="ml-auto flex items-center gap-1 rounded-lg px-3 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50 disabled:opacity-50"><XCircle className="h-3.5 w-3.5" /> Cancel booking</button>}
            </div>}
          </article>;
        })}</div>}
    </div>
  );
}
