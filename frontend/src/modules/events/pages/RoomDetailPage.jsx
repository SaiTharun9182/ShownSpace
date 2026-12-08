import React, { useState, useEffect } from 'react';
import { useParams, Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Users,
  Vote,
  Armchair,
  CreditCard,
  MessageSquare,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  QrCode,
  Layers,
  ChevronRight
} from 'lucide-react';
import { useRoomsStore } from '../store/roomsStore';
import { useAppStore } from '../store/appStore';
import { RoomHeader } from '../components/rooms/RoomHeader';
import { RoomMembersPanel } from '../components/rooms/RoomMembersPanel';
import { RoomOverviewTab } from '../components/rooms/tabs/RoomOverviewTab';
import { RoomEventsTab } from '../components/rooms/tabs/RoomEventsTab';
import { RoomSeatPlannerTab } from '../components/rooms/tabs/RoomSeatPlannerTab';
import { RoomPaymentsTab } from '../components/rooms/tabs/RoomPaymentsTab';
import { RoomActivityTab } from '../components/rooms/tabs/RoomActivityTab';
import { RoomConfirmedView } from '../components/rooms/RoomConfirmedView';

export function RoomDetailPage() {
  const { roomId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const { getRoomById, joinRoomByCode } = useRoomsStore();
  const { demoUser, addToast } = useAppStore();

  const [activeTab, setActiveTab] = useState(searchParams.get('tab') || 'overview');
  const [viewConfirmedTickets, setViewConfirmedTickets] = useState(true);

  const room = getRoomById(roomId);

  // Auto-join if code is in query string
  useEffect(() => {
    const inviteCode = searchParams.get('code');
    if (inviteCode && room) {
      joinRoomByCode(inviteCode, demoUser);
    }
  }, [roomId, searchParams, room]);

  if (!room) {
    return (
      <div className="py-20 text-center space-y-4 max-w-md mx-auto">
        <div className="w-16 h-16 rounded-3xl bg-rose-50 text-rose-500 mx-auto flex items-center justify-center">
          <AlertCircle className="w-8 h-8" />
        </div>
        <h2 className="text-2xl font-bold text-brandText">Room Not Found</h2>
        <p className="text-xs text-brandText-secondary leading-relaxed">
          The booking room you are trying to view does not exist or may have been deleted.
        </p>
        <div className="pt-2">
          <Link
            to="/events"
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-hover transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Return to Events</span>
          </Link>
        </div>
      </div>
    );
  }

  const isConfirmed = room.status === 'confirmed';

  const tabs = [
    { id: 'overview', label: 'Overview', icon: Sparkles },
    { id: 'events', label: 'Events & Votes', icon: Vote, count: room.shortlist.length },
    { id: 'seats', label: 'Seat Planner', icon: Armchair, count: room.seats.length },
    { id: 'payments', label: 'Squad Payment', icon: CreditCard },
    { id: 'activity', label: 'Activity & Chat', icon: MessageSquare, count: room.messages.length }
  ];

  return (
    <div className="space-y-6 pb-16">
      {/* Back Link */}
      <div>
        <Link
          to="/events?tab=shared-booking"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-brandText-secondary hover:text-primary transition-colors mb-2"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Events (Shared Booking)</span>
        </Link>
      </div>

      {/* Room Header Banner */}
      <RoomHeader room={room} />

      {/* If Confirmed, Banner to toggle passes vs workspace tabs */}
      {isConfirmed && (
        <div className="flex items-center justify-between p-3.5 bg-emerald-50 rounded-2xl border border-emerald-200 text-xs">
          <span className="font-bold text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>This room has been confirmed! Digital attendee passes are ready.</span>
          </span>

          <button
            type="button"
            onClick={() => setViewConfirmedTickets(!viewConfirmedTickets)}
            className="px-3 py-1 rounded-xl bg-emerald-600 text-white font-bold text-xs hover:bg-emerald-700 transition-colors shadow-2xs"
          >
            {viewConfirmedTickets ? 'View Room Workspace' : 'View Digital Passes'}
          </button>
        </div>
      )}

      {/* Confirmed Passes View OR Workspace Tabs */}
      {isConfirmed && viewConfirmedTickets ? (
        <RoomConfirmedView room={room} />
      ) : (
        <div className="space-y-6">
          {/* Navigation Tabs Bar */}
          <div className="bg-white rounded-2xl border border-border/80 p-1.5 shadow-xs flex items-center gap-1 overflow-x-auto scrollbar-none">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;

              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.id);
                    setSearchParams({ tab: tab.id });
                  }}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                    isActive
                      ? 'bg-primary text-white shadow-sm'
                      : 'text-brandText-secondary hover:text-brandText hover:bg-gray-50'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                  {tab.count !== undefined && (
                    <span
                      className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                        isActive
                          ? 'bg-white/20 text-white'
                          : 'bg-gray-100 text-brandText-muted'
                      }`}
                    >
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Tab Content & Sidebar Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
            {/* Active Tab Main Content */}
            <div className="lg:col-span-3">
              {activeTab === 'overview' && (
                <RoomOverviewTab room={room} onSwitchTab={(t) => setActiveTab(t)} />
              )}
              {activeTab === 'events' && <RoomEventsTab room={room} />}
              {activeTab === 'seats' && <RoomSeatPlannerTab room={room} />}
              {activeTab === 'payments' && (
                <RoomPaymentsTab
                  room={room}
                  onBookingConfirmed={() => setViewConfirmedTickets(true)}
                />
              )}
              {activeTab === 'activity' && <RoomActivityTab room={room} />}
            </div>

            {/* Right Sticky Sidebar: Members Panel */}
            <div className="lg:col-span-1 sticky top-24 space-y-6">
              <RoomMembersPanel room={room} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
