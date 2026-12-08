import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  X, Users, Ticket, Plus, Trash2, CheckCircle2, Sparkles, ArrowRight, ShieldCheck
} from 'lucide-react';
import { useAppStore } from '../../store/appStore';
import { useRoomsStore } from '../../store/roomsStore';
import { nightlifeService } from '../../services/nightlifeService';
import { formatCurrency } from '../../utils/currency';

/**
 * Parties & Nightlife Squad Booking Modal.
 * Completely tailored for pubs & parties: allocates Pass Numbers (PASS-01, PASS-02...)
 * strictly bounded by live available ticket counts — NEVER seat numbers.
 */
export function NightlifeSquadModal({ venue, isOpen, onClose }) {
  const navigate = useNavigate();
  const { authUser, demoUser, addToast } = useAppStore();
  const { createRoom } = useRoomsStore();

  const [step, setStep] = useState(1); // 1: Squad, 2: Passes/Tier, 3: Split & Confirm
  const [squadName, setSquadName] = useState('');
  const [members, setMembers] = useState([]);
  const [friendName, setFriendName] = useState('');
  const [friendEmail, setFriendEmail] = useState('');

  const [eventDetails, setEventDetails] = useState(null);
  const [selectedTierId, setSelectedTierId] = useState('');
  const [paymentMode, setPaymentMode] = useState('split_payment');
  const [loading, setLoading] = useState(false);

  const nextEvent = venue?.nextEvent;

  useEffect(() => {
    if (!isOpen || !venue) return;
    setStep(1);
    setSquadName(`${venue.name} Party Squad`);
    setMembers([
      {
        id: authUser?.mobileNumber || 'host-1',
        name: authUser?.fullName || demoUser?.name || 'Squad Host',
        email: authUser?.email || demoUser?.email || 'host@ziniworld.demo',
        isHost: true,
        status: 'confirmed'
      }
    ]);

    if (nextEvent?.slug) {
      setLoading(true);
      nightlifeService.getEventDetails(nextEvent.slug)
        .then((data) => {
          setEventDetails(data);
          const firstAvail = data.ticketTiers?.find((t) => t.availableQuantity > 0) || data.ticketTiers?.[0];
          if (firstAvail) setSelectedTierId(firstAvail.id);
        })
        .catch(() => setEventDetails(null))
        .finally(() => setLoading(false));
    }
  }, [isOpen, venue?.id, nextEvent?.slug]);

  if (!isOpen || !venue) return null;

  const tiers = eventDetails?.ticketTiers || [];
  const selectedTier = tiers.find((t) => t.id === selectedTierId) || tiers[0];
  const availableCount = selectedTier?.availableQuantity ?? venue.availableTickets ?? 0;
  const passCount = Math.max(1, members.length);
  const exceedsAvailability = availableCount > 0 && passCount > availableCount;

  // Assign sequential Pass Numbers based strictly on available ticket count (NO seat numbers!)
  const ticketNumbers = members.map((_, idx) => `NL-PASS-${String(idx + 1).padStart(2, '0')}`);

  const unitPrice = Number(selectedTier?.price ?? venue.startingPrice ?? 0);
  const subtotal = unitPrice * passCount;
  const perPerson = Math.round(subtotal / passCount);

  const handleAddFriend = (e) => {
    e.preventDefault();
    if (!friendName.trim()) return;
    if (members.length >= 10) {
      addToast('Maximum 10 guests per nightlife squad', 'error');
      return;
    }
    setMembers((prev) => [
      ...prev,
      {
        id: `guest-${Date.now()}`,
        name: friendName.trim(),
        email: friendEmail.trim() || `${friendName.trim().toLowerCase().replace(/\s+/g, '.')}@ziniworld.demo`,
        isHost: false,
        status: 'confirmed'
      }
    ]);
    setFriendName('');
    setFriendEmail('');
  };

  const handleCreateSquadAndBook = () => {
    if (exceedsAvailability) {
      addToast(`Only ${availableCount} passes available for ${selectedTier?.name || 'this tier'}.`, 'error');
      return;
    }

    if (typeof createRoom === 'function') {
      createRoom({
        name: squadName || `${venue.name} Nightlife Squad`,
        venue: `${venue.name}, ${venue.locality}`,
        showtime: nextEvent?.doorsOpenTime?.slice(0, 5) || venue.openTime || '20:00',
        bookingType: 'Parties & Nightlife',
        bookingDomain: 'NIGHTLIFE',
        selectedEventId: nextEvent?.id || venue.id,
        paymentMode,
        members: members.map((m, idx) => ({
          ...m,
          ticketNumber: ticketNumbers[idx],
          contribution: perPerson,
          isPaid: m.isHost
        })),
        ticketNumbers,
        seats: [] // Explicitly NO seat numbers for Parties & Nightlife
      });
    }

    addToast({
      title: 'Nightlife Squad Ready!',
      message: `${passCount} pass(es) (${ticketNumbers.join(', ')}) queued for checkout.`,
      type: 'success'
    });
    onClose();
    if (nextEvent?.slug) {
      navigate(`/events/nightlife/${nextEvent.slug}/book?guests=${passCount}&tierId=${encodeURIComponent(selectedTier?.id || '')}`);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[145] bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Plan Nightlife Squad"
    >
      <div
        className="bg-white rounded-3xl max-w-xl w-full p-6 space-y-5 shadow-2xl border border-[#ECECEF] my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-[#ECECEF] pb-3">
          <div>
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-primary flex items-center gap-1">
              <Sparkles className="w-3 h-3" /> Parties & Nightlife Squad
            </span>
            <h2 className="text-lg font-black text-brandText">{venue.name}</h2>
            <p className="text-xs text-brandText-secondary">
              {nextEvent?.title || 'Tonight Event'} • Pass numbers assigned from live inventory (no seat numbers)
            </p>
          </div>
          <button type="button" onClick={onClose} className="p-2 rounded-xl hover:bg-gray-100">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Stepper */}
        <div className="flex items-center gap-2 text-[11px] font-bold">
          {[
            { id: 1, label: '1. Squad Guests' },
            { id: 2, label: '2. Pass Tier & Numbers' },
            { id: 3, label: '3. Split & Book' }
          ].map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setStep(s.id)}
              className={`flex-1 py-1.5 px-2 rounded-xl transition-colors ${
                step === s.id ? 'bg-primary text-white' : 'bg-gray-100 text-brandText-secondary'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>

        {/* Step 1: Members */}
        {step === 1 && (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-brandText mb-1">Squad Name</label>
              <input
                type="text"
                value={squadName}
                onChange={(e) => setSquadName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#ECECEF] text-xs"
              />
            </div>

            <div className="space-y-2 max-h-44 overflow-y-auto">
              {members.map((m, idx) => (
                <div key={m.id} className="flex items-center justify-between p-2.5 rounded-xl bg-gray-50 border border-[#ECECEF] text-xs">
                  <div>
                    <p className="font-bold text-brandText">{m.name} {m.isHost && <span className="text-[10px] text-primary">(Host)</span>}</p>
                    <p className="text-[11px] text-brandText-muted">{m.email}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-primary/10 text-primary">
                      {ticketNumbers[idx]}
                    </span>
                    {!m.isHost && (
                      <button type="button" onClick={() => setMembers((p) => p.filter((x) => x.id !== m.id))} className="text-rose-600 p-1">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <form onSubmit={handleAddFriend} className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                placeholder="Friend's Name"
                value={friendName}
                onChange={(e) => setFriendName(e.target.value)}
                className="flex-1 px-3 py-2 rounded-xl border border-[#ECECEF] text-xs"
              />
              <input
                type="email"
                placeholder="Email (optional)"
                value={friendEmail}
                onChange={(e) => setFriendEmail(e.target.value)}
                className="flex-1 px-3 py-2 rounded-xl border border-[#ECECEF] text-xs"
              />
              <button type="submit" className="px-3.5 py-2 rounded-xl bg-gray-900 text-white text-xs font-bold flex items-center justify-center gap-1">
                <Plus className="w-3.5 h-3.5" /> Add
              </button>
            </form>

            <button type="button" onClick={() => setStep(2)} className="w-full py-2.5 rounded-xl bg-primary text-white text-xs font-extrabold">
              Continue to Pass Selection ({passCount} Guests)
            </button>
          </div>
        )}

        {/* Step 2: Live Ticket Tiers & Pass Numbers */}
        {step === 2 && (
          <div className="space-y-4">
            {loading ? (
              <p className="text-xs text-brandText-muted py-4 text-center">Loading live pass tiers...</p>
            ) : tiers.length === 0 ? (
              <p className="text-xs text-brandText-muted">Direct general entry — {availableCount} passes available.</p>
            ) : (
              <div className="space-y-2 max-h-56 overflow-y-auto">
                {tiers.map((t) => {
                  const selected = selectedTier?.id === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setSelectedTierId(t.id)}
                      className={`w-full text-left p-3 rounded-2xl border-2 transition-all flex items-center justify-between ${
                        selected ? 'border-primary bg-primary/5' : 'border-[#ECECEF] hover:border-gray-300'
                      }`}
                    >
                      <div>
                        <p className="text-xs font-extrabold text-brandText">{t.name}</p>
                        <p className="text-[11px] text-emerald-700 font-semibold">{t.availableQuantity} passes remaining</p>
                      </div>
                      <span className="text-sm font-black text-brandText">{formatCurrency(t.price)}</span>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="p-3 rounded-2xl bg-gray-50 border border-[#ECECEF] text-xs space-y-1">
              <span className="font-bold text-brandText block">Allocated Pass Numbers (Based on Available Tickets):</span>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {ticketNumbers.map((tn) => (
                  <span key={tn} className="font-mono text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-white border border-primary/30 text-primary">
                    {tn}
                  </span>
                ))}
              </div>
              {exceedsAvailability && (
                <p className="text-rose-600 font-bold pt-1">
                  Only {availableCount} passes available — remove {passCount - availableCount} guest(s) or pick another tier.
                </p>
              )}
            </div>

            <button
              type="button"
              disabled={exceedsAvailability}
              onClick={() => setStep(3)}
              className="w-full py-2.5 rounded-xl bg-primary text-white text-xs font-extrabold disabled:opacity-50"
            >
              Continue to Split & Review
            </button>
          </div>
        )}

        {/* Step 3: Split & Confirm */}
        {step === 3 && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-2 text-xs">
              {[
                { id: 'split_payment', title: 'Split Cost Equally', sub: `${formatCurrency(perPerson)} / guest` },
                { id: 'pay_for_everyone', title: 'Host Pays All', sub: `${formatCurrency(subtotal)} total` }
              ].map((pm) => (
                <button
                  key={pm.id}
                  type="button"
                  onClick={() => setPaymentMode(pm.id)}
                  className={`p-3 rounded-2xl border-2 text-left ${
                    paymentMode === pm.id ? 'border-primary bg-primary/5' : 'border-[#ECECEF]'
                  }`}
                >
                  <p className="font-extrabold text-brandText">{pm.title}</p>
                  <p className="text-[11px] text-brandText-secondary">{pm.sub}</p>
                </button>
              ))}
            </div>

            <div className="p-4 rounded-2xl bg-gray-50 border border-[#ECECEF] text-xs space-y-1.5">
              <div className="flex justify-between"><span>Squad Size</span><strong>{passCount} Guest(s)</strong></div>
              <div className="flex justify-between"><span>Selected Tier</span><strong>{selectedTier?.name || 'General Entry'}</strong></div>
              <div className="flex justify-between"><span>Pass Numbers</span><strong className="font-mono">{ticketNumbers.join(', ')}</strong></div>
              <div className="flex justify-between pt-2 border-t border-[#ECECEF] text-sm font-black">
                <span>Estimated Base Total</span>
                <span>{formatCurrency(subtotal)}</span>
              </div>
            </div>

            <div className="flex items-center gap-2 text-[11px] text-brandText-secondary">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Proceeds to server-verified hold & Razorpay checkout with exact tax & convenience calculation.</span>
            </div>

            <button
              type="button"
              disabled={exceedsAvailability}
              onClick={handleCreateSquadAndBook}
              className="w-full py-3 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-extrabold flex items-center justify-center gap-2"
            >
              <span>Create Squad & Proceed to Book Passes</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
export default NightlifeSquadModal;

