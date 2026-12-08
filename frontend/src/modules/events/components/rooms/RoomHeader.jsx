import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Copy,
  Check,
  Share2,
  Lock,
  Clock,
  Sparkles,
  Edit2,
  CheckCircle2,
  AlertCircle,
  Calendar,
  MapPin,
  ChevronRight,
  UserPlus
} from 'lucide-react';
import { formatCurrency } from '../../utils/currency';
import { MOCK_EVENTS } from '../../data/events';
import { useRoomsStore } from '../../store/roomsStore';
import { useAppStore } from '../../store/appStore';

export function RoomHeader({ room }) {
  const { updateRoom, openInviteModal } = useRoomsStore();
  const { addToast } = useAppStore();

  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [editedTitle, setEditedTitle] = useState(room?.name || '');
  const [copiedLink, setCopiedLink] = useState(false);

  if (!room) return null;

  const selectedEvent = MOCK_EVENTS.find((e) => e.id === room.selectedEventId) || null;

  const handleCopyLink = () => {
    const url = `${window.location.origin}/events/squad-booking/${room.id}?code=${room.code}`;
    navigator.clipboard.writeText(url);
    setCopiedLink(true);
    addToast({ title: 'Link Copied', message: 'Room link copied to clipboard.', type: 'success' });
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleSaveTitle = (e) => {
    e?.preventDefault();
    if (editedTitle.trim()) {
      updateRoom(room.id, { name: editedTitle.trim() });
      setIsEditingTitle(false);
      addToast({ title: 'Room Renamed', message: `Room updated to "${editedTitle.trim()}".`, type: 'info' });
    }
  };

  // Status mapping
  const statusBadges = {
    planning: { label: 'Planning & Suggestions', bg: 'bg-blue-50 text-blue-700 border-blue-200' },
    voting: { label: 'Active Group Vote', bg: 'bg-amber-50 text-amber-700 border-amber-200' },
    ready_to_book: { label: 'Ready to Book', bg: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
    awaiting_payment: { label: 'Awaiting Payment', bg: 'bg-purple-50 text-purple-700 border-purple-200' },
    payment_pending: { label: 'Awaiting Payment', bg: 'bg-purple-50 text-purple-700 border-purple-200' },
    confirmed: { label: 'Tickets Confirmed', bg: 'bg-emerald-600 text-white border-emerald-500' },
    cancelled: { label: 'Booking Cancelled', bg: 'bg-rose-50 text-rose-700 border-rose-200' },
    expired: { label: 'Room Expired', bg: 'bg-gray-100 text-gray-700 border-gray-300' }
  };

  const currentStatus = statusBadges[room.status] || statusBadges.planning;

  // Calculate readiness score
  const confirmedMembers = room.members.filter((m) => m.status === 'confirmed').length;
  const assignedSeatsCount = room.seats.length;
  const paidMembersCount = room.members.filter((m) => m.isPaid).length;

  let readinessScore = 20; // baseline for room creation
  if (room.shortlist.length > 0) readinessScore += 20;
  if (room.selectedEventId) readinessScore += 20;
  if (assignedSeatsCount > 0) readinessScore += 20;
  if (paidMembersCount === room.members.length && room.members.length > 0) readinessScore = 100;
  else if (paidMembersCount > 0) readinessScore += 15;
  if (room.status === 'confirmed') readinessScore = 100;

  // Time remaining calculation
  let timeRemainingText = '24h deadline';
  if (room.deadline) {
    const diff = new Date(room.deadline).getTime() - Date.now();
    if (diff <= 0) timeRemainingText = 'Deadline Passed';
    else {
      const hours = Math.floor(diff / (1000 * 60 * 60));
      const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      timeRemainingText = `${hours}h ${mins}m left`;
    }
  }

  return (
    <div className="bg-white rounded-3xl border border-border/80 shadow-card p-6 space-y-6">
      {/* Top breadcrumb & meta strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-border/60">
        <div className="flex items-center gap-2 text-xs">
          <Link to="/events" className="text-brandText-secondary hover:text-primary font-semibold transition-colors">
            Events
          </Link>
          <span className="text-brandText-muted">/</span>
          <Link to="/events" className="text-brandText-secondary hover:text-primary font-semibold transition-colors">
            Squad Booking
          </Link>
          <span className="text-brandText-muted">/</span>
          <span className="font-mono text-brandText-muted font-bold">{room.code}</span>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-gray-100 text-brandText-secondary text-[11px] font-medium">
            <Lock className="w-3 h-3 text-emerald-600" />
            Private Room
          </span>
        </div>

        <div className="flex items-center gap-2">
          {/* Status Badge */}
          <span className={`px-3 py-1 rounded-full text-xs font-bold border ${currentStatus.bg}`}>
            {currentStatus.label}
          </span>

          {/* Deadline Countdown */}
          {room.status !== 'confirmed' && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 text-xs font-semibold">
              <Clock className="w-3.5 h-3.5" />
              <span>{timeRemainingText}</span>
            </span>
          )}
        </div>
      </div>

      {/* Main Row: Room Title, Actions & Progress */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          {isEditingTitle ? (
            <form onSubmit={handleSaveTitle} className="flex items-center gap-2">
              <input
                type="text"
                autoFocus
                value={editedTitle}
                onChange={(e) => setEditedTitle(e.target.value)}
                className="text-xl sm:text-2xl font-extrabold text-brandText px-3 py-1 rounded-xl border border-primary outline-none"
              />
              <button
                type="submit"
                className="px-3 py-1.5 rounded-xl bg-primary text-white text-xs font-bold shadow-xs hover:bg-primary-hover"
              >
                Save
              </button>
              <button
                type="button"
                onClick={() => setIsEditingTitle(false)}
                className="px-3 py-1.5 rounded-xl bg-gray-100 text-brandText text-xs font-semibold hover:bg-gray-200"
              >
                Cancel
              </button>
            </form>
          ) : (
            <div className="flex items-center gap-2 group">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-brandText tracking-tight">
                {room.name}
              </h1>
              <button
                type="button"
                onClick={() => {
                  setEditedTitle(room.name);
                  setIsEditingTitle(true);
                }}
                className="opacity-0 group-hover:opacity-100 p-1 rounded-lg hover:bg-gray-100 text-brandText-muted hover:text-primary transition-all"
                title="Rename Room"
              >
                <Edit2 className="w-4 h-4" />
              </button>
            </div>
          )}

          <p className="text-xs sm:text-sm text-brandText-secondary leading-relaxed">
            Shared Booking hub for <strong>{room.members.length} squad friends</strong> with dynamic fare allocation and adjacent seat coordination.
          </p>

          <div className="flex items-center gap-4 text-xs pt-1 text-brandText-secondary">
            <span>
              Secret Code: <strong className="font-mono text-primary font-bold">{room.code}</strong>
            </span>
            <span>•</span>
            <span>
              Group Limit: <strong>{room.members.length} / {room.maxMembers} Members</strong>
            </span>
          </div>
        </div>

        {/* Action Buttons: Copy Link & Invite Friends */}
        <div className="flex flex-wrap items-center gap-2.5 self-start lg:self-auto">
          <button
            type="button"
            onClick={handleCopyLink}
            className="px-3.5 py-2.5 rounded-2xl bg-gray-100 hover:bg-gray-200 text-brandText font-semibold text-xs flex items-center gap-1.5 transition-colors shadow-xs"
          >
            {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-brandText-secondary" />}
            <span>{copiedLink ? 'Link Copied' : 'Share Link'}</span>
          </button>

          <button
            type="button"
            onClick={() => openInviteModal(room)}
            className="px-4 py-2.5 rounded-2xl bg-primary hover:bg-primary-hover text-white font-bold text-xs shadow-md shadow-primary/20 flex items-center gap-1.5 transition-all"
          >
            <UserPlus className="w-4 h-4" />
            <span>Invite Friends</span>
          </button>
        </div>
      </div>

      {/* Group Readiness Progress Bar */}
      <div className="p-4 rounded-2xl bg-gray-50/80 border border-border/80 space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold text-brandText flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            Group Readiness to Book
          </span>
          <span className="font-extrabold text-primary">{readinessScore}% Complete</span>
        </div>

        <div className="w-full h-2 rounded-full bg-gray-200 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-amber-500 via-primary to-emerald-500 rounded-full transition-all duration-500"
            style={{ width: `${readinessScore}%` }}
          />
        </div>

        <div className="flex items-center justify-between text-[11px] text-brandText-muted">
          <span>{room.shortlist.length} Candidate Events Shortlisted</span>
          <span>{assignedSeatsCount} Seats Picked</span>
          <span>{paidMembersCount} / {room.members.length} Members Ready to Pay</span>
        </div>
      </div>

      {/* Selected Event Spotlight Snippet if chosen */}
      {selectedEvent && (
        <div className="pt-2">
          <div className="p-3.5 rounded-2xl bg-primary-50/30 border border-primary/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <img
                src={selectedEvent.posterUrl}
                alt={selectedEvent.title}
                className="w-12 h-14 rounded-xl object-cover shadow-xs flex-shrink-0"
              />
              <div className="min-w-0">
                <span className="text-[10px] font-bold uppercase tracking-wider text-primary">
                  Official Group Choice
                </span>
                <h4 className="text-sm font-bold text-brandText truncate">
                  {selectedEvent.title}
                </h4>
                <div className="flex items-center gap-2 text-xs text-brandText-secondary mt-0.5">
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3 h-3 text-brandText-muted" />
                    {selectedEvent.dateTime.split('•')[0]}
                  </span>
                  <span>•</span>
                  <span className="flex items-center gap-1 truncate">
                    <MapPin className="w-3 h-3 text-brandText-muted" />
                    {selectedEvent.venue}, {selectedEvent.city}
                  </span>
                </div>
              </div>
            </div>

            <Link
              to={`/events/${selectedEvent.slug}`}
              className="text-xs font-bold text-primary hover:text-primary-hover inline-flex items-center gap-1 self-start sm:self-auto flex-shrink-0"
            >
              <span>View Event Details</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
