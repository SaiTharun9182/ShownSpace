import React, { useState } from 'react';
import {
  Vote,
  Heart,
  Plus,
  Crown,
  CheckCircle2,
  Calendar,
  MapPin,
  TrendingUp,
  DollarSign,
  AlertCircle,
  ExternalLink,
  ChevronRight,
  Sparkles
} from 'lucide-react';
import { MOCK_EVENTS } from '../../../data/events';
import { formatCurrency } from '../../../utils/currency';
import { useRoomsStore } from '../../../store/roomsStore';
import { useAppStore } from '../../../store/appStore';
import { SuggestEventModal } from '../SuggestEventModal';

export function RoomEventsTab({ room }) {
  const { voteEvent, selectRoomEvent } = useRoomsStore();
  const { demoUser, addToast } = useAppStore();

  const [suggestModalOpen, setSuggestModalOpen] = useState(false);

  if (!room) return null;

  const currentUserId = demoUser?.id || 'usr-veera';
  const isHost = room.members.find((m) => m.id === currentUserId)?.isHost;

  // Resolve shortlist events from MOCK_EVENTS
  const shortlistItems = room.shortlist.map((item) => {
    const event = MOCK_EVENTS.find((e) => e.id === item.eventId);
    const voteCount = item.votes?.length || 0;
    const hasVoted = item.votes?.includes(currentUserId);
    const voterMembers = room.members.filter((m) => item.votes?.includes(m.id));
    return { ...item, event, voteCount, hasVoted, voterMembers };
  });

  // Sort by vote count descending
  shortlistItems.sort((a, b) => b.voteCount - a.voteCount);

  // Determine front runner
  const maxVotes = shortlistItems.length > 0 ? shortlistItems[0].voteCount : 0;
  const isFrontRunner = (item) => maxVotes > 0 && item.voteCount === maxVotes;

  const handleVote = (eventId) => {
    voteEvent(room.id, eventId, currentUserId);
  };

  const handleSelectOfficialEvent = (eventId, eventTitle) => {
    if (confirm(`Set "${eventTitle}" as the official group choice? This will unlock adjacent seat selection and split payments.`)) {
      selectRoomEvent(room.id, eventId);
      addToast({
        title: 'Event Selected!',
        message: `"${eventTitle}" is now the official choice for this room.`,
        type: 'success'
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-3xl border border-border/80 shadow-card">
        <div>
          <h3 className="text-base font-bold text-brandText flex items-center gap-2">
            <Vote className="w-5 h-5 text-primary" />
            <span>Group Shortlist & Voting</span>
          </h3>
          <p className="text-xs text-brandText-secondary mt-0.5">
            Every member has 1 vote per candidate. The room host can finalize the group choice.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setSuggestModalOpen(true)}
          className="px-4 py-2.5 rounded-2xl bg-primary hover:bg-primary-hover text-white text-xs font-bold shadow-md shadow-primary/20 transition-all flex items-center gap-1.5 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Suggest Another Event</span>
        </button>
      </div>

      {/* Shortlist Items */}
      {shortlistItems.length === 0 ? (
        <div className="bg-white rounded-3xl border border-border/80 p-12 text-center space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-primary-50 text-primary mx-auto flex items-center justify-center">
            <Sparkles className="w-8 h-8" />
          </div>
          <h4 className="text-base font-bold text-brandText">No Candidate Events Yet</h4>
          <p className="text-xs text-brandText-secondary max-w-sm mx-auto">
            Suggest events from the Tendy & Trendy Tickets entertainment catalogue so your friends can start voting!
          </p>
          <button
            type="button"
            onClick={() => setSuggestModalOpen(true)}
            className="px-6 py-2.5 rounded-2xl bg-primary text-white text-xs font-bold hover:bg-primary-hover"
          >
            Browse Experiences
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
          {shortlistItems.map((item) => {
            const event = item.event;
            if (!event) return null;

            const isSelectedAsRoomEvent = room.selectedEventId === event.id;
            const frontRunner = isFrontRunner(item);
            const isWithinBudget = event.startingPrice <= room.budgetPerPerson;

            return (
              <div
                key={event.id}
                className={`bg-white rounded-3xl border overflow-hidden transition-all duration-300 relative flex flex-col justify-between ${
                  isSelectedAsRoomEvent
                    ? 'border-primary ring-2 ring-primary/20 shadow-card'
                    : frontRunner
                    ? 'border-amber-400 shadow-md'
                    : 'border-border/80 shadow-xs hover:border-gray-300'
                }`}
              >
                {/* Poster & Badges Header */}
                <div className="relative aspect-[16/9] w-full overflow-hidden bg-gray-100">
                  <img
                    src={event.posterUrl}
                    alt={event.title}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />

                  {/* Top Badges */}
                  <div className="absolute top-3 left-3 flex flex-wrap gap-1.5 z-10">
                    {isSelectedAsRoomEvent && (
                      <span className="px-2.5 py-1 rounded-xl bg-primary text-white text-[10px] font-extrabold uppercase tracking-wider shadow-sm flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" />
                        Selected Choice
                      </span>
                    )}

                    {frontRunner && !isSelectedAsRoomEvent && (
                      <span className="px-2.5 py-1 rounded-xl bg-amber-500 text-white text-[10px] font-extrabold uppercase tracking-wider shadow-sm flex items-center gap-1">
                        <Crown className="w-3 h-3" />
                        Leading Choice
                      </span>
                    )}

                    <span className="px-2 py-0.5 rounded-lg bg-black/60 backdrop-blur-sm text-white text-[10px] font-bold">
                      {event.category.name}
                    </span>
                  </div>

                  {/* Bottom Image Info */}
                  <div className="absolute bottom-3 inset-x-3 text-white">
                    <h4 className="text-base font-extrabold line-clamp-1 leading-snug drop-shadow-sm">
                      {event.title}
                    </h4>
                    <p className="text-xs text-gray-200 mt-0.5 truncate">
                      {event.venue}, {event.city}
                    </p>
                  </div>
                </div>

                {/* Body Content */}
                <div className="p-5 space-y-4 flex-1 flex flex-col justify-between">
                  <div className="space-y-3">
                    {/* Meta info & budget validation */}
                    <div className="flex items-center justify-between text-xs pb-3 border-b border-border/60">
                      <div>
                        <span className="text-brandText-muted block text-[10px] uppercase font-bold">Starting Price</span>
                        <span className="text-base font-extrabold text-brandText">
                          {formatCurrency(event.startingPrice)}
                        </span>
                      </div>

                      <div className="text-right">
                        <span className="text-brandText-muted block text-[10px] uppercase font-bold">Fare Status</span>
                        <span className="text-xs font-bold text-emerald-600 inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Live Availability
                        </span>
                      </div>
                    </div>

                    <div className="text-xs text-brandText-secondary space-y-1">
                      <div className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-brandText-muted flex-shrink-0" />
                        <span>{event.dateTime}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-brandText-muted flex-shrink-0" />
                        <span className="truncate">{event.venue}</span>
                      </div>
                    </div>

                    {/* Voters Avatars */}
                    <div className="pt-2 flex items-center justify-between">
                      <span className="text-xs font-bold text-brandText">
                        {item.voteCount} {item.voteCount === 1 ? 'Vote' : 'Votes'}
                      </span>

                      <div className="flex items-center -space-x-1.5 overflow-hidden">
                        {item.voterMembers.map((voter) => (
                          <img
                            key={voter.id}
                            src={voter.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${voter.name}`}
                            alt={voter.name}
                            title={`${voter.name} voted`}
                            className="w-6 h-6 rounded-full object-cover ring-2 ring-white"
                          />
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Actions: Upvote & Host Finalize */}
                  <div className="pt-4 border-t border-border/60 flex items-center gap-2.5">
                    {/* Vote Toggle */}
                    <button
                      type="button"
                      onClick={() => handleVote(event.id)}
                      className={`flex-1 py-2.5 rounded-2xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 shadow-xs ${
                        item.hasVoted
                          ? 'bg-rose-50 border border-rose-300 text-rose-600 hover:bg-rose-100'
                          : 'bg-gray-100 hover:bg-gray-200 text-brandText'
                      }`}
                    >
                      <Heart
                        className={`w-4 h-4 ${item.hasVoted ? 'fill-rose-500 text-rose-500' : 'text-brandText-secondary'}`}
                      />
                      <span>{item.hasVoted ? 'Voted' : 'Upvote'}</span>
                    </button>

                    {/* Host Select Event Button */}
                    {isHost && !isSelectedAsRoomEvent && (
                      <button
                        type="button"
                        onClick={() => handleSelectOfficialEvent(event.id, event.title)}
                        className="flex-1 py-2.5 rounded-2xl bg-primary hover:bg-primary-hover text-white text-xs font-bold shadow-md shadow-primary/20 transition-all flex items-center justify-center gap-1"
                      >
                        <Crown className="w-3.5 h-3.5" />
                        <span>Select Choice</span>
                      </button>
                    )}

                    {isSelectedAsRoomEvent && (
                      <span className="flex-1 py-2.5 rounded-2xl bg-emerald-50 text-emerald-700 text-xs font-extrabold flex items-center justify-center gap-1 text-center border border-emerald-200">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        <span>Official Event</span>
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Suggest Event Modal */}
      <SuggestEventModal
        isOpen={suggestModalOpen}
        onClose={() => setSuggestModalOpen(false)}
        roomId={room.id}
      />
    </div>
  );
}
