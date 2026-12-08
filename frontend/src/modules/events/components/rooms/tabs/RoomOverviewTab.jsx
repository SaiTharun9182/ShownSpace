import React from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  Users,
  DollarSign,
  Armchair,
  CheckCircle2,
  Clock,
  ArrowRight,
  Vote,
  CreditCard,
  MessageSquare,
  MapPin,
  Calendar,
  Layers,
  ChevronRight
} from 'lucide-react';
import { MOCK_EVENTS } from '../../../data/events';
import { formatCurrency } from '../../../utils/currency';
import { useRoomsStore } from '../../../store/roomsStore';

export function RoomOverviewTab({ room, onSwitchTab }) {
  const { openInviteModal } = useRoomsStore();
  const selectedEvent = MOCK_EVENTS.find((e) => e.id === room.selectedEventId) || null;

  const topShortlistEvent = room.shortlist.length > 0
    ? MOCK_EVENTS.find((e) => e.id === room.shortlist[0].eventId)
    : null;

  const spotlightEvent = selectedEvent || topShortlistEvent;

  const totalSeatsAssigned = room.seats.length;
  const paidMembersCount = room.members.filter((m) => m.isPaid).length;

  const steps = [
    {
      num: 1,
      title: 'Shortlist Candidate Events',
      desc: `${room.shortlist.length} experiences currently in candidate pool`,
      done: room.shortlist.length > 0,
      tab: 'events'
    },
    {
      num: 2,
      title: 'Cast Votes & Decide Event',
      desc: selectedEvent ? `Final choice: ${selectedEvent.title}` : 'Voting is open to all room members',
      done: !!selectedEvent,
      tab: 'events'
    },
    {
      num: 3,
      title: 'Coordinate Adjacent Seats',
      desc: `${totalSeatsAssigned} of ${room.members.length} members have assigned seats`,
      done: totalSeatsAssigned >= room.members.length && room.members.length > 0,
      tab: 'seats'
    },
    {
      num: 4,
      title: 'Split & Settle Contributions',
      desc: `${paidMembersCount} of ${room.members.length} members marked payment readiness`,
      done: paidMembersCount >= room.members.length && room.members.length > 0,
      tab: 'payments'
    },
    {
      num: 5,
      title: 'Confirm Booking & Passes',
      desc: room.status === 'confirmed' ? 'Tickets & QR Codes generated' : 'Host executes group booking hold',
      done: room.status === 'confirmed',
      tab: 'payments'
    }
  ];

  return (
    <div className="space-y-6">
      {/* 4 Quick Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Stat 1 */}
        <div className="bg-white p-4 rounded-2xl border border-border/80 shadow-xs space-y-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-brandText-muted flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-primary" />
            Group Squad
          </span>
          <p className="text-xl font-black text-brandText">
            {room.members.length} <span className="text-xs font-medium text-brandText-secondary">/ {room.maxMembers}</span>
          </p>
          <p className="text-[10px] text-brandText-muted">
            {room.members.filter((m) => m.status === 'confirmed').length} confirmed attendees
          </p>
        </div>

        {/* Stat 2: Estimated Fare */}
        <div className="bg-white p-4 rounded-2xl border border-border/80 shadow-xs space-y-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-brandText-muted flex items-center gap-1.5">
            <CreditCard className="w-3.5 h-3.5 text-emerald-600" />
            Estimated Fare
          </span>
          <p className="text-xl font-black text-brandText">
            {formatCurrency(room.confirmedBooking?.totalPaid || (room.budgetPerPerson || 1499) * room.members.length)}
          </p>
          <p className="text-[10px] text-brandText-muted">
            {formatCurrency(
              room.confirmedBooking?.totalPaid
                ? Math.round(room.confirmedBooking.totalPaid / room.members.length)
                : (room.budgetPerPerson || 1499)
            )}{' '}
            per attendee fare
          </p>
        </div>

        {/* Stat 3 */}
        <div className="bg-white p-4 rounded-2xl border border-border/80 shadow-xs space-y-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-brandText-muted flex items-center gap-1.5">
            <Armchair className="w-3.5 h-3.5 text-primary" />
            Seats Planned
          </span>
          <p className="text-xl font-black text-brandText">
            {totalSeatsAssigned} <span className="text-xs font-medium text-brandText-secondary">/ {room.members.length}</span>
          </p>
          <p className="text-[10px] text-brandText-muted">
            {totalSeatsAssigned === room.members.length ? 'All seats assigned!' : 'Seats awaiting selection'}
          </p>
        </div>

        {/* Stat 4 */}
        <div className="bg-white p-4 rounded-2xl border border-border/80 shadow-xs space-y-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-brandText-muted flex items-center gap-1.5">
            <CreditCard className="w-3.5 h-3.5 text-purple-600" />
            Payments Ready
          </span>
          <p className="text-xl font-black text-brandText">
            {paidMembersCount} <span className="text-xs font-medium text-brandText-secondary">/ {room.members.length}</span>
          </p>
          <p className="text-[10px] text-brandText-muted">
            {room.splitMode === 'equal' ? 'Equal Split Mode' : 'Custom Split'}
          </p>
        </div>
      </div>

      {/* Main Grid: Steps Roadmap + Event Spotlight */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left 2 Cols: Collaborative Roadmap */}
        <div className="lg:col-span-2 bg-white rounded-3xl border border-border/80 shadow-card p-6 space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-border/70">
            <div>
              <h3 className="text-base font-bold text-brandText">Room Lifecycle Roadmap</h3>
              <p className="text-xs text-brandText-secondary">Track the steps from planning through booking confirmation</p>
            </div>
            <span className="text-xs font-extrabold text-primary px-2.5 py-1 rounded-xl bg-primary-50">
              {room.status.replace(/_/g, ' ').toUpperCase()}
            </span>
          </div>

          <div className="space-y-3">
            {steps.map((st) => (
              <div
                key={st.num}
                onClick={() => onSwitchTab(st.tab)}
                className={`group p-4 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-4 ${
                  st.done
                    ? 'bg-emerald-50/30 border-emerald-200 hover:bg-emerald-50/60'
                    : 'bg-white border-border/80 hover:border-primary/40 hover:shadow-xs'
                }`}
              >
                <div className="flex items-center gap-3.5">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center font-extrabold text-xs flex-shrink-0 ${
                      st.done ? 'bg-emerald-600 text-white' : 'bg-gray-100 text-brandText-secondary'
                    }`}
                  >
                    {st.done ? <CheckCircle2 className="w-5 h-5" /> : st.num}
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-brandText group-hover:text-primary transition-colors">
                      {st.title}
                    </h4>
                    <p className="text-xs text-brandText-secondary mt-0.5">{st.desc}</p>
                  </div>
                </div>

                <div className="flex items-center gap-1 text-xs font-bold text-brandText-muted group-hover:text-primary transition-colors flex-shrink-0">
                  <span>Open</span>
                  <ChevronRight className="w-4 h-4" />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right 1 Col: Event Spotlight & Host Actions */}
        <div className="space-y-6">
          {/* Candidate / Choice Card */}
          {spotlightEvent && (
            <div className="bg-white rounded-3xl border border-border/80 shadow-card p-5 space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-border/70">
                <span className="text-xs font-bold text-brandText uppercase tracking-wider">
                  {selectedEvent ? 'Selected Experience' : 'Top Voted Candidate'}
                </span>
                <span className="text-[10px] font-bold text-primary bg-primary-50 px-2 py-0.5 rounded-full">
                  {spotlightEvent.category.name}
                </span>
              </div>

              <div className="relative aspect-[16/10] rounded-2xl overflow-hidden bg-gray-100 shadow-xs">
                <img
                  src={spotlightEvent.posterUrl}
                  alt={spotlightEvent.title}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent flex flex-col justify-end p-3 text-white">
                  <h4 className="text-sm font-bold truncate">{spotlightEvent.title}</h4>
                  <p className="text-[11px] text-gray-200">{spotlightEvent.dateTime}</p>
                </div>
              </div>

              <div className="space-y-1.5 text-xs text-brandText-secondary">
                <div className="flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-primary flex-shrink-0" />
                  <span className="truncate">{spotlightEvent.venue}, {spotlightEvent.city}</span>
                </div>
                <div className="flex items-center justify-between pt-1">
                  <span className="text-brandText-muted">Admission:</span>
                  <span className="font-extrabold text-brandText">
                    From {formatCurrency(spotlightEvent.startingPrice)}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onSwitchTab('events')}
                className="w-full py-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-xs font-bold text-brandText transition-colors flex items-center justify-center gap-1 text-center"
              >
                <Vote className="w-3.5 h-3.5 text-primary" />
                <span>View Shortlist & Votes</span>
              </button>
            </div>
          )}

          {/* Quick Shortcuts */}
          <div className="p-4 rounded-3xl bg-gradient-to-br from-primary-50/50 to-rose-50/30 border border-primary/20 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-primary">
              Group Coordination Hub
            </h4>
            <p className="text-xs text-brandText-secondary leading-relaxed">
              Invite friends to vote on candidates, reserve adjacent seats, and split tickets seamlessly.
            </p>
            <div className="flex flex-col gap-2 pt-1">
              <button
                type="button"
                onClick={() => onSwitchTab('seats')}
                className="w-full py-2 px-3 rounded-xl bg-white border border-border text-xs font-semibold text-brandText hover:border-primary flex items-center justify-between shadow-2xs"
              >
                <span className="flex items-center gap-2">
                  <Armchair className="w-3.5 h-3.5 text-primary" />
                  <span>Interactive Seat Planner</span>
                </span>
                <ChevronRight className="w-3.5 h-3.5 text-brandText-muted" />
              </button>

              <button
                type="button"
                onClick={() => onSwitchTab('payments')}
                className="w-full py-2 px-3 rounded-xl bg-white border border-border text-xs font-semibold text-brandText hover:border-primary flex items-center justify-between shadow-2xs"
              >
                <span className="flex items-center gap-2">
                  <CreditCard className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Split Payments & Checkout</span>
                </span>
                <ChevronRight className="w-3.5 h-3.5 text-brandText-muted" />
              </button>

              <button
                type="button"
                onClick={() => onSwitchTab('activity')}
                className="w-full py-2 px-3 rounded-xl bg-white border border-border text-xs font-semibold text-brandText hover:border-primary flex items-center justify-between shadow-2xs"
              >
                <span className="flex items-center gap-2">
                  <MessageSquare className="w-3.5 h-3.5 text-primary" />
                  <span>Room Chat & Feed ({room.messages.length})</span>
                </span>
                <ChevronRight className="w-3.5 h-3.5 text-brandText-muted" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
