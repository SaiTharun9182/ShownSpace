import React from 'react';
import { Crown, Shield, User, Check, Clock, AlertCircle, Trash2, UserPlus, Armchair, DollarSign } from 'lucide-react';
import { formatCurrency } from '../../utils/currency';
import { useRoomsStore } from '../../store/roomsStore';
import { useAppStore } from '../../store/appStore';

export function RoomMembersPanel({ room }) {
  const { openInviteModal, leaveRoom, toggleMemberPaid } = useRoomsStore();
  const { demoUser, addToast } = useAppStore();

  if (!room) return null;

  const currentUserId = demoUser?.id || 'usr-veera';
  const isHost = room.members.find((m) => m.id === currentUserId)?.isHost;

  const handleLeave = (memberId) => {
    if (confirm('Are you sure you want to withdraw from this shared booking room?')) {
      leaveRoom(room.id, memberId);
      addToast({ title: 'Removed', message: 'Member withdrawn from room.', type: 'info' });
    }
  };

  return (
    <div className="bg-white rounded-3xl border border-border/80 shadow-card p-5 space-y-4">
      <div className="flex items-center justify-between pb-3 border-b border-border/70">
        <div>
          <h3 className="text-sm font-bold text-brandText tracking-tight">
            Room Members ({room.members.length} / {room.maxMembers})
          </h3>
          <p className="text-[11px] text-brandText-secondary mt-0.5">
            Roles, seat selections & payment status
          </p>
        </div>

        {room.members.length < room.maxMembers && (
          <button
            type="button"
            onClick={() => openInviteModal(room)}
            className="px-2.5 py-1 rounded-xl bg-primary-50 text-primary text-xs font-bold hover:bg-primary hover:text-white transition-all flex items-center gap-1"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Invite</span>
          </button>
        )}
      </div>

      {/* Members List */}
      <div className="space-y-2.5">
        {room.members.map((member) => {
          const isCurrentUser = member.id === currentUserId;

          return (
            <div
              key={member.id}
              className={`p-3 rounded-2xl border transition-all flex items-center justify-between gap-3 ${
                isCurrentUser
                  ? 'bg-primary-50/20 border-primary/30 shadow-xs'
                  : 'bg-white border-border/70 hover:border-gray-300'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="relative flex-shrink-0">
                  <img
                    src={member.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(member.name)}`}
                    alt={member.name}
                    className="w-9 h-9 rounded-full object-cover ring-2 ring-gray-100"
                  />
                  {member.isHost && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-amber-500 text-white flex items-center justify-center shadow-xs" title="Room Host">
                      <Crown className="w-2.5 h-2.5" />
                    </span>
                  )}
                </div>

                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-brandText truncate">
                      {member.name}
                    </span>
                    {isCurrentUser && (
                      <span className="text-[9px] bg-primary/10 text-primary font-bold px-1.5 py-0.2 rounded-full">
                        You
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 mt-0.5 text-[11px] text-brandText-secondary">
                    <span className="font-medium text-brandText-muted">{member.role}</span>
                    <span>•</span>
                    {member.assignedSeat ? (
                      <span className="inline-flex items-center gap-0.5 text-primary font-bold">
                        <Armchair className="w-3 h-3" />
                        Seat {member.assignedSeat}
                      </span>
                    ) : (
                      <span className="text-brandText-muted italic">No seat</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Status and contribution */}
              <div className="flex items-center gap-2.5 flex-shrink-0">
                <div className="text-right">
                  <span className="text-xs font-extrabold text-brandText block">
                    {formatCurrency(member.contribution || 0)}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      member.status === 'invited'
                        ? 'bg-amber-100 text-amber-800'
                        : member.isPaid
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-rose-100 text-rose-800'
                    }`}
                  >
                    {member.status === 'invited' ? 'Pending Invite' : member.isPaid ? 'Paid' : 'Unpaid'}
                  </span>
                </div>

                {/* Host controls or Leave Room action */}
                {(isHost || isCurrentUser) && !member.isHost && (
                  <button
                    type="button"
                    onClick={() => handleLeave(member.id)}
                    className="p-1.5 rounded-lg text-brandText-muted hover:text-rose-600 hover:bg-rose-50 transition-colors"
                    title={isCurrentUser ? 'Leave Room' : 'Remove Member'}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
