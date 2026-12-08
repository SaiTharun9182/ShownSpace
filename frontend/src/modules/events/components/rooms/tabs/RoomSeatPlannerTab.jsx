import React, { useState } from 'react';
import {
  Armchair,
  Check,
  X,
  Users,
  Sparkles,
  Info,
  DollarSign,
  ChevronDown,
  RotateCcw,
  ShieldCheck
} from 'lucide-react';
import { MOCK_EVENTS } from '../../../data/events';
import { formatCurrency } from '../../../utils/currency';
import { useRoomsStore } from '../../../store/roomsStore';
import { useAppStore } from '../../../store/appStore';

export function RoomSeatPlannerTab({ room }) {
  const { assignSeat, unassignSeat } = useRoomsStore();
  const { demoUser, addToast } = useAppStore();

  const selectedEvent = MOCK_EVENTS.find((e) => e.id === room.selectedEventId) || MOCK_EVENTS[0];
  const seatBasePrice = selectedEvent?.startingPrice || 999;

  const currentUserId = demoUser?.id || 'usr-veera';
  const [activeAssignMemberId, setActiveAssignMemberId] = useState(currentUserId);

  if (!room) return null;

  // Grid layout config: Rows A-F, Seats 1-8
  const rows = ['A', 'B', 'C', 'D', 'E', 'F'];
  const seatsPerRow = 8;

  // Static unavailable / already booked seats for realistic cinema feel
  const unavailableSeatIds = ['A7', 'A8', 'B1', 'B8', 'D4', 'D5', 'F1', 'F2'];

  const getSeatInfo = (seatId) => {
    return room.seats.find((s) => s.id === seatId) || null;
  };

  const handleSeatClick = (row, num) => {
    const seatId = `${row}${num}`;

    if (unavailableSeatIds.includes(seatId)) {
      addToast({
        title: 'Seat Unavailable',
        message: 'This seat is already booked by another patron.',
        type: 'info'
      });
      return;
    }

    const currentAssigned = getSeatInfo(seatId);

    if (currentAssigned) {
      // If clicked, unassign
      unassignSeat(room.id, seatId);
      addToast({
        title: 'Seat Unassigned',
        message: `Seat ${seatId} was released.`,
        type: 'info'
      });
    } else {
      // Assign to selected member
      assignSeat(room.id, seatId, row, num, activeAssignMemberId, seatBasePrice);
      const member = room.members.find((m) => m.id === activeAssignMemberId);
      addToast({
        title: 'Seat Assigned!',
        message: `Seat ${seatId} allocated to ${member?.name || 'Member'}.`,
        type: 'success'
      });
    }
  };

  // Smart Adjacent Seat Suggester
  const handleSuggestAdjacent = () => {
    const needed = room.members.length;
    let foundConsecutive = [];

    // Scan available rows
    for (const r of ['C', 'B', 'D', 'E']) {
      let streak = [];
      for (let num = 1; num <= seatsPerRow; num++) {
        const id = `${r}${num}`;
        if (!unavailableSeatIds.includes(id) && !room.seats.some((s) => s.id === id)) {
          streak.push({ row: r, num });
          if (streak.length === needed) {
            foundConsecutive = streak;
            break;
          }
        } else {
          streak = [];
        }
      }
      if (foundConsecutive.length === needed) break;
    }

    if (foundConsecutive.length > 0) {
      foundConsecutive.forEach((seat, idx) => {
        if (room.members[idx]) {
          assignSeat(room.id, `${seat.row}${seat.num}`, seat.row, seat.num, room.members[idx].id, seatBasePrice);
        }
      });
      addToast({
        title: 'Adjacent Seats Reserved!',
        message: `Found ${needed} adjacent seats in Row ${foundConsecutive[0].row} for your squad!`,
        type: 'success'
      });
    } else {
      addToast({
        title: 'No contiguous block found',
        message: 'Please manually tap available seats to arrange your squad.',
        type: 'info'
      });
    }
  };

  const totalSeatsPrice = room.seats.reduce((acc, s) => acc + (s.price || seatBasePrice), 0);

  return (
    <div className="space-y-6">
      {/* Top Banner & Member Selector */}
      <div className="bg-white rounded-3xl border border-border/80 shadow-card p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-bold text-brandText flex items-center gap-2">
            <Armchair className="w-5 h-5 text-primary" />
            <span>Interactive Seat Coordination</span>
          </h3>
          <p className="text-xs text-brandText-secondary mt-0.5">
            Tap seats to assign members. Pick seats side-by-side so your squad sits together.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start md:self-auto">
          {/* Smart Adjacent Picker Button */}
          <button
            type="button"
            onClick={handleSuggestAdjacent}
            className="px-3.5 py-2 rounded-2xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold shadow-sm transition-all flex items-center gap-1.5"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Find {room.members.length} Adjacent Seats</span>
          </button>
        </div>
      </div>

      {/* Main Seat Canvas & Member Assignee Bar */}
      <div className="bg-white rounded-3xl border border-border/80 shadow-card p-6 sm:p-8 space-y-8">
        {/* Active Member Selection Pill Strip */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-border/60">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-brandText">
              Currently Assigning To:
            </span>
            <p className="text-[11px] text-brandText-secondary">Select which friend to assign when clicking a seat</p>
          </div>

          <div className="flex flex-wrap gap-2">
            {room.members.map((m) => {
              const isSelectedAssignee = m.id === activeAssignMemberId;
              const hasSeat = room.seats.find((s) => s.memberId === m.id);

              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setActiveAssignMemberId(m.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 border ${
                    isSelectedAssignee
                      ? 'bg-primary text-white border-primary shadow-xs ring-2 ring-primary/20'
                      : hasSeat
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      : 'bg-gray-100 text-brandText border-transparent hover:bg-gray-200'
                  }`}
                >
                  <img
                    src={m.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${m.name}`}
                    alt={m.name}
                    className="w-4 h-4 rounded-full object-cover"
                  />
                  <span>{m.name.split(' ')[0]}</span>
                  {hasSeat && (
                    <span className="text-[10px] font-mono bg-white/40 px-1 rounded">
                      {hasSeat.id}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Stage / Screen Orientation Bar */}
        <div className="w-full max-w-xl mx-auto text-center space-y-2">
          <div className="h-2.5 w-full bg-gradient-to-r from-transparent via-primary to-transparent rounded-full opacity-60 shadow-lg shadow-primary/20" />
          <span className="text-[10px] sm:text-xs font-extrabold uppercase tracking-widest text-brandText-muted block">
            STAGE / SCREEN THIS WAY
          </span>
        </div>

        {/* Seat Matrix */}
        <div className="max-w-2xl mx-auto overflow-x-auto pb-4 pt-2">
          <div className="min-w-[420px] space-y-3">
            {rows.map((row) => (
              <div key={row} className="flex items-center justify-center gap-2 sm:gap-3">
                {/* Row label */}
                <span className="w-6 text-center text-xs font-bold text-brandText-muted">
                  {row}
                </span>

                {/* Left bank (1-4) */}
                <div className="flex items-center gap-1.5 sm:gap-2">
                  {[1, 2, 3, 4].map((num) => {
                    const seatId = `${row}${num}`;
                    const isUnavailable = unavailableSeatIds.includes(seatId);
                    const assigned = getSeatInfo(seatId);
                    const assignedMember = assigned
                      ? room.members.find((m) => m.id === assigned.memberId)
                      : null;

                    return (
                      <button
                        key={seatId}
                        type="button"
                        onClick={() => handleSeatClick(row, num)}
                        title={
                          isUnavailable
                            ? `Seat ${seatId} (Unavailable)`
                            : assignedMember
                            ? `Seat ${seatId} assigned to ${assignedMember.name}`
                            : `Seat ${seatId} (Available • ${formatCurrency(seatBasePrice)})`
                        }
                        className={`relative w-8 h-8 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center text-[10px] font-mono font-bold transition-all ${
                          isUnavailable
                            ? 'bg-gray-200 text-gray-400 cursor-not-allowed border border-gray-300'
                            : assigned
                            ? 'bg-primary text-white shadow-md shadow-primary/30 ring-2 ring-primary/40 scale-105'
                            : 'bg-white border border-border/80 text-brandText hover:border-primary hover:text-primary hover:bg-primary-50/20'
                        }`}
                      >
                        {assigned ? (
                          <span className="text-[9px] font-extrabold truncate px-0.5">
                            {assignedMember ? assignedMember.name.slice(0, 2).toUpperCase() : num}
                          </span>
                        ) : (
                          num
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Aisle spacer */}
                <div className="w-6 sm:w-8 text-center text-[10px] text-brandText-muted font-mono">
                  •
                </div>

                {/* Right bank (5-8) */}
                <div className="flex items-center gap-1.5 sm:gap-2">
                  {[5, 6, 7, 8].map((num) => {
                    const seatId = `${row}${num}`;
                    const isUnavailable = unavailableSeatIds.includes(seatId);
                    const assigned = getSeatInfo(seatId);
                    const assignedMember = assigned
                      ? room.members.find((m) => m.id === assigned.memberId)
                      : null;

                    return (
                      <button
                        key={seatId}
                        type="button"
                        onClick={() => handleSeatClick(row, num)}
                        title={
                          isUnavailable
                            ? `Seat ${seatId} (Unavailable)`
                            : assignedMember
                            ? `Seat ${seatId} assigned to ${assignedMember.name}`
                            : `Seat ${seatId} (Available • ${formatCurrency(seatBasePrice)})`
                        }
                        className={`relative w-8 h-8 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center text-[10px] font-mono font-bold transition-all ${
                          isUnavailable
                            ? 'bg-gray-200 text-gray-400 cursor-not-allowed border border-gray-300'
                            : assigned
                            ? 'bg-primary text-white shadow-md shadow-primary/30 ring-2 ring-primary/40 scale-105'
                            : 'bg-white border border-border/80 text-brandText hover:border-primary hover:text-primary hover:bg-primary-50/20'
                        }`}
                      >
                        {assigned ? (
                          <span className="text-[9px] font-extrabold truncate px-0.5">
                            {assignedMember ? assignedMember.name.slice(0, 2).toUpperCase() : num}
                          </span>
                        ) : (
                          num
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center justify-center gap-6 pt-4 border-t border-border/60 text-xs text-brandText-secondary">
          <div className="flex items-center gap-2">
            <span className="w-4 h-4 rounded-md bg-white border border-border" />
            <span>Available</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-4 h-4 rounded-md bg-primary shadow-xs" />
            <span>Assigned to Member</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-4 h-4 rounded-md bg-gray-200 border border-gray-300" />
            <span>Unavailable / Booked</span>
          </div>
        </div>

        {/* Pricing & Selection Summary Bar */}
        <div className="p-4 rounded-2xl bg-gray-50/80 border border-border/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-bold text-brandText block">
              Seats Selected: {room.seats.length} of {room.members.length} Squad Members
            </span>
            <div className="flex flex-wrap gap-2 mt-1 text-xs">
              {room.seats.map((s) => {
                const member = room.members.find((m) => m.id === s.memberId);
                return (
                  <span
                    key={s.id}
                    className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-white border border-border text-xs font-bold text-brandText shadow-2xs"
                  >
                    <span>{s.id}:</span>
                    <span className="text-primary font-normal">{member?.name.split(' ')[0]}</span>
                    <button
                      type="button"
                      onClick={() => unassignSeat(room.id, s.id)}
                      className="ml-1 text-brandText-muted hover:text-rose-600"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                );
              })}
            </div>
          </div>

          <div className="text-right flex-shrink-0">
            <span className="text-[10px] uppercase font-bold text-brandText-muted block">Seats Subtotal</span>
            <span className="text-lg font-black text-brandText">
              {formatCurrency(totalSeatsPrice)}
            </span>
          </div>
        </div>

        {/* Prototype Distinction Notice */}
        <div className="p-3 rounded-2xl bg-amber-50/60 border border-amber-200/70 text-xs text-amber-900 flex items-start gap-2">
          <Info className="w-4 h-4 text-amber-700 flex-shrink-0 mt-0.5" />
          <p className="leading-relaxed text-[11px]">
            <strong>Interactive Prototype Notice:</strong> Seat coordination simulates adjacent seating for collaborative room planning. Actual inventory reservation takes place when the host confirms the group order.
          </p>
        </div>
      </div>
    </div>
  );
}
