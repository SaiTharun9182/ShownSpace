import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Users,
  Plus,
  KeyRound,
  Sparkles,
  Calendar,
  DollarSign,
  Lock,
  ArrowRight,
  Vote,
  Armchair,
  CreditCard,
  CheckCircle2,
  Clock,
  ShieldCheck,
  ChevronRight,
  Search,
  MapPin,
  Film,
  Smile,
  Music,
  Crown,
  Bell,
  Ticket
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRoomsStore } from '../../store/roomsStore';
import { useAppStore } from '../../store/appStore';
import { MOCK_EVENTS } from '../../data/events';
import { formatCurrency } from '../../utils/currency';

export function SharedBookingTab() {
  const navigate = useNavigate();
  const { rooms, openCreateModal, openJoinModal } = useRoomsStore();
  const { demoUser } = useAppStore();

  const [activeFilter, setActiveFilter] = useState('all'); // all | active | upcoming | pending | completed
  const [searchQuery, setSearchQuery] = useState('');

  const currentUserId = demoUser?.id || 'usr-veera';

  // Counts for summary metrics
  const activeCount = rooms.filter((r) => r.status === 'planning' || r.status === 'voting').length;
  const upcomingCount = rooms.filter((r) => r.status === 'ready_to_book' || r.status === 'payment_pending').length;
  const pendingCount = rooms.filter((r) => r.members?.some((m) => m.id === currentUserId && m.status === 'invited') || r.members?.some((m) => m.status === 'invited')).length;
  const completedCount = rooms.filter((r) => r.status === 'confirmed').length;

  const filteredRooms = rooms.filter((room) => {
    const selectedEvent = MOCK_EVENTS.find((e) => e.id === room.selectedEventId);
    const matchesSearch =
      room.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      room.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (selectedEvent && selectedEvent.title.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (room.venue && room.venue.toLowerCase().includes(searchQuery.toLowerCase()));

    if (!matchesSearch) return false;

    if (activeFilter === 'active') return room.status === 'planning' || room.status === 'voting';
    if (activeFilter === 'upcoming') return room.status === 'ready_to_book' || room.status === 'payment_pending';
    if (activeFilter === 'pending') {
      return (
        room.members?.some((m) => m.id === currentUserId && m.status === 'invited') ||
        room.members?.some((m) => m.status === 'invited')
      );
    }
    if (activeFilter === 'completed') return room.status === 'confirmed';
    return true;
  });

  const statusConfig = {
    planning: { label: 'Planning', color: 'bg-blue-50 text-blue-700 border-blue-200' },
    voting: { label: 'Voting in Progress', color: 'bg-amber-50 text-amber-700 border-amber-200' },
    ready_to_book: { label: 'Ready to Book', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
    payment_pending: { label: 'Payment Pending', color: 'bg-purple-50 text-purple-700 border-purple-200' },
    confirmed: { label: 'Confirmed Booking', color: 'bg-emerald-600 text-white border-emerald-500' }
  };

  const typeIcons = {
    Movie: Film,
    Show: Smile,
    'Short Film': Music,
    Event: Calendar
  };

  return (
    <div className="space-y-8 pb-12">
      {/* 1. Header Banner & Page Title */}
      <div className="bg-gradient-to-br from-gray-950 via-gray-900 to-primary/25 text-white rounded-3xl p-6 sm:p-10 shadow-2xl relative overflow-hidden border border-gray-800">
        <div className="absolute top-0 right-0 w-96 h-96 bg-primary/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 w-80 h-80 bg-rose-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/20 border border-primary/30 text-primary-light text-xs font-bold uppercase tracking-wider">
            <Users className="w-3.5 h-3.5 text-primary" />
            <span>Tendy & Trendy Tickets Squad Experience</span>
          </div>

          <div>
            <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-tight">
              Shared Booking
            </h1>
            <p className="text-base sm:text-lg font-medium text-primary-light/90 mt-1">
              Plan together. Choose together. Book together.
            </p>
          </div>

          <p className="text-xs sm:text-sm text-gray-300 leading-relaxed max-w-xl">
            Coordinate movies, shows, and festivals seamlessly with friends and family. Create a shared room, invite your squad, vote on preferred showtimes, pick adjacent seats, and settle split payments with ease.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-3">
            <button
              type="button"
              onClick={() => openCreateModal()}
              className="px-5 py-3 rounded-2xl bg-primary hover:bg-primary-hover text-white text-xs sm:text-sm font-bold shadow-lg shadow-primary/30 transition-all flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              <span>Create Shared Booking</span>
            </button>

            <button
              type="button"
              onClick={openJoinModal}
              className="px-5 py-3 rounded-2xl bg-white/10 hover:bg-white/20 text-white text-xs sm:text-sm font-bold backdrop-blur-md transition-all flex items-center gap-2 border border-white/15"
            >
              <KeyRound className="w-4 h-4" />
              <span>Join with Invite Code</span>
            </button>
          </div>
        </div>
      </div>

      {/* 2. Quick Overview Summary Pills */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => setActiveFilter('active')}
          className={`p-4 rounded-2xl border text-left transition-all ${
            activeFilter === 'active'
              ? 'bg-primary-50/50 border-primary shadow-xs'
              : 'bg-white border-border/80 hover:border-gray-300'
          }`}
        >
          <span className="text-[11px] font-bold uppercase tracking-wider text-brandText-muted flex items-center justify-between">
            <span>Active Rooms</span>
            <Vote className="w-4 h-4 text-primary" />
          </span>
          <p className="text-2xl font-black text-brandText mt-1">{activeCount}</p>
          <p className="text-[11px] text-brandText-secondary">Voting & planning</p>
        </button>

        <button
          type="button"
          onClick={() => setActiveFilter('upcoming')}
          className={`p-4 rounded-2xl border text-left transition-all ${
            activeFilter === 'upcoming'
              ? 'bg-primary-50/50 border-primary shadow-xs'
              : 'bg-white border-border/80 hover:border-gray-300'
          }`}
        >
          <span className="text-[11px] font-bold uppercase tracking-wider text-brandText-muted flex items-center justify-between">
            <span>Upcoming Shows</span>
            <Clock className="w-4 h-4 text-emerald-600" />
          </span>
          <p className="text-2xl font-black text-brandText mt-1">{upcomingCount}</p>
          <p className="text-[11px] text-brandText-secondary">Ready to book</p>
        </button>

        <button
          type="button"
          onClick={() => setActiveFilter('pending')}
          className={`p-4 rounded-2xl border text-left transition-all ${
            activeFilter === 'pending'
              ? 'bg-primary-50/50 border-primary shadow-xs'
              : 'bg-white border-border/80 hover:border-gray-300'
          }`}
        >
          <span className="text-[11px] font-bold uppercase tracking-wider text-brandText-muted flex items-center justify-between">
            <span>Pending Invites</span>
            <Bell className="w-4 h-4 text-amber-500" />
          </span>
          <p className="text-2xl font-black text-brandText mt-1">{pendingCount}</p>
          <p className="text-[11px] text-brandText-secondary">Awaiting response</p>
        </button>

        <button
          type="button"
          onClick={() => setActiveFilter('completed')}
          className={`p-4 rounded-2xl border text-left transition-all ${
            activeFilter === 'completed'
              ? 'bg-primary-50/50 border-primary shadow-xs'
              : 'bg-white border-border/80 hover:border-gray-300'
          }`}
        >
          <span className="text-[11px] font-bold uppercase tracking-wider text-brandText-muted flex items-center justify-between">
            <span>Completed Bookings</span>
            <CheckCircle2 className="w-4 h-4 text-purple-600" />
          </span>
          <p className="text-2xl font-black text-brandText mt-1">{completedCount}</p>
          <p className="text-[11px] text-brandText-secondary">Digital passes issued</p>
        </button>
      </div>

      {/* 3. Filter Tabs & Search Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-border/60">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none text-xs">
          {[
            { id: 'all', label: `All Rooms (${rooms.length})` },
            { id: 'active', label: `Active (${activeCount})` },
            { id: 'upcoming', label: `Upcoming Shows (${upcomingCount})` },
            { id: 'pending', label: `Pending Invites (${pendingCount})` },
            { id: 'completed', label: `Completed Passes (${completedCount})` }
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveFilter(tab.id)}
              className={`px-3.5 py-2 rounded-xl font-bold whitespace-nowrap transition-all ${
                activeFilter === tab.id
                  ? 'bg-primary text-white shadow-xs'
                  : 'bg-white text-brandText-secondary hover:bg-gray-100 border border-border/70'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-3.5 h-3.5 text-brandText-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search room name, code, or event..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="search-filter-control w-full pl-9 pr-3 py-1.5 text-xs rounded-xl border border-border bg-white text-brandText focus:border-primary outline-none"
          />
        </div>
      </div>

      {/* 4. Rooms Cards Grid */}
      {filteredRooms.length === 0 ? (
        <div className="bg-white rounded-3xl border border-border/80 p-12 text-center space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-gray-100 text-brandText-muted mx-auto flex items-center justify-center">
            <Users className="w-8 h-8" />
          </div>
          <h3 className="text-base font-bold text-brandText">No Shared Bookings Found</h3>
          <p className="text-xs text-brandText-secondary max-w-sm mx-auto">
            Create your first room or join an existing session using an invite code from your friends.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => openCreateModal()}
              className="px-5 py-2.5 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-hover shadow-sm"
            >
              Create Shared Booking
            </button>
            <button
              type="button"
              onClick={openJoinModal}
              className="px-5 py-2.5 rounded-xl bg-gray-100 text-brandText text-xs font-semibold hover:bg-gray-200"
            >
              Join with Code
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-start">
          {filteredRooms.map((room) => {
            const selectedEvent = MOCK_EVENTS.find((e) => e.id === room.selectedEventId) || MOCK_EVENTS[0];
            const isConfirmed = room.status === 'confirmed';
            const statusInfo = statusConfig[room.status] || statusConfig.planning;
            const organizer = room.members.find((m) => m.isHost || m.role === 'Host') || room.members[0];

            const bType = room.bookingType || (selectedEvent.category.slug === 'screening' ? 'Movie' : selectedEvent.category.slug === 'short-films' ? 'Short Film' : 'Event');
            const TypeIcon = typeIcons[bType] || Calendar;

            // Total estimated cost and per-person share based on live fare
            const perPersonShare = room.confirmedBooking?.totalPaid
              ? Math.round(room.confirmedBooking.totalPaid / (room.members.length || 1))
              : (selectedEvent?.startingPrice || 1499);
            const totalEstimatedCost = perPersonShare * (room.members.length || 1);

            return (
              <div
                key={room.id}
                className="group bg-white rounded-3xl border border-border/80 shadow-card hover:shadow-card-hover transition-all duration-300 overflow-hidden flex flex-col justify-between"
              >
                {/* Event Poster Header */}
                <div className="relative aspect-[16/9] w-full overflow-hidden bg-gray-100">
                  <img
                    src={selectedEvent.posterUrl}
                    alt={selectedEvent.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-transparent" />

                  {/* Top Badges */}
                  <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-1.5 z-10">
                    <div className="flex items-center gap-1.5">
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${statusInfo.color}`}>
                        {statusInfo.label}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-black/60 backdrop-blur-sm text-white text-[10px] font-bold flex items-center gap-1">
                        <TypeIcon className="w-3 h-3 text-primary-light" />
                        <span>{bType}</span>
                      </span>
                    </div>

                    <span className="px-2 py-0.5 rounded-full bg-black/70 backdrop-blur-sm text-white text-[10px] font-mono font-bold">
                      {room.code}
                    </span>
                  </div>

                  {/* Room Name on bottom of banner */}
                  <div className="absolute bottom-3 inset-x-3 text-white">
                    <h3 className="text-base font-bold line-clamp-1 leading-snug drop-shadow-sm">
                      {room.name}
                    </h3>
                    <p className="text-xs text-gray-200 truncate mt-0.5 flex items-center gap-1">
                      <span>{selectedEvent.title}</span>
                    </p>
                  </div>
                </div>

                {/* Card Details Body */}
                <div className="p-5 space-y-4 flex-1 flex flex-col justify-between">
                  <div className="space-y-3">
                    {/* Venue & Showtime */}
                    <div className="space-y-1.5 text-xs text-brandText-secondary pb-3 border-b border-border/60">
                      <div className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-brandText-muted flex-shrink-0" />
                        <span className="truncate">
                          {room.venue || `${selectedEvent.venue}, ${selectedEvent.city}`}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-brandText-muted flex-shrink-0" />
                        <span className="truncate">
                          {selectedEvent.dateTime.split('•')[0]} • {room.showtime || '7:00 PM'}
                        </span>
                      </div>
                    </div>

                    {/* Organizer & Squad Participation */}
                    <div className="flex items-center justify-between text-xs pb-3 border-b border-border/60">
                      {/* Organizer info */}
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="relative flex-shrink-0">
                          <img
                            src={organizer.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${organizer.name}`}
                            alt={organizer.name}
                            className="w-7 h-7 rounded-full object-cover ring-1 ring-primary/30"
                          />
                          <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-amber-500 text-white flex items-center justify-center text-[8px]" title="Organizer">
                            <Crown className="w-2 h-2" />
                          </span>
                        </div>
                        <div className="min-w-0">
                          <span className="text-[10px] text-brandText-muted font-bold block uppercase leading-none">
                            Organizer
                          </span>
                          <span className="text-xs font-bold text-brandText truncate block mt-0.5">
                            {organizer.name}
                          </span>
                        </div>
                      </div>

                      {/* Participant Count */}
                      <div className="text-right flex-shrink-0">
                        <span className="text-brandText-muted block text-[10px] uppercase font-bold">Squad Limit</span>
                        <span className="text-xs font-extrabold text-brandText">
                          {room.members.length} / {room.maxMembers} Members
                        </span>
                      </div>
                    </div>

                    {/* Member Avatars & Estimated Cost */}
                    <div className="flex items-center justify-between text-xs">
                      {/* Member Avatars */}
                      <div className="flex items-center -space-x-2 overflow-hidden">
                        {room.members.map((m) => (
                          <img
                            key={m.id}
                            src={m.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${m.name}`}
                            alt={m.name}
                            title={`${m.name} (${m.role})`}
                            className="w-7 h-7 rounded-full object-cover ring-2 ring-white"
                          />
                        ))}
                      </div>

                      {/* Financial info */}
                      <div className="text-right">
                        <span className="text-[10px] text-brandText-muted block font-semibold">
                          Total ~{formatCurrency(totalEstimatedCost)}
                        </span>
                        <span className="text-xs font-extrabold text-primary">
                          {formatCurrency(perPersonShare)} <span className="font-normal text-[10px] text-brandText-secondary">/ share</span>
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Card Action Link */}
                  <Link
                    to={`/events/shared-booking/${room.id}`}
                    className={`w-full py-2.5 rounded-2xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 text-center shadow-2xs mt-2 ${
                      isConfirmed
                        ? 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200'
                        : 'bg-gray-50 hover:bg-primary hover:text-white text-brandText border border-border group-hover:border-primary'
                    }`}
                  >
                    <span>{isConfirmed ? 'View Confirmed Passes' : 'Continue Planning'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 5. Four Pillars: How Shared Booking Works inside Tendy & Trendy Tickets */}
      <div className="pt-8 border-t border-border/80">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-lg font-bold text-brandText">
              How Shared Booking Works in Tendy & Trendy Tickets
            </h3>
            <p className="text-xs text-brandText-secondary">
              Collaborative group entertainment booking made effortless
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="p-4 rounded-2xl bg-white border border-border/80 space-y-2">
            <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <Vote className="w-4 h-4" />
            </div>
            <h4 className="text-xs font-bold text-brandText">1. Shortlist & Upvote</h4>
            <p className="text-[11px] text-brandText-secondary leading-relaxed">
              Drop potential movies, shows, or arena events into your room so squad members can vote on their favorite candidates.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-white border border-border/80 space-y-2">
            <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center">
              <Armchair className="w-4 h-4" />
            </div>
            <h4 className="text-xs font-bold text-brandText">2. Adjacent Seats</h4>
            <p className="text-[11px] text-brandText-secondary leading-relaxed">
              Interactive seating grid automatically coordinates side-by-side rows so your group always sits together.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-white border border-border/80 space-y-2">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
              <CreditCard className="w-4 h-4" />
            </div>
            <h4 className="text-xs font-bold text-brandText">3. Transparent Split</h4>
            <p className="text-[11px] text-brandText-secondary leading-relaxed">
              Equally divide ticket costs and convenience fees, configure custom contributions, or let the host sponsor the squad.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-white border border-border/80 space-y-2">
            <div className="w-8 h-8 rounded-xl bg-purple-500/10 text-purple-600 flex items-center justify-center">
              <Ticket className="w-4 h-4" />
            </div>
            <h4 className="text-xs font-bold text-brandText">4. Digital Passes</h4>
            <p className="text-[11px] text-brandText-secondary leading-relaxed">
              Upon final confirmation, every friend receives their personalized digital boarding pass with an individual QR token.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
