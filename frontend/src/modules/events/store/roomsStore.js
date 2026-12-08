import { create } from 'zustand';
import { MOCK_EVENTS } from '../data/events';

// Safe localStorage access
const getLocalStorage = (key, fallback) => {
  if (typeof window === 'undefined') return fallback;
  try {
    const val = localStorage.getItem(key);
    return val ? JSON.parse(val) : fallback;
  } catch (err) {
    return fallback;
  }
};

const setLocalStorage = (key, val) => {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch (err) {}
};

const ROOMS_STORAGE_KEY = 'ziniworld_booking_rooms';
const LEGACY_STORAGE_KEY = 'ziniworld_booking_rooms';

// Initial default rooms to make the feature immediately active and rich
const INITIAL_ROOMS = [
  {
    id: 'room-hyd-squad-891',
    name: 'Weekend Arena Festival Squad',
    code: 'ZINI-7842',
    status: 'voting', // planning | voting | ready_to_book | payment_pending | confirmed | expired | cancelled
    bookingType: 'Event',
    showtime: '5:00 PM',
    venue: 'GMC Balayogi Stadium, Gachibowli',
    isPrivate: true,
    createdAt: Date.now() - 3600000 * 5,
    deadline: new Date(Date.now() + 3600000 * 20).toISOString(),
    maxMembers: 6,
    budgetPerPerson: 2500,
    paymentMode: 'split_payment', // 'pay_for_everyone' | 'split_payment'
    splitMode: 'equal', // backward compatibility
    bookingStatus: 'voting', // planning | awaiting_payment | confirmed | cancelled
    paymentStatus: 'pending', // pending | partially_paid | paid | failed | refunded
    selectedEventId: 'evt-hyd-01',
    shortlist: [
      {
        eventId: 'evt-hyd-01',
        votes: ['usr-veera', 'usr-ananya', 'usr-priya'],
        suggestedBy: 'usr-veera',
        suggestedAt: Date.now() - 3600000 * 4
      },
      {
        eventId: 'evt-hyd-07',
        votes: ['usr-rohan'],
        suggestedBy: 'usr-rohan',
        suggestedAt: Date.now() - 3600000 * 3
      }
    ],
    members: [
      {
        id: 'usr-veera',
        name: 'Veera Reddy',
        email: 'veera.reddy@ziniworld.demo',
        role: 'Host',
        isHost: true,
        avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80',
        status: 'confirmed',
        assignedSeat: 'B4',
        contribution: 1499,
        isPaid: true
      },
      {
        id: 'usr-ananya',
        name: 'Ananya Sharma',
        email: 'ananya.s@gmail.com',
        role: 'Organizer',
        isHost: false,
        avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=200&q=80',
        status: 'confirmed',
        assignedSeat: 'B5',
        contribution: 1499,
        isPaid: true
      },
      {
        id: 'usr-priya',
        name: 'Priya Das',
        email: 'priya.das@yahoo.com',
        role: 'Member',
        isHost: false,
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
        status: 'confirmed',
        assignedSeat: 'B6',
        contribution: 1499,
        isPaid: false
      },
      {
        id: 'usr-rohan',
        name: 'Rohan Mehta',
        email: 'rohan.m@outlook.com',
        role: 'Member',
        isHost: false,
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80',
        status: 'invited',
        assignedSeat: null,
        contribution: 1499,
        isPaid: false
      }
    ],
    seats: [
      { id: 'B4', row: 'B', num: 4, memberId: 'usr-veera', price: 1499 },
      { id: 'B5', row: 'B', num: 5, memberId: 'usr-ananya', price: 1499 },
      { id: 'B6', row: 'B', num: 6, memberId: 'usr-priya', price: 1499 }
    ],
    messages: [
      {
        id: 'msg-1',
        memberId: 'usr-veera',
        memberName: 'Veera Reddy',
        avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80',
        text: 'Hey everyone! Created this booking room so we can coordinate Sunburn Reloaded together. Please cast your votes and pick seats!',
        timestamp: Date.now() - 14400000,
        isPinned: true
      },
      {
        id: 'msg-2',
        memberId: 'usr-ananya',
        memberName: 'Ananya Sharma',
        avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=200&q=80',
        text: 'I voted for Sunburn! GA Arena early bird is 1499, which fits well within our 2500 budget.',
        timestamp: Date.now() - 10800000,
        isPinned: false
      },
      {
        id: 'msg-3',
        memberId: 'system',
        memberName: 'Tendy & Trendy Tickets Bot',
        avatar: null,
        text: 'Priya Das joined the room via invitation code.',
        timestamp: Date.now() - 7200000,
        isSystem: true
      },
      {
        id: 'msg-4',
        memberId: 'usr-priya',
        memberName: 'Priya Das',
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
        text: 'I picked seat B6 right next to Ananya in Row B! Let me know when we proceed to checkout.',
        timestamp: Date.now() - 3600000,
        isPinned: false
      }
    ],
    pinnedAnnouncement: 'Final voting deadline is tonight. The host will confirm ticket hold once all members confirm their pass.'
  },
  {
    id: 'room-hyd-comedy-412',
    name: 'Zakir Khan Papa Kehte Hain Gang',
    code: 'ZINI-3091',
    status: 'ready_to_book',
    bookingType: 'Show',
    showtime: '7:30 PM',
    venue: 'Shilpakala Vedika, Hitec City',
    isPrivate: true,
    createdAt: Date.now() - 3600000 * 24,
    deadline: new Date(Date.now() + 3600000 * 6).toISOString(),
    maxMembers: 4,
    budgetPerPerson: 1800,
    splitMode: 'equal',
    selectedEventId: 'evt-hyd-02',
    shortlist: [
      {
        eventId: 'evt-hyd-02',
        votes: ['usr-veera', 'usr-siddharth', 'usr-neha'],
        suggestedBy: 'usr-veera',
        suggestedAt: Date.now() - 3600000 * 20
      }
    ],
    members: [
      {
        id: 'usr-veera',
        name: 'Veera Reddy',
        email: 'veera.reddy@ziniworld.demo',
        role: 'Host',
        isHost: true,
        avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80',
        status: 'confirmed',
        assignedSeat: 'C4',
        contribution: 999,
        isPaid: true
      },
      {
        id: 'usr-siddharth',
        name: 'Siddharth Rao',
        email: 'siddharth.r@live.com',
        role: 'Member',
        isHost: false,
        avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=200&q=80',
        status: 'confirmed',
        assignedSeat: 'C5',
        contribution: 999,
        isPaid: true
      },
      {
        id: 'usr-neha',
        name: 'Neha Kapoor',
        email: 'neha.k@gmail.com',
        role: 'Member',
        isHost: false,
        avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=200&q=80',
        status: 'confirmed',
        assignedSeat: 'C6',
        contribution: 999,
        isPaid: false
      }
    ],
    seats: [
      { id: 'C4', row: 'C', num: 4, memberId: 'usr-veera', price: 999 },
      { id: 'C5', row: 'C', num: 5, memberId: 'usr-siddharth', price: 999 },
      { id: 'C6', row: 'C', num: 6, memberId: 'usr-neha', price: 999 }
    ],
    messages: [
      {
        id: 'msg-c1',
        memberId: 'usr-veera',
        memberName: 'Veera Reddy',
        avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80',
        text: 'Balcony Row C (C4, C5, C6) chosen. Neha please mark your share paid so I can finalize the booking!',
        timestamp: Date.now() - 7200000,
        isPinned: true
      }
    ],
    pinnedAnnouncement: 'Seats C4, C5, C6 are selected. Ready for final group checkout!'
  },
  {
    id: 'room-hyd-movie-105',
    name: 'Interstellar IMAX Rooftop Crew',
    code: 'ZINI-9921',
    status: 'confirmed',
    bookingType: 'Movie',
    showtime: '9:45 PM',
    venue: 'OneGolf Rooftop Cinema, Financial District',
    isPrivate: true,
    createdAt: Date.now() - 3600000 * 48,
    deadline: new Date(Date.now() - 3600000 * 2).toISOString(),
    maxMembers: 3,
    budgetPerPerson: 1000,
    splitMode: 'equal',
    selectedEventId: 'evt-hyd-11',
    confirmedBooking: {
      bookingReference: 'ZW-ROOM-98214',
      bookedAt: 'Today • 2:15 PM',
      totalPaid: 2307, // 3 * 650 + GST
      paymentMethod: 'UPI Group Pay (Demo)',
      qrCodeData: 'ZINIWORLD-SHARED-BOOKING-98214'
    },
    shortlist: [
      {
        eventId: 'evt-hyd-11',
        votes: ['usr-veera', 'usr-ananya', 'usr-rohan'],
        suggestedBy: 'usr-veera',
        suggestedAt: Date.now() - 3600000 * 45
      }
    ],
    members: [
      {
        id: 'usr-veera',
        name: 'Veera Reddy',
        email: 'veera.reddy@ziniworld.demo',
        role: 'Host',
        isHost: true,
        avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80',
        status: 'confirmed',
        assignedSeat: 'A1',
        contribution: 769,
        isPaid: true
      },
      {
        id: 'usr-ananya',
        name: 'Ananya Sharma',
        email: 'ananya.s@gmail.com',
        role: 'Member',
        isHost: false,
        avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=200&q=80',
        status: 'confirmed',
        assignedSeat: 'A2',
        contribution: 769,
        isPaid: true
      },
      {
        id: 'usr-rohan',
        name: 'Rohan Mehta',
        email: 'rohan.m@outlook.com',
        role: 'Member',
        isHost: false,
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80',
        status: 'confirmed',
        assignedSeat: 'A3',
        contribution: 769,
        isPaid: true
      }
    ],
    seats: [
      { id: 'A1', row: 'A', num: 1, memberId: 'usr-veera', price: 650 },
      { id: 'A2', row: 'A', num: 2, memberId: 'usr-ananya', price: 650 },
      { id: 'A3', row: 'A', num: 3, memberId: 'usr-rohan', price: 650 }
    ],
    messages: [
      {
        id: 'msg-m1',
        memberId: 'system',
        memberName: 'Tendy & Trendy Tickets System',
        avatar: null,
        text: '🎉 Booking Confirmed! Digital passes with individual QR codes have been issued for all 3 members.',
        timestamp: Date.now() - 3600000 * 2,
        isSystem: true
      }
    ],
    pinnedAnnouncement: 'All tickets confirmed! Show your QR code passes at OneGolf Rooftop reception on entry.'
  },
  {
    id: 'room-hyd-indie-204',
    name: 'Hyderabad Indie Short Film Gala',
    code: 'ZINI-4109',
    status: 'planning',
    bookingType: 'Short Film',
    showtime: '5:30 PM',
    venue: 'Lamakaan Cultural Space Amphitheatre',
    isPrivate: true,
    createdAt: Date.now() - 3600000 * 3,
    deadline: new Date(Date.now() + 3600000 * 30).toISOString(),
    maxMembers: 5,
    budgetPerPerson: 750,
    splitMode: 'equal',
    selectedEventId: 'evt-hyd-13',
    shortlist: [
      {
        eventId: 'evt-hyd-13',
        votes: ['usr-ananya'],
        suggestedBy: 'usr-ananya',
        suggestedAt: Date.now() - 3600000 * 3
      }
    ],
    members: [
      {
        id: 'usr-ananya',
        name: 'Ananya Sharma',
        email: 'ananya.s@gmail.com',
        role: 'Host',
        isHost: true,
        avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=200&q=80',
        status: 'confirmed',
        assignedSeat: null,
        contribution: 350,
        isPaid: true
      },
      {
        id: 'usr-veera',
        name: 'Veera Reddy',
        email: 'veera.reddy@ziniworld.demo',
        role: 'Member',
        isHost: false,
        avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80',
        status: 'invited',
        assignedSeat: null,
        contribution: 350,
        isPaid: false
      }
    ],
    seats: [],
    messages: [
      {
        id: 'msg-sf1',
        memberId: 'usr-ananya',
        memberName: 'Ananya Sharma',
        avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=200&q=80',
        text: 'Invited Veera to check out the short film festival! Let me know if you are in.',
        timestamp: Date.now() - 3600000 * 2,
        isPinned: true
      }
    ],
    pinnedAnnouncement: 'Pending RSVPs. Join code is ZINI-4109.'
  }
];

export const useRoomsStore = create((set, get) => ({
  rooms: getLocalStorage('ziniworld_booking_rooms', INITIAL_ROOMS),

  // Modals state
  createModalOpen: false,
  createModalEvent: null, // pre-selected event if opened from an event card/page
  createModalTier: null,  // pre-selected ticket/seat tier if passed
  inviteModalOpen: false,
  activeInviteRoom: null,
  joinModalOpen: false,

  openCreateModal: (event = null, tier = null) => set({ createModalOpen: true, createModalEvent: event, createModalTier: tier }),
  closeCreateModal: () => set({ createModalOpen: false, createModalEvent: null, createModalTier: null }),

  openInviteModal: (room) => set({ inviteModalOpen: true, activeInviteRoom: room }),
  closeInviteModal: () => set({ inviteModalOpen: false, activeInviteRoom: null }),

  openJoinModal: () => set({ joinModalOpen: true }),
  closeJoinModal: () => set({ joinModalOpen: false }),

  // Room getter
  getRoomById: (id) => {
    return get().rooms.find((r) => r.id === id) || null;
  },

  getRoomByCode: (code) => {
    if (!code) return null;
    return get().rooms.find((r) => r.code.toUpperCase() === code.trim().toUpperCase()) || null;
  },

  // Confirm Shared Booking directly from the simplified 5-step wizard
  confirmSharedBooking: ({
    event,
    members = [],
    selectedTier,
    selectedSeats = [],
    fareDetails,
    paymentMode = 'pay_for_everyone',
    paymentMethod = 'UPI (Instant Demo)'
  }) => {
    const roomId = `room-sb-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 6)}`;
    const bookingRef = `ZW-SB-${Math.floor(10000 + Math.random() * 90000)}`;
    const roomCode = `ZINI-${Math.floor(1000 + Math.random() * 9000)}`;

    const confirmedMembers = members.map((m, idx) => ({
      ...m,
      status: 'confirmed',
      assignedSeat: selectedSeats[idx]?.id || `B${idx + 4}`,
      contribution: paymentMode === 'pay_for_everyone'
        ? (m.isHost ? fareDetails.totalFare : 0)
        : (m.calculatedShare || Math.round(fareDetails.totalFare / members.length)),
      isPaid: true
    }));

    const confirmedRoom = {
      id: roomId,
      name: `${event?.title?.split(':')[0] || 'Event'} Squad`,
      code: roomCode,
      status: 'confirmed',
      bookingStatus: 'confirmed',
      paymentStatus: 'paid',
      paymentMode,
      selectedEventId: event?.id,
      venue: event?.venue || '',
      showtime: event?.dateTime || '7:00 PM',
      bookingType: 'Event',
      isPrivate: true,
      createdAt: Date.now(),
      confirmedBooking: {
        bookingReference: bookingRef,
        bookedAt: new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }),
        totalPaid: fareDetails.totalFare,
        fareDetails,
        paymentMethod,
        seatCategory: selectedTier?.name || 'Standard Seats',
        seats: selectedSeats.map((s) => s.id || s)
      },
      members: confirmedMembers,
      seats: selectedSeats.map((s, idx) => ({
        id: s.id || `B${idx + 4}`,
        row: s.row || 'B',
        num: s.num || (idx + 4),
        memberId: confirmedMembers[idx]?.id,
        price: selectedTier?.price || event?.startingPrice || 1499
      })),
      messages: [
        {
          id: `msg-${Date.now()}`,
          memberId: 'system',
          memberName: 'Tendy & Trendy Tickets Bot',
          avatar: null,
          text: `Shared Booking confirmed! Booking reference: ${bookingRef}. All passes issued.`,
          timestamp: Date.now(),
          isSystem: true
        }
      ],
      shortlist: [
        {
          eventId: event?.id,
          votes: confirmedMembers.map((m) => m.id),
          suggestedBy: confirmedMembers[0]?.id || 'usr-veera',
          suggestedAt: Date.now()
        }
      ]
    };

    const updated = [confirmedRoom, ...get().rooms];
    set({ rooms: updated });
    setLocalStorage(ROOMS_STORAGE_KEY, updated);

    return confirmedRoom;
  },

  // Create room
  createRoom: ({
    name,
    initialEventId,
    maxMembers = 6,
    budgetPerPerson = 2500,
    deadlineHours = 24,
    currentUser,
    bookingType = 'Event',
    showtime = '7:00 PM',
    venue = '',
    invitedEmails = [],
    paymentMode = 'pay_for_everyone'
  }) => {
    const roomId = `room-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 6)}`;
    const roomCode = `ZINI-${Math.floor(1000 + Math.random() * 9000)}`;

    const hostMember = {
      id: currentUser?.id || 'usr-veera',
      name: currentUser?.name || 'Veera Reddy',
      email: currentUser?.email || 'veera.reddy@ziniworld.demo',
      role: 'Host',
      isHost: true,
      avatar: currentUser?.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80',
      status: 'confirmed',
      assignedSeat: null,
      contribution: 0,
      isPaid: false
    };

    // Pre-populate any invited emails
    const initialMembers = [hostMember];
    if (Array.isArray(invitedEmails)) {
      invitedEmails.forEach((emailStr, idx) => {
        const clean = emailStr.trim();
        if (clean && clean.includes('@')) {
          const rawName = clean.split('@')[0];
          const formattedName = rawName.charAt(0).toUpperCase() + rawName.slice(1);
          initialMembers.push({
            id: `usr-inv-${Date.now()}-${idx}`,
            name: formattedName,
            email: clean,
            role: 'Member',
            isHost: false,
            avatar: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(formattedName)}`,
            status: 'invited',
            assignedSeat: null,
            contribution: Number(budgetPerPerson) || 2500,
            isPaid: false
          });
        }
      });
    }

    const newRoom = {
      id: roomId,
      name: name.trim() || 'My Event Booking Room',
      code: roomCode,
      status: 'planning',
      bookingType,
      showtime,
      venue,
      isPrivate: true,
      createdAt: Date.now(),
      deadline: new Date(Date.now() + deadlineHours * 3600000).toISOString(),
      maxMembers: Number(maxMembers) || 6,
      budgetPerPerson: Number(budgetPerPerson) || 2500,
      paymentMode,
      splitMode: paymentMode === 'pay_for_everyone' ? 'host_pays' : 'equal',
      bookingStatus: 'planning',
      paymentStatus: 'pending',
      selectedEventId: initialEventId || null,
      shortlist: initialEventId
        ? [
            {
              eventId: initialEventId,
              votes: [hostMember.id],
              suggestedBy: hostMember.id,
              suggestedAt: Date.now()
            }
          ]
        : [],
      members: initialMembers,
      seats: [],
      messages: [
        {
          id: `msg-${Date.now()}`,
          memberId: hostMember.id,
          memberName: hostMember.name,
          avatar: hostMember.avatar,
          text: `Welcome to ${name || 'the room'}! Let's invite friends, vote on our favorite events, and pick our seats together.`,
          timestamp: Date.now(),
          isPinned: true
        }
      ],
      pinnedAnnouncement: `Welcome! Join code is ${roomCode}. Cast your votes to decide our group experience.`
    };

    const updated = [newRoom, ...get().rooms];
    setLocalStorage('ziniworld_booking_rooms', updated);
    set({ rooms: updated });
    return newRoom;
  },

  // Update room partial
  updateRoom: (roomId, partial) => {
    const updated = get().rooms.map((r) => {
      if (r.id === roomId) {
        return { ...r, ...partial };
      }
      return r;
    });
    setLocalStorage('ziniworld_booking_rooms', updated);
    set({ rooms: updated });
  },

  // Delete room
  deleteRoom: (roomId) => {
    const updated = get().rooms.filter((r) => r.id !== roomId);
    setLocalStorage('ziniworld_booking_rooms', updated);
    set({ rooms: updated });
  },

  // Join Room by Code
  joinRoomByCode: (code, currentUser) => {
    const room = get().getRoomByCode(code);
    if (!room) {
      return { success: false, error: 'Invalid room invitation code. Please check and try again.' };
    }

    if (room.status === 'confirmed' || room.status === 'cancelled') {
      return { success: false, error: `This room is already ${room.status}. You cannot join.` };
    }

    const currentUserId = currentUser?.id || 'usr-veera';
    const alreadyMember = room.members.find((m) => m.id === currentUserId);
    if (alreadyMember) {
      return { success: true, room, message: 'You are already a member of this room!' };
    }

    if (room.members.length >= room.maxMembers) {
      return { success: false, error: 'This room has already reached its maximum group size limit.' };
    }

    const newMember = {
      id: currentUserId,
      name: currentUser?.name || 'Guest Explorer',
      email: currentUser?.email || 'guest@ziniworld.demo',
      role: 'Member',
      isHost: false,
      avatar: currentUser?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
      status: 'confirmed',
      assignedSeat: null,
      contribution: 0,
      isPaid: false
    };

    const sysMessage = {
      id: `msg-${Date.now()}`,
      memberId: 'system',
      memberName: 'Tendy & Trendy Tickets Bot',
      avatar: null,
      text: `${newMember.name} joined the room!`,
      timestamp: Date.now(),
      isSystem: true
    };

    const updatedRoom = {
      ...room,
      members: [...room.members, newMember],
      messages: [...room.messages, sysMessage]
    };

    const updated = get().rooms.map((r) => (r.id === room.id ? updatedRoom : r));
    setLocalStorage('ziniworld_booking_rooms', updated);
    set({ rooms: updated });

    return { success: true, room: updatedRoom };
  },

  // Invite member simulated
  inviteMemberByEmail: (roomId, email) => {
    const room = get().getRoomById(roomId);
    if (!room) return false;

    const dummyName = email.split('@')[0].replace(/[._]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
    const invitedMember = {
      id: `usr-inv-${Date.now()}`,
      name: dummyName,
      email: email.trim(),
      role: 'Member',
      isHost: false,
      avatar: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(dummyName)}`,
      status: 'invited',
      assignedSeat: null,
      contribution: 0,
      isPaid: false
    };

    const sysMessage = {
      id: `msg-${Date.now()}`,
      memberId: 'system',
      memberName: 'Tendy & Trendy Tickets Bot',
      avatar: null,
      text: `Invitation link sent to ${email.trim()} (Simulated).`,
      timestamp: Date.now(),
      isSystem: true
    };

    const updatedRoom = {
      ...room,
      members: [...room.members, invitedMember],
      messages: [...room.messages, sysMessage]
    };

    const updated = get().rooms.map((r) => (r.id === roomId ? updatedRoom : r));
    setLocalStorage('ziniworld_booking_rooms', updated);
    set({ rooms: updated });
    return true;
  },

  // Leave room
  leaveRoom: (roomId, memberId) => {
    const room = get().getRoomById(roomId);
    if (!room) return;

    const remainingMembers = room.members.filter((m) => m.id !== memberId);
    const remainingSeats = room.seats.filter((s) => s.memberId !== memberId);

    const updatedRoom = {
      ...room,
      members: remainingMembers,
      seats: remainingSeats
    };

    const updated = get().rooms.map((r) => (r.id === roomId ? updatedRoom : r));
    setLocalStorage('ziniworld_booking_rooms', updated);
    set({ rooms: updated });
  },

  // Vote on Event
  voteEvent: (roomId, eventId, memberId) => {
    const room = get().getRoomById(roomId);
    if (!room) return;

    const updatedShortlist = room.shortlist.map((item) => {
      if (item.eventId === eventId) {
        const hasVoted = item.votes.includes(memberId);
        const nextVotes = hasVoted
          ? item.votes.filter((id) => id !== memberId)
          : [...item.votes, memberId];
        return { ...item, votes: nextVotes };
      }
      return item;
    });

    // Check if status should update to voting
    const nextStatus = room.status === 'planning' ? 'voting' : room.status;

    const updatedRoom = {
      ...room,
      status: nextStatus,
      shortlist: updatedShortlist
    };

    const updated = get().rooms.map((r) => (r.id === roomId ? updatedRoom : r));
    setLocalStorage('ziniworld_booking_rooms', updated);
    set({ rooms: updated });
  },

  // Suggest Event into shortlist
  suggestEvent: (roomId, eventId, memberId) => {
    const room = get().getRoomById(roomId);
    if (!room) return;

    if (room.shortlist.some((item) => item.eventId === eventId)) {
      return false; // already in shortlist
    }

    const eventObj = MOCK_EVENTS.find((e) => e.id === eventId);
    const newEntry = {
      eventId,
      votes: [memberId],
      suggestedBy: memberId,
      suggestedAt: Date.now()
    };

    const sysMessage = {
      id: `msg-${Date.now()}`,
      memberId: 'system',
      memberName: 'Tendy & Trendy Tickets Bot',
      avatar: null,
      text: `Added "${eventObj?.title || 'an event'}" to the group shortlist for voting.`,
      timestamp: Date.now(),
      isSystem: true
    };

    const updatedRoom = {
      ...room,
      shortlist: [...room.shortlist, newEntry],
      messages: [...room.messages, sysMessage]
    };

    const updated = get().rooms.map((r) => (r.id === roomId ? updatedRoom : r));
    setLocalStorage('ziniworld_booking_rooms', updated);
    set({ rooms: updated });
    return true;
  },

  // Host Selects Event as the Official Room Event
  selectRoomEvent: (roomId, eventId) => {
    const room = get().getRoomById(roomId);
    if (!room) return;

    const eventObj = MOCK_EVENTS.find((e) => e.id === eventId);
    const basePrice = eventObj?.startingPrice || 999;

    // Recalculate member contributions based on basePrice
    const updatedMembers = room.members.map((m) => ({
      ...m,
      contribution: basePrice
    }));

    const sysMessage = {
      id: `msg-${Date.now()}`,
      memberId: 'system',
      memberName: 'Tendy & Trendy Tickets Bot',
      avatar: null,
      text: `Host finalized the event: "${eventObj?.title}". Seat planning and payment coordination are now active!`,
      timestamp: Date.now(),
      isSystem: true
    };

    const updatedRoom = {
      ...room,
      selectedEventId: eventId,
      status: 'ready_to_book',
      members: updatedMembers,
      seats: [], // Reset seats when event changes
      messages: [...room.messages, sysMessage]
    };

    const updated = get().rooms.map((r) => (r.id === roomId ? updatedRoom : r));
    setLocalStorage('ziniworld_booking_rooms', updated);
    set({ rooms: updated });
  },

  // Assign or unassign seat
  assignSeat: (roomId, seatId, row, num, memberId, price) => {
    const room = get().getRoomById(roomId);
    if (!room) return;

    // Remove any previous seat assigned to this member if 1 seat per member is enforced
    const filteredSeats = room.seats.filter((s) => s.id !== seatId && s.memberId !== memberId);
    const newSeat = { id: seatId, row, num, memberId, price: Number(price) || 999 };
    const nextSeats = [...filteredSeats, newSeat];

    // Update member's assignedSeat property
    const updatedMembers = room.members.map((m) => {
      if (m.id === memberId) {
        return { ...m, assignedSeat: seatId, contribution: Number(price) || m.contribution };
      }
      return m;
    });

    const updatedRoom = {
      ...room,
      seats: nextSeats,
      members: updatedMembers
    };

    const updated = get().rooms.map((r) => (r.id === roomId ? updatedRoom : r));
    setLocalStorage('ziniworld_booking_rooms', updated);
    set({ rooms: updated });
  },

  unassignSeat: (roomId, seatId) => {
    const room = get().getRoomById(roomId);
    if (!room) return;

    const targetSeat = room.seats.find((s) => s.id === seatId);
    const remainingSeats = room.seats.filter((s) => s.id !== seatId);

    const updatedMembers = room.members.map((m) => {
      if (targetSeat && m.id === targetSeat.memberId) {
        return { ...m, assignedSeat: null };
      }
      return m;
    });

    const updatedRoom = {
      ...room,
      seats: remainingSeats,
      members: updatedMembers
    };

    const updated = get().rooms.map((r) => (r.id === roomId ? updatedRoom : r));
    setLocalStorage('ziniworld_booking_rooms', updated);
    set({ rooms: updated });
  },

  // Set Payment Mode: 'pay_for_everyone' | 'split_payment'
  setPaymentMode: (roomId, paymentMode) => {
    const room = get().getRoomById(roomId);
    if (!room) return;
    if (room.status === 'confirmed') return; // Cannot modify payment mode once confirmed

    const updatedRoom = {
      ...room,
      paymentMode,
      splitMode: paymentMode === 'pay_for_everyone' ? 'host_pays' : 'equal'
    };
    const updated = get().rooms.map((r) => (r.id === roomId ? updatedRoom : r));
    setLocalStorage('ziniworld_booking_rooms', updated);
    set({ rooms: updated });
  },

  // Set Split Mode (backward compatibility)
  setSplitMode: (roomId, splitMode) => {
    const room = get().getRoomById(roomId);
    if (!room) return;
    if (room.status === 'confirmed') return;

    const paymentMode = splitMode === 'host_pays' ? 'pay_for_everyone' : 'split_payment';
    const updatedRoom = { ...room, splitMode, paymentMode };
    const updated = get().rooms.map((r) => (r.id === roomId ? updatedRoom : r));
    setLocalStorage('ziniworld_booking_rooms', updated);
    set({ rooms: updated });
  },

  // Update member contribution
  updateMemberContribution: (roomId, memberId, amount) => {
    const room = get().getRoomById(roomId);
    if (!room) return;

    const updatedMembers = room.members.map((m) => {
      if (m.id === memberId) {
        return { ...m, contribution: Number(amount) };
      }
      return m;
    });

    const updatedRoom = { ...room, members: updatedMembers };
    const updated = get().rooms.map((r) => (r.id === roomId ? updatedRoom : r));
    setLocalStorage('ziniworld_booking_rooms', updated);
    set({ rooms: updated });
  },

  // Toggle Member Paid status (Simulated demo payment)
  toggleMemberPaid: (roomId, memberId) => {
    const room = get().getRoomById(roomId);
    if (!room) return;
    if (room.status === 'confirmed') return;

    const updatedMembers = room.members.map((m) => {
      if (m.id === memberId) {
        const nextPaid = !m.isPaid;
        return {
          ...m,
          isPaid: nextPaid,
          paymentStatus: nextPaid ? 'paid' : 'pending'
        };
      }
      return m;
    });

    // Determine overall payment status
    const eligibleMembers = updatedMembers.filter((m) => m.isHost || m.status === 'confirmed' || m.status === 'joined');
    const allEligiblePaid = eligibleMembers.length > 0 && eligibleMembers.every((m) => m.isPaid);
    const anyEligiblePaid = eligibleMembers.some((m) => m.isPaid);

    const isHostPays = room.paymentMode === 'pay_for_everyone' || room.splitMode === 'host_pays';
    const hostMember = updatedMembers.find((m) => m.isHost);

    let nextPaymentStatus = 'pending';
    if (isHostPays) {
      nextPaymentStatus = hostMember?.isPaid ? 'paid' : 'pending';
    } else {
      if (allEligiblePaid) nextPaymentStatus = 'paid';
      else if (anyEligiblePaid) nextPaymentStatus = 'partially_paid';
    }

    const updatedRoom = {
      ...room,
      members: updatedMembers,
      paymentStatus: nextPaymentStatus,
      status: nextPaymentStatus === 'paid' ? 'ready_to_book' : room.status
    };
    const updated = get().rooms.map((r) => (r.id === roomId ? updatedRoom : r));
    setLocalStorage('ziniworld_booking_rooms', updated);
    set({ rooms: updated });
  },

  // Post Chat Message
  postMessage: (roomId, { text, member, isPinned = false }) => {
    const room = get().getRoomById(roomId);
    if (!room || !text.trim()) return;

    const newMessage = {
      id: `msg-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`,
      memberId: member.id,
      memberName: member.name,
      avatar: member.avatar,
      text: text.trim(),
      timestamp: Date.now(),
      isPinned
    };

    const updatedRoom = {
      ...room,
      messages: [...room.messages, newMessage]
    };

    const updated = get().rooms.map((r) => (r.id === roomId ? updatedRoom : r));
    setLocalStorage('ziniworld_booking_rooms', updated);
    set({ rooms: updated });
  },

  // Confirm Final Booking
  confirmFinalBooking: (roomId, { totalAmount, paymentMethod = 'UPI Group Pay (Demo)', bookingReference }) => {
    const room = get().getRoomById(roomId);
    if (!room) return null;

    const bookingRef = bookingReference || `ZW-SB-${Math.random().toString(36).substring(2, 10).toUpperCase()}`;

    const confirmedBooking = {
      bookingReference: bookingRef,
      bookedAt: 'Just Now',
      confirmedAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
      totalPaid: totalAmount,
      grandTotal: totalAmount,
      paymentMethod,
      bookingStatus: 'CONFIRMED',
      paymentStatus: 'SUCCESS',
      qrCodeData: `ZINIWORLD-SHARED-BOOKING-${bookingRef}`,
      canCancel: true,
      cancellationHoursRemaining: 24,
      isSquadBooking: true,
      roomId: room.id,
      roomName: room.name,
      roomCode: room.code,
      members: room.members,
      seats: room.seats ? room.seats.map((s) => s.id) : []
    };

    const sysMessage = {
      id: `msg-${Date.now()}`,
      memberId: 'system',
      memberName: 'Tendy & Trendy Tickets System',
      avatar: null,
      text: `🎉 Group Booking Officially Confirmed! Reference: #${bookingRef}. Digital tickets and passes are generated.`,
      timestamp: Date.now(),
      isSystem: true
    };

    // Mark all members paid & confirmed
    const updatedMembers = room.members.map((m) => ({
      ...m,
      isPaid: true,
      status: 'confirmed'
    }));

    const updatedRoom = {
      ...room,
      status: 'confirmed',
      confirmedBooking,
      members: updatedMembers,
      messages: [...room.messages, sysMessage]
    };

    const updated = get().rooms.map((r) => (r.id === roomId ? updatedRoom : r));
    setLocalStorage('ziniworld_booking_rooms', updated);
    set({ rooms: updated });
    return updatedRoom;
  },

  // Cancel Squad Booking with 24-hr refund policy
  cancelSquadBooking: (roomId, reason = 'Squad host requested cancellation within 24h grace window') => {
    const room = get().getRoomById(roomId);
    if (!room) return null;

    const booking = room.confirmedBooking || {};
    const refundRef = 'RFND-SQD-' + Math.random().toString(36).substring(2, 10).toUpperCase();

    const cancelledBooking = {
      ...booking,
      bookingStatus: 'CANCELLED',
      paymentStatus: 'REFUNDED',
      canCancel: false,
      cancellationHoursRemaining: 0,
      refundReference: refundRef,
      refundAmount: booking.totalPaid || booking.grandTotal || 0,
      refundedAt: new Date().toISOString(),
      cancellationReason: reason
    };

    const sysMessage = {
      id: `msg-${Date.now()}`,
      memberId: 'system',
      memberName: 'Tendy & Trendy Tickets System',
      avatar: null,
      text: `🛑 Group Booking #${booking.bookingReference || room.code} has been CANCELLED within the 24-hour grace window. 100% refund initiated (Ref: ${refundRef}). Reserved seats restored to inventory.`,
      timestamp: Date.now(),
      isSystem: true
    };

    const updatedRoom = {
      ...room,
      status: 'cancelled',
      confirmedBooking: cancelledBooking,
      messages: [...(room.messages || []), sysMessage]
    };

    const updated = get().rooms.map((r) => (r.id === roomId ? updatedRoom : r));
    setLocalStorage('ziniworld_booking_rooms', updated);
    set({ rooms: updated });
    return updatedRoom;
  }
}));
