import React, { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2, Calendar, Ticket, Users, BarChart3, ShieldCheck, CheckCircle2,
  XCircle, AlertTriangle, Plus, Trash2, Edit3, RefreshCw, Sparkles, Megaphone,
  MessageSquareWarning, History, ChevronRight, Lock, ExternalLink
} from 'lucide-react';
import { nightlifeService } from '../services/nightlifeService';
import { useAppStore } from '../store/appStore';

const VENUE_TYPES = ['pub', 'lounge', 'nightclub', 'brewery', 'sports-bar', 'private-event-venue'];
const SETTINGS = ['indoor', 'outdoor', 'rooftop', 'terrace', 'garden', 'poolside', 'waterfront', 'indoor-outdoor'];
const EVENT_TYPES = ['dj-night', 'live-music', 'themed-party', 'karaoke', 'special-celebration'];

export function NightlifeManagePage() {
  const { authUser, setDemoAuthModalOpen, addToast } = useAppStore();
  const isOrganizerOrAdmin = authUser?.role === 'ORGANIZER' || authUser?.role === 'ADMIN';
  const isAdmin = authUser?.role === 'ADMIN';

  const [activeTab, setActiveTab] = useState('venues');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Organizer data
  const [venues, setVenues] = useState([]);
  const [events, setEvents] = useState([]);
  const [selectedVenueId, setSelectedVenueId] = useState('');
  const [staffAssignments, setStaffAssignments] = useState([]);
  const [analytics, setAnalytics] = useState(null);

  // Admin data
  const [pendingVenues, setPendingVenues] = useState([]);
  const [modReviews, setModReviews] = useState([]);
  const [sponsoredList, setSponsoredList] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);

  // Forms
  const [editingVenue, setEditingVenue] = useState(null);
  const [venueForm, setVenueForm] = useState({
    name: '', city: 'Hyderabad', locality: '', address: '', venueType: 'lounge',
    venueSetting: 'rooftop', categorySlug: 'lounge', ageEligibility: '21+ Only',
    dressCode: 'Smart Casual', entryPolicy: 'Valid physical photo ID mandatory.',
    cancellationPolicy: 'Full refund if cancelled 24h before doors open.',
    coverImageUrl: 'https://images.unsplash.com/photo-1566737236500-c8ac43014a67?auto=format&fit=crop&w=1200&q=80',
    description: ''
  });

  const [eventForm, setEventForm] = useState({
    venueId: '', title: '', categorySlug: 'dj-night', eventType: 'dj-night',
    venueSetting: 'rooftop', musicGenre: 'Open-Format / Electronic',
    eventDate: new Date().toISOString().slice(0, 10), startTime: '20:00', endTime: '23:55',
    doorsOpenTime: '19:30', baseEntryPrice: 799, minReservationPrice: 5000,
    ageEligibility: '21+ Only', description: ''
  });

  const [tierDrafts, setTierDrafts] = useState({});
  const [tableDrafts, setTableDrafts] = useState({});
  const [staffForm, setStaffForm] = useState({ staffMobile: '', staffName: '' });
  const [rejectReasons, setRejectReasons] = useState({});
  const [refundRefInput, setRefundRefInput] = useState('');
  const [sponsoredForm, setSponsoredForm] = useState({
    id: '', venueId: '', placement: 'RAIL_LEFT', headline: '', subtitle: '',
    badgeText: 'Sponsored', ctaText: 'Book Now', priority: 10, active: true,
    startAt: new Date(Date.now() - 3600000).toISOString().slice(0, 16),
    endAt: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 16)
  });

  const loadAllData = async () => {
    if (!isOrganizerOrAdmin) return;
    setLoading(true);
    setError('');
    try {
      const [venRes, anRes] = await Promise.all([
        nightlifeService.getOrganizerVenues(),
        nightlifeService.getOrganizerAnalytics()
      ]);
      const loadedVenues = Array.isArray(venRes) ? venRes : (venRes.venues || []);
      const loadedEvents = loadedVenues.flatMap((v) =>
        (v.events || []).map((ev) => ({ ...ev, venueId: v.id, venueName: v.name }))
      );
      setVenues(loadedVenues);
      setEvents(loadedEvents);
      setAnalytics(anRes);

      if (loadedVenues.length > 0 && !selectedVenueId) {
        setSelectedVenueId(loadedVenues[0].id);
        setEventForm((prev) => ({ ...prev, venueId: loadedVenues[0].id }));
        setSponsoredForm((prev) => ({ ...prev, venueId: loadedVenues[0].id }));
      }

      if (isAdmin) {
        const [pendRes, revRes, sponRes, logRes] = await Promise.all([
          nightlifeService.getPendingVenues(),
          nightlifeService.getModerationReviews(),
          nightlifeService.getAdminSponsoredListings(),
          nightlifeService.getAdminAuditLogs()
        ]);
        setPendingVenues(Array.isArray(pendRes) ? pendRes : (pendRes.venues || []));
        setModReviews(Array.isArray(revRes) ? revRes : (revRes.reviews || []));
        setSponsoredList(Array.isArray(sponRes) ? sponRes : (sponRes.listings || []));
        setAuditLogs(Array.isArray(logRes) ? logRes : (logRes.logs || []));
      }
    } catch (err) {
      setError(err.message || 'Unable to load management console data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAllData();
  }, [authUser?.role, authUser?.token]);

  useEffect(() => {
    if (!selectedVenueId || !isOrganizerOrAdmin) return;
    nightlifeService.getVenueStaff(selectedVenueId)
      .then((res) => setStaffAssignments(Array.isArray(res) ? res : (res.assignments || [])))
      .catch(() => setStaffAssignments([]));
  }, [selectedVenueId, isOrganizerOrAdmin]);

  const handleSaveVenue = async (e) => {
    e.preventDefault();
    try {
      const payload = { ...venueForm, setting: venueForm.venueSetting };
      if (editingVenue) {
        const res = await nightlifeService.updateOrganizerVenue(editingVenue.id, payload);
        addToast(res.reApprovalRequired ? 'Material changes saved. Venue queued for Admin re-approval.' : 'Venue details updated!', 'success');
        setEditingVenue(null);
      } else {
        const res = await nightlifeService.createOrganizerVenue(payload);
        addToast(`Venue created with status ${res.approvalStatus || 'PENDING_APPROVAL'}`, 'success');
      }
      await loadAllData();
    } catch (err) {
      addToast(err.message || 'Failed to save venue', 'error');
    }
  };

  const handleCreateEvent = async (e) => {
    e.preventDefault();
    const targetVenueId = eventForm.venueId || selectedVenueId;
    if (!targetVenueId) {
      addToast('Select a venue first', 'error');
      return;
    }
    try {
      await nightlifeService.createOrganizerEvent(targetVenueId, {
        ...eventForm,
        setting: eventForm.venueSetting,
        baseEntryPrice: Number(eventForm.baseEntryPrice || 0),
        minReservationPrice: Number(eventForm.minReservationPrice || 0)
      });
      addToast('Event published! Now add ticket tiers or table categories below.', 'success');
      await loadAllData();
    } catch (err) {
      addToast(err.message || 'Failed to create event', 'error');
    }
  };

  const handleCancelEvent = async (eventId) => {
    const reason = window.prompt('Reason for cancelling this event (notifies all ticket holders):', 'Schedule conflict / venue update');
    if (reason === null) return;
    try {
      const res = await nightlifeService.cancelOrganizerEvent(eventId, reason);
      addToast(`Event cancelled. ${res.cancelledBookingsCount || 0} booking(s) notified.`, 'info');
      await loadAllData();
    } catch (err) {
      addToast(err.message || 'Failed to cancel event', 'error');
    }
  };

  const handleUpsertTier = async (eventId) => {
    const draft = tierDrafts[eventId] || {};
    if (!draft.name || !draft.price || !draft.totalQuantity) {
      addToast('Enter tier name, price, and quantity', 'error');
      return;
    }
    try {
      await nightlifeService.upsertOrganizerTier(eventId, {
        ...draft,
        price: Number(draft.price),
        totalQuantity: Number(draft.totalQuantity),
        maxPerOrder: Number(draft.maxPerOrder || 8),
        passType: draft.passType || 'STAG_ENTRY'
      });
      addToast('Ticket tier saved!', 'success');
      setTierDrafts((prev) => ({ ...prev, [eventId]: {} }));
      await loadAllData();
    } catch (err) {
      addToast(err.message || 'Failed to save tier (check sold/held minimums)', 'error');
    }
  };

  const handleDeleteTier = async (eventId, tierId) => {
    try {
      await nightlifeService.deleteOrganizerTier(eventId, tierId);
      addToast('Ticket tier removed', 'info');
      await loadAllData();
    } catch (err) {
      addToast(err.message || 'Cannot remove tier with sold or active holds', 'error');
    }
  };

  const handleUpsertTable = async (eventId) => {
    const draft = tableDrafts[eventId] || {};
    if (!draft.name || !draft.reservationFee || !draft.totalTables) {
      addToast('Enter table category, reservation fee, and total tables', 'error');
      return;
    }
    try {
      await nightlifeService.upsertOrganizerTable(eventId, {
        ...draft,
        reservationFee: Number(draft.reservationFee),
        minimumSpend: Number(draft.minimumSpend || 0),
        maxGuests: Number(draft.seatCapacity || 6),
        totalTables: Number(draft.totalTables),
        settingZone: draft.zone || 'Main Floor'
      });
      addToast('Table category saved!', 'success');
      setTableDrafts((prev) => ({ ...prev, [eventId]: {} }));
      await loadAllData();
    } catch (err) {
      addToast(err.message || 'Failed to save table category', 'error');
    }
  };

  const handleDeleteTable = async (eventId, tableId) => {
    try {
      await nightlifeService.deleteOrganizerTable(eventId, tableId);
      addToast('Table category removed', 'info');
      await loadAllData();
    } catch (err) {
      addToast(err.message || 'Cannot remove table category with active reservations/holds', 'error');
    }
  };

  const handleAssignStaff = async (e) => {
    e.preventDefault();
    if (!selectedVenueId) return;
    try {
      await nightlifeService.assignVenueStaff(selectedVenueId, staffForm);
      addToast(`Assigned ${staffForm.staffMobile} to venue gate`, 'success');
      setStaffForm({ staffMobile: '', staffName: '' });
      const res = await nightlifeService.getVenueStaff(selectedVenueId);
      setStaffAssignments(Array.isArray(res) ? res : (res.assignments || []));
    } catch (err) {
      addToast(err.message || 'Failed to assign staff', 'error');
    }
  };

  const handleRemoveStaff = async (staffMobile) => {
    try {
      await nightlifeService.removeVenueStaff(selectedVenueId, staffMobile);
      addToast('Staff gate assignment removed', 'info');
      const res = await nightlifeService.getVenueStaff(selectedVenueId);
      setStaffAssignments(Array.isArray(res) ? res : (res.assignments || []));
    } catch (err) {
      addToast(err.message || 'Failed to remove staff', 'error');
    }
  };

  const handleVenueApproval = async (venueId, decision) => {
    try {
      await nightlifeService.reviewVenueApproval(venueId, {
        decision,
        reason: rejectReasons[venueId] || (decision === 'REJECTED' ? 'Insufficient venue policy/details' : 'Verified by Admin')
      });
      addToast(`Venue ${decision.toLowerCase()}`, 'success');
      await loadAllData();
    } catch (err) {
      addToast(err.message || 'Approval update failed', 'error');
    }
  };

  const handleModerateReview = async (reviewId, action) => {
    try {
      await nightlifeService.moderateReview(reviewId, { action });
      addToast(`Review updated (${action}) & venue ratings recalculated`, 'success');
      await loadAllData();
    } catch (err) {
      addToast(err.message || 'Moderation failed', 'error');
    }
  };

  const handleSaveSponsored = async (e) => {
    e.preventDefault();
    try {
      await nightlifeService.upsertSponsoredListing({
        ...sponsoredForm,
        priority: Number(sponsoredForm.priority || 10),
        startAt: sponsoredForm.startAt ? `${sponsoredForm.startAt}:00Z` : undefined,
        endAt: sponsoredForm.endAt ? `${sponsoredForm.endAt}:00Z` : undefined
      });
      addToast('Sponsored listing saved!', 'success');
      await loadAllData();
    } catch (err) {
      addToast(err.message || 'Failed to save sponsored listing', 'error');
    }
  };

  const handleManualRefundConfirm = async (e) => {
    e.preventDefault();
    if (!refundRefInput.trim()) return;
    try {
      await nightlifeService.confirmManualRefund(refundRefInput.trim(), { note: 'Admin reconciliation' });
      addToast(`Refund marked CONFIRMED for ${refundRefInput}`, 'success');
      setRefundRefInput('');
      await loadAllData();
    } catch (err) {
      addToast(err.message || 'Refund confirmation failed', 'error');
    }
  };

  const statusBadge = (status) => {
    if (status === 'APPROVED' || status === 'SCHEDULED') {
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    }
    if (status === 'PENDING_APPROVAL' || status === 'PENDING') {
      return 'bg-amber-50 text-amber-700 border-amber-200';
    }
    return 'bg-rose-50 text-rose-700 border-rose-200';
  };

  const visibleEvents = useMemo(
    () => (selectedVenueId ? events.filter((e) => e.venueId === selectedVenueId) : events),
    [events, selectedVenueId]
  );

  if (!isOrganizerOrAdmin) {
    return (
      <div className="max-w-xl mx-auto py-16 px-4 text-center space-y-5">
        <div className="w-14 h-14 rounded-2xl bg-rose-50 text-primary flex items-center justify-center mx-auto border border-rose-100">
          <Lock className="w-7 h-7" />
        </div>
        <div className="space-y-2">
          <h1 className="text-2xl font-extrabold text-brandText">Venue Organizer & Admin Studio</h1>
          <p className="text-sm text-brandText-secondary">
            Sign in with an <strong>ORGANIZER</strong> or <strong>ADMIN</strong> account to manage venues, publish nightlife events, set ticket tiers/tables, assign gate staff, and moderate reviews.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setDemoAuthModalOpen(true)}
          className="px-6 py-3 rounded-xl bg-primary text-white text-sm font-bold hover:bg-primary-hover shadow-sm"
        >
          Sign In as Organizer or Admin
        </button>
      </div>
    );
  }

  const tabs = [
    { id: 'venues', label: 'Venues', icon: Building2 },
    { id: 'events', label: 'Events & Inventory', icon: Calendar },
    { id: 'staff', label: 'Gate Staff', icon: Users },
    { id: 'analytics', label: 'Revenue & Analytics', icon: BarChart3 },
    ...(isAdmin ? [
      { id: 'approvals', label: `Approvals (${pendingVenues.length})`, icon: ShieldCheck },
      { id: 'reviews', label: `Moderation (${modReviews.length})`, icon: MessageSquareWarning },
      { id: 'sponsored', label: 'Sponsored Rail', icon: Megaphone },
      { id: 'audit', label: 'Refunds & Audit', icon: History }
    ] : [])
  ];

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-5 rounded-3xl border border-[#ECECEF] shadow-xs">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-primary/10 text-primary text-[11px] font-extrabold uppercase tracking-wider mb-1">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{isAdmin ? 'Admin & Organizer Operations' : 'Venue Organizer Studio'}</span>
          </div>
          <h1 className="text-2xl font-extrabold text-brandText">Parties & Nightlife Management</h1>
          <p className="text-xs text-brandText-secondary mt-0.5">
            Signed in as <strong>{authUser.fullName}</strong> ({authUser.mobileNumber}) • Role: <strong>{authUser.role}</strong>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/events/parties-nightlife"
            className="px-3.5 py-2 rounded-xl border border-[#ECECEF] text-xs font-bold text-brandText hover:bg-gray-50 flex items-center gap-1.5"
          >
            <span>Public Discovery</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
          <button
            type="button"
            onClick={loadAllData}
            disabled={loading}
            className="px-3.5 py-2 rounded-xl bg-gray-900 text-white text-xs font-bold hover:bg-black flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
          {error}
        </div>
      )}

      {/* Nav Tabs */}
      <div className="flex flex-wrap gap-2 bg-white p-2 rounded-2xl border border-[#ECECEF]">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors ${
                active ? 'bg-primary text-white shadow-xs' : 'text-brandText-secondary hover:bg-gray-100'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: VENUES */}
      {activeTab === 'venues' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-3">
            <h2 className="text-base font-extrabold text-brandText">Managed Venues ({venues.length})</h2>
            {venues.map((v) => (
              <div key={v.id} className="bg-white p-4 rounded-2xl border border-[#ECECEF] flex flex-col sm:flex-row gap-4 justify-between">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-extrabold text-brandText">{v.name}</h3>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${statusBadge(v.approvalStatus)}`}>
                      {v.approvalStatus || 'APPROVED'}
                    </span>
                    {v.sponsored && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-black text-white">Sponsored</span>
                    )}
                  </div>
                  <p className="text-xs text-brandText-secondary">
                    {v.locality}, {v.city} • {v.venueType} ({v.venueSetting}) • Age: {v.ageEligibility}
                  </p>
                  {v.rejectionReason && (
                    <p className="text-[11px] font-semibold text-rose-600">Reason: {v.rejectionReason}</p>
                  )}
                </div>
                <div className="flex items-start gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingVenue(v);
                      setVenueForm({
                        name: v.name || '', city: v.city || 'Hyderabad', locality: v.locality || '',
                        address: v.address || '', venueType: v.venueType || 'lounge',
                        venueSetting: v.venueSetting || 'indoor', categorySlug: v.categorySlug || 'lounge',
                        ageEligibility: v.ageEligibility || '21+ Only', dressCode: v.dressCode || '',
                        entryPolicy: v.entryPolicy || '', cancellationPolicy: v.cancellationPolicy || '',
                        coverImageUrl: v.coverImageUrl || '', description: v.description || ''
                      });
                    }}
                    className="px-3 py-1.5 rounded-xl border border-[#ECECEF] text-xs font-bold hover:bg-gray-50 flex items-center gap-1"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => { setSelectedVenueId(v.id); setActiveTab('events'); }}
                    className="px-3 py-1.5 rounded-xl bg-primary/10 text-primary text-xs font-bold hover:bg-primary hover:text-white transition-colors"
                  >
                    Manage Events
                  </button>
                </div>
              </div>
            ))}
          </div>

          <form onSubmit={handleSaveVenue} className="lg:col-span-5 bg-white p-5 rounded-3xl border border-[#ECECEF] space-y-3 h-fit">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-brandText">
                {editingVenue ? `Edit Venue: ${editingVenue.name}` : 'Create New Venue'}
              </h3>
              {editingVenue && (
                <button type="button" onClick={() => setEditingVenue(null)} className="text-xs font-bold text-primary">
                  Cancel Edit
                </button>
              )}
            </div>
            {editingVenue && (
              <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-xl p-2.5 font-medium">
                Changing venue name, address, entry age, or cancellation policy moves the listing back to <strong>PENDING_APPROVAL</strong> for admin verification.
              </p>
            )}
            <div className="grid grid-cols-2 gap-2.5">
              <input required placeholder="Venue Name" value={venueForm.name} onChange={(e) => setVenueForm({ ...venueForm, name: e.target.value })} className="col-span-2 px-3 py-2 rounded-xl border border-[#ECECEF] text-xs" />
              <input required placeholder="City" value={venueForm.city} onChange={(e) => setVenueForm({ ...venueForm, city: e.target.value })} className="px-3 py-2 rounded-xl border border-[#ECECEF] text-xs" />
              <input required placeholder="Locality" value={venueForm.locality} onChange={(e) => setVenueForm({ ...venueForm, locality: e.target.value })} className="px-3 py-2 rounded-xl border border-[#ECECEF] text-xs" />
              <input required placeholder="Full Address" value={venueForm.address} onChange={(e) => setVenueForm({ ...venueForm, address: e.target.value })} className="col-span-2 px-3 py-2 rounded-xl border border-[#ECECEF] text-xs" />
              <select value={venueForm.venueType} onChange={(e) => setVenueForm({ ...venueForm, venueType: e.target.value })} className="px-3 py-2 rounded-xl border border-[#ECECEF] text-xs bg-white">
                {VENUE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
              <select value={venueForm.venueSetting} onChange={(e) => setVenueForm({ ...venueForm, venueSetting: e.target.value })} className="px-3 py-2 rounded-xl border border-[#ECECEF] text-xs bg-white">
                {SETTINGS.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
              <input placeholder="Age Eligibility (e.g. 21+ Only)" value={venueForm.ageEligibility} onChange={(e) => setVenueForm({ ...venueForm, ageEligibility: e.target.value })} className="px-3 py-2 rounded-xl border border-[#ECECEF] text-xs" />
              <input placeholder="Dress Code" value={venueForm.dressCode} onChange={(e) => setVenueForm({ ...venueForm, dressCode: e.target.value })} className="px-3 py-2 rounded-xl border border-[#ECECEF] text-xs" />
              <input placeholder="Cancellation Policy" value={venueForm.cancellationPolicy} onChange={(e) => setVenueForm({ ...venueForm, cancellationPolicy: e.target.value })} className="col-span-2 px-3 py-2 rounded-xl border border-[#ECECEF] text-xs" />
              <input placeholder="Cover Image URL" value={venueForm.coverImageUrl} onChange={(e) => setVenueForm({ ...venueForm, coverImageUrl: e.target.value })} className="col-span-2 px-3 py-2 rounded-xl border border-[#ECECEF] text-xs" />
              <textarea rows={2} placeholder="Venue Description" value={venueForm.description} onChange={(e) => setVenueForm({ ...venueForm, description: e.target.value })} className="col-span-2 px-3 py-2 rounded-xl border border-[#ECECEF] text-xs" />
            </div>
            <button type="submit" className="w-full py-2.5 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-hover">
              {editingVenue ? 'Save Venue Changes' : 'Submit Venue for Approval'}
            </button>
          </form>
        </div>
      )}

      {/* TAB 2: EVENTS & SAFE INVENTORY */}
      {activeTab === 'events' && (
        <div className="space-y-6">
          <div className="bg-white p-5 rounded-3xl border border-[#ECECEF] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-base font-extrabold text-brandText">Publish New Nightlife Event</h2>
              <select
                value={selectedVenueId}
                onChange={(e) => {
                  setSelectedVenueId(e.target.value);
                  setEventForm((prev) => ({ ...prev, venueId: e.target.value }));
                }}
                className="px-3 py-2 rounded-xl border border-[#ECECEF] text-xs font-bold bg-gray-50"
              >
                <option value="">All Venues</option>
                {venues.map((v) => <option key={v.id} value={v.id}>{v.name} ({v.city})</option>)}
              </select>
            </div>
            <form onSubmit={handleCreateEvent} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <select required value={eventForm.venueId || selectedVenueId} onChange={(e) => setEventForm({ ...eventForm, venueId: e.target.value })} className="px-3 py-2 rounded-xl border border-[#ECECEF] text-xs bg-white">
                <option value="">Select Venue</option>
                {venues.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
              </select>
              <input required placeholder="Event Title (e.g. Midnight House Takeover)" value={eventForm.title} onChange={(e) => setEventForm({ ...eventForm, title: e.target.value })} className="px-3 py-2 rounded-xl border border-[#ECECEF] text-xs" />
              <select value={eventForm.eventType} onChange={(e) => setEventForm({ ...eventForm, eventType: e.target.value, categorySlug: e.target.value })} className="px-3 py-2 rounded-xl border border-[#ECECEF] text-xs bg-white">
                {EVENT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
              <input placeholder="Music Genre" value={eventForm.musicGenre} onChange={(e) => setEventForm({ ...eventForm, musicGenre: e.target.value })} className="px-3 py-2 rounded-xl border border-[#ECECEF] text-xs" />
              <input type="date" required value={eventForm.eventDate} onChange={(e) => setEventForm({ ...eventForm, eventDate: e.target.value })} className="px-3 py-2 rounded-xl border border-[#ECECEF] text-xs" />
              <input placeholder="Start Time (20:00)" value={eventForm.startTime} onChange={(e) => setEventForm({ ...eventForm, startTime: e.target.value })} className="px-3 py-2 rounded-xl border border-[#ECECEF] text-xs" />
              <input type="number" placeholder="Base Entry ₹" value={eventForm.baseEntryPrice} onChange={(e) => setEventForm({ ...eventForm, baseEntryPrice: e.target.value })} className="px-3 py-2 rounded-xl border border-[#ECECEF] text-xs" />
              <button type="submit" className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-hover flex items-center justify-center gap-1.5">
                <Plus className="w-4 h-4" />
                <span>Create Event</span>
              </button>
            </form>
          </div>

          <div className="space-y-4">
            {visibleEvents.map((ev) => (
              <div key={ev.id} className="bg-white p-5 rounded-3xl border border-[#ECECEF] space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ECECEF] pb-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-extrabold text-brandText">{ev.title}</h3>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${statusBadge(ev.status)}`}>
                        {ev.status}
                      </span>
                    </div>
                    <p className="text-xs text-brandText-secondary">
                      {ev.venueName} • {ev.eventDate} • {ev.startTime}–{ev.endTime} • Base ₹{ev.baseEntryPrice}
                    </p>
                  </div>
                  {ev.status !== 'CANCELLED' && (
                    <button
                      type="button"
                      onClick={() => handleCancelEvent(ev.id)}
                      className="px-3 py-1.5 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold hover:bg-rose-100"
                    >
                      Cancel Event & Notify Holders
                    </button>
                  )}
                </div>

                {/* Safe Ticket Tiers */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                  <div className="space-y-2.5">
                    <h4 className="text-xs font-extrabold uppercase tracking-wider text-brandText-muted">Ticket Tiers (Safe-Edit Protected)</h4>
                    {(ev.ticketTiers || ev.tiers || []).map((t) => (
                      <div key={t.id} className="flex items-center justify-between p-2.5 rounded-xl bg-gray-50 border border-[#ECECEF] text-xs">
                        <div>
                          <p className="font-bold text-brandText">{t.name} ({t.bookingType || t.passType})</p>
                          <p className="text-[11px] text-brandText-secondary">
                            ₹{t.price} • Total {t.totalQuantity} • Avail {t.availableQuantity} • Held {t.heldQuantity}
                          </p>
                        </div>
                        <button type="button" onClick={() => handleDeleteTier(ev.id, t.id)} className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg" title="Remove Tier">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                    <div className="grid grid-cols-4 gap-1.5 pt-1">
                      <input
                        placeholder="Tier Name"
                        value={tierDrafts[ev.id]?.name || ''}
                        onChange={(e) => setTierDrafts((p) => ({ ...p, [ev.id]: { ...(p[ev.id] || {}), name: e.target.value } }))}
                        className="col-span-2 px-2.5 py-1.5 rounded-lg border border-[#ECECEF] text-xs"
                      />
                      <input
                        type="number"
                        placeholder="Price ₹"
                        value={tierDrafts[ev.id]?.price || ''}
                        onChange={(e) => setTierDrafts((p) => ({ ...p, [ev.id]: { ...(p[ev.id] || {}), price: e.target.value } }))}
                        className="px-2.5 py-1.5 rounded-lg border border-[#ECECEF] text-xs"
                      />
                      <input
                        type="number"
                        placeholder="Qty"
                        value={tierDrafts[ev.id]?.totalQuantity || ''}
                        onChange={(e) => setTierDrafts((p) => ({ ...p, [ev.id]: { ...(p[ev.id] || {}), totalQuantity: e.target.value } }))}
                        className="px-2.5 py-1.5 rounded-lg border border-[#ECECEF] text-xs"
                      />
                      <button type="button" onClick={() => handleUpsertTier(ev.id)} className="col-span-4 py-1.5 rounded-lg bg-gray-900 text-white text-xs font-bold hover:bg-black">
                        + Add Ticket Tier
                      </button>
                    </div>
                  </div>

                  {/* Safe Table Categories */}
                  <div className="space-y-2.5">
                    <h4 className="text-xs font-extrabold uppercase tracking-wider text-brandText-muted">VIP Tables (Safe-Edit Protected)</h4>
                    {(ev.tableCategories || ev.tables || []).map((tb) => (
                      <div key={tb.id} className="flex items-center justify-between p-2.5 rounded-xl bg-gray-50 border border-[#ECECEF] text-xs">
                        <div>
                          <p className="font-bold text-brandText">{tb.name} ({tb.settingZone || tb.zone})</p>
                          <p className="text-[11px] text-brandText-secondary">
                            Fee ₹{tb.reservationFee} • Min Spend ₹{tb.minimumSpend} • Avail {tb.availableTables}/{tb.totalTables}
                          </p>
                        </div>
                        <button type="button" onClick={() => handleDeleteTable(ev.id, tb.id)} className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg" title="Remove Table">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                    <div className="grid grid-cols-4 gap-1.5 pt-1">
                      <input
                        placeholder="Table Name"
                        value={tableDrafts[ev.id]?.name || ''}
                        onChange={(e) => setTableDrafts((p) => ({ ...p, [ev.id]: { ...(p[ev.id] || {}), name: e.target.value } }))}
                        className="px-2.5 py-1.5 rounded-lg border border-[#ECECEF] text-xs"
                      />
                      <input
                        type="number"
                        placeholder="Fee ₹"
                        value={tableDrafts[ev.id]?.reservationFee || ''}
                        onChange={(e) => setTableDrafts((p) => ({ ...p, [ev.id]: { ...(p[ev.id] || {}), reservationFee: e.target.value } }))}
                        className="px-2.5 py-1.5 rounded-lg border border-[#ECECEF] text-xs"
                      />
                      <input
                        type="number"
                        placeholder="Min Spend ₹"
                        value={tableDrafts[ev.id]?.minimumSpend || ''}
                        onChange={(e) => setTableDrafts((p) => ({ ...p, [ev.id]: { ...(p[ev.id] || {}), minimumSpend: e.target.value } }))}
                        className="px-2.5 py-1.5 rounded-lg border border-[#ECECEF] text-xs"
                      />
                      <input
                        type="number"
                        placeholder="Tables"
                        value={tableDrafts[ev.id]?.totalTables || ''}
                        onChange={(e) => setTableDrafts((p) => ({ ...p, [ev.id]: { ...(p[ev.id] || {}), totalTables: e.target.value } }))}
                        className="px-2.5 py-1.5 rounded-lg border border-[#ECECEF] text-xs"
                      />
                      <button type="button" onClick={() => handleUpsertTable(ev.id)} className="col-span-4 py-1.5 rounded-lg bg-gray-900 text-white text-xs font-bold hover:bg-black">
                        + Add Table Category
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: GATE STAFF SCOPING */}
      {activeTab === 'staff' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white p-5 rounded-3xl border border-[#ECECEF] space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-brandText">Assigned Gate Staff</h2>
              <select
                value={selectedVenueId}
                onChange={(e) => setSelectedVenueId(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-[#ECECEF] text-xs font-bold bg-gray-50"
              >
                {venues.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
              </select>
            </div>
            {staffAssignments.length === 0 ? (
              <p className="text-xs text-brandText-muted py-4">No gate staff assigned to this venue yet.</p>
            ) : (
              staffAssignments.map((st) => (
                <div key={st.id} className="flex items-center justify-between p-3 rounded-2xl bg-gray-50 border border-[#ECECEF]">
                  <div>
                    <p className="text-xs font-extrabold text-brandText">{st.staffName || 'Gate Staff'}</p>
                    <p className="text-[11px] text-brandText-secondary">Mobile: {st.staffMobile} • Assigned by {st.assignedBy}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveStaff(st.staffMobile)}
                    className="px-3 py-1.5 rounded-xl bg-rose-50 text-rose-700 text-xs font-bold hover:bg-rose-100"
                  >
                    Revoke Access
                  </button>
                </div>
              ))
            )}
          </div>
          <form onSubmit={handleAssignStaff} className="lg:col-span-5 bg-white p-5 rounded-3xl border border-[#ECECEF] space-y-3 h-fit">
            <h3 className="text-sm font-extrabold text-brandText">Assign Staff to Selected Venue</h3>
            <p className="text-[11px] text-brandText-secondary">
              Staff accounts can only scan QR gate passes for venues explicitly assigned here (backend enforced).
            </p>
            <input required placeholder="Staff 10-digit Mobile (e.g. 9000000001)" value={staffForm.staffMobile} onChange={(e) => setStaffForm({ ...staffForm, staffMobile: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#ECECEF] text-xs" />
            <input placeholder="Staff Full Name" value={staffForm.staffName} onChange={(e) => setStaffForm({ ...staffForm, staffName: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#ECECEF] text-xs" />
            <button type="submit" className="w-full py-2.5 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-hover">
              Authorize Gate Staff
            </button>
          </form>
        </div>
      )}

      {/* TAB 4: REVENUE & ANALYTICS */}
      {activeTab === 'analytics' && analytics && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white p-4 rounded-2xl border border-[#ECECEF]">
              <span className="text-[11px] font-bold uppercase text-brandText-muted">Total Gross Revenue</span>
              <p className="text-2xl font-extrabold text-brandText mt-1">₹{Math.round(analytics.grossRevenue || 0).toLocaleString('en-IN')}</p>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-[#ECECEF]">
              <span className="text-[11px] font-bold uppercase text-brandText-muted">Paid Bookings</span>
              <p className="text-2xl font-extrabold text-brandText mt-1">{analytics.confirmedBookings || 0}</p>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-[#ECECEF]">
              <span className="text-[11px] font-bold uppercase text-brandText-muted">Guests Checked-In</span>
              <p className="text-2xl font-extrabold text-emerald-700 mt-1">{analytics.totalCheckedInGuests || 0}</p>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-[#ECECEF]">
              <span className="text-[11px] font-bold uppercase text-brandText-muted">Refunded Bookings</span>
              <p className="text-2xl font-extrabold text-rose-600 mt-1">{analytics.cancelledBookings || 0}</p>
            </div>
          </div>

          <div className="bg-white p-5 rounded-3xl border border-[#ECECEF] space-y-3">
            <h3 className="text-sm font-extrabold text-brandText">Per-Venue Breakdown</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#ECECEF] text-brandText-muted uppercase text-[10px]">
                    <th className="py-2 pr-3">Venue</th>
                    <th className="py-2 pr-3">Status</th>
                    <th className="py-2 pr-3">Gross Revenue</th>
                    <th className="py-2 pr-3">Confirmed Orders</th>
                    <th className="py-2 pr-3">Remaining Inventory</th>
                    <th className="py-2">Rating</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECECEF]">
                  {(analytics.venues || []).map((row) => (
                    <tr key={row.venueId}>
                      <td className="py-2.5 pr-3 font-bold text-brandText">{row.venueName}</td>
                      <td className="py-2.5 pr-3">{row.approvalStatus}</td>
                      <td className="py-2.5 pr-3 font-bold">₹{Math.round(row.confirmedRevenue || 0).toLocaleString('en-IN')}</td>
                      <td className="py-2.5 pr-3">{row.confirmedBookings}</td>
                      <td className="py-2.5 pr-3">{row.remainingTickets} passes • {row.remainingTables} tables</td>
                      <td className="py-2.5">★ {Number(row.averageRating || 0).toFixed(1)} ({row.reviewCount || 0})</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ADMIN TAB 5: VENUE APPROVALS */}
      {isAdmin && activeTab === 'approvals' && (
        <div className="bg-white p-5 rounded-3xl border border-[#ECECEF] space-y-4">
          <h2 className="text-base font-extrabold text-brandText">Pending Venue Approval Queue ({pendingVenues.length})</h2>
          {pendingVenues.length === 0 ? (
            <p className="text-xs text-brandText-muted py-4">No venues currently awaiting approval.</p>
          ) : (
            pendingVenues.map((v) => (
              <div key={v.id} className="p-4 rounded-2xl border border-[#ECECEF] bg-gray-50 flex flex-col md:flex-row justify-between gap-4">
                <div>
                  <h3 className="text-sm font-extrabold text-brandText">{v.name}</h3>
                  <p className="text-xs text-brandText-secondary">{v.address}, {v.locality}, {v.city} • Owner: {v.ownerMobile}</p>
                  <p className="text-[11px] text-brandText-secondary mt-1">Policy: {v.ageEligibility} • {v.cancellationPolicy}</p>
                </div>
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
                  <input
                    placeholder="Rejection reason (optional)"
                    value={rejectReasons[v.id] || ''}
                    onChange={(e) => setRejectReasons((p) => ({ ...p, [v.id]: e.target.value }))}
                    className="px-3 py-1.5 rounded-xl border border-[#ECECEF] text-xs bg-white"
                  />
                  <button type="button" onClick={() => handleVenueApproval(v.id, 'APPROVED')} className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                  </button>
                  <button type="button" onClick={() => handleVenueApproval(v.id, 'REJECTED')} className="px-3.5 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 flex items-center gap-1">
                    <XCircle className="w-3.5 h-3.5" /> Reject
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* ADMIN TAB 6: REVIEW MODERATION */}
      {isAdmin && activeTab === 'reviews' && (
        <div className="bg-white p-5 rounded-3xl border border-[#ECECEF] space-y-4">
          <h2 className="text-base font-extrabold text-brandText">Review & Photo Moderation Queue ({modReviews.length})</h2>
          {modReviews.length === 0 ? (
            <p className="text-xs text-brandText-muted py-4">All reviews are clean and moderated.</p>
          ) : (
            modReviews.map((r) => (
              <div key={r.id} className="p-4 rounded-2xl border border-[#ECECEF] bg-gray-50 flex flex-col md:flex-row justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${statusBadge(r.moderationStatus)}`}>
                      {r.moderationStatus}
                    </span>
                    <span className="text-xs font-extrabold text-brandText">{r.reviewerDisplayName} • ★ {r.rating}</span>
                    {r.reportCount > 0 && <span className="text-[11px] font-bold text-rose-600">Reports: {r.reportCount}</span>}
                  </div>
                  <p className="text-xs text-brandText-secondary">{r.reviewText}</p>
                  {r.photos?.length > 0 && (
                    <div className="flex gap-2 pt-1">
                      {r.photos.map((u, i) => (
                        <img key={i} src={u} alt="Review upload" className="w-16 h-16 rounded-lg object-cover border border-[#ECECEF]" />
                      ))}
                    </div>
                  )}
                </div>
                <div className="flex items-start gap-2 shrink-0">
                  <button type="button" onClick={() => handleModerateReview(r.id, 'APPROVE')} className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold">
                    Approve
                  </button>
                  <button type="button" onClick={() => handleModerateReview(r.id, 'REMOVE')} className="px-3 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-bold">
                    Hide / Remove
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* ADMIN TAB 7: SPONSORED LISTINGS */}
      {isAdmin && activeTab === 'sponsored' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-3">
            <h2 className="text-base font-extrabold text-brandText">Scheduled Sponsored Listings ({sponsoredList.length})</h2>
            {sponsoredList.map((s) => (
              <div key={s.id} className="bg-white p-4 rounded-2xl border border-[#ECECEF] flex items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-extrabold text-brandText">{s.headline}</span>
                    <span className="px-2 py-0.5 rounded bg-gray-100 text-[10px] font-bold">{s.placement}</span>
                  </div>
                  <p className="text-[11px] text-brandText-secondary">
                    Venue: {s.venueId} • Priority {s.priority} • Impressions: {s.impressionCount} • Clicks: {s.clickCount}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => nightlifeService.deleteSponsoredListing(s.id).then(loadAllData)}
                  className="p-2 rounded-xl text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
          <form onSubmit={handleSaveSponsored} className="lg:col-span-5 bg-white p-5 rounded-3xl border border-[#ECECEF] space-y-3 h-fit">
            <h3 className="text-sm font-extrabold text-brandText">Schedule Partner Placement</h3>
            <select required value={sponsoredForm.venueId} onChange={(e) => setSponsoredForm({ ...sponsoredForm, venueId: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#ECECEF] text-xs bg-white">
              <option value="">Select Approved Venue</option>
              {venues.map((v) => <option key={v.id} value={v.id}>{v.name} ({v.city})</option>)}
            </select>
            <input required placeholder="Headline (e.g. Rooftop Sundowner VIP)" value={sponsoredForm.headline} onChange={(e) => setSponsoredForm({ ...sponsoredForm, headline: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#ECECEF] text-xs" />
            <input placeholder="Subtitle" value={sponsoredForm.subtitle} onChange={(e) => setSponsoredForm({ ...sponsoredForm, subtitle: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#ECECEF] text-xs" />
            <div className="grid grid-cols-2 gap-2">
              <select value={sponsoredForm.placement} onChange={(e) => setSponsoredForm({ ...sponsoredForm, placement: e.target.value })} className="px-3 py-2 rounded-xl border border-[#ECECEF] text-xs bg-white">
                <option value="RAIL_LEFT">Left Partner Rail</option>
                <option value="DISCOVERY_TOP">Discovery Featured</option>
              </select>
              <input type="number" placeholder="Priority" value={sponsoredForm.priority} onChange={(e) => setSponsoredForm({ ...sponsoredForm, priority: e.target.value })} className="px-3 py-2 rounded-xl border border-[#ECECEF] text-xs" />
              <input type="datetime-local" value={sponsoredForm.startAt} onChange={(e) => setSponsoredForm({ ...sponsoredForm, startAt: e.target.value })} className="px-3 py-2 rounded-xl border border-[#ECECEF] text-xs" />
              <input type="datetime-local" value={sponsoredForm.endAt} onChange={(e) => setSponsoredForm({ ...sponsoredForm, endAt: e.target.value })} className="px-3 py-2 rounded-xl border border-[#ECECEF] text-xs" />
            </div>
            <button type="submit" className="w-full py-2.5 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-hover">
              Save Sponsored Partner Slot
            </button>
          </form>
        </div>
      )}

      {/* ADMIN TAB 8: REFUNDS & AUDIT */}
      {isAdmin && activeTab === 'audit' && (
        <div className="space-y-5">
          <form onSubmit={handleManualRefundConfirm} className="bg-white p-5 rounded-3xl border border-[#ECECEF] flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="flex-1">
              <h3 className="text-sm font-extrabold text-brandText">Reconcile Manual Refund</h3>
              <p className="text-[11px] text-brandText-secondary">Mark a REQUESTED refund as CONFIRMED after payment gateway settlement if webhook arrived offline.</p>
            </div>
            <input placeholder="Booking Reference (e.g. NL-...)" value={refundRefInput} onChange={(e) => setRefundRefInput(e.target.value)} className="px-3 py-2 rounded-xl border border-[#ECECEF] text-xs" />
            <button type="submit" className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-hover">
              Confirm Refund
            </button>
          </form>

          <div className="bg-white p-5 rounded-3xl border border-[#ECECEF] space-y-2.5">
            <h3 className="text-sm font-extrabold text-brandText">System Audit Trail (Latest 100)</h3>
            <div className="max-h-96 overflow-y-auto divide-y divide-[#ECECEF] text-xs">
              {auditLogs.map((log) => (
                <div key={log.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div>
                    <span className="font-extrabold text-brandText">{log.action}</span>{' '}
                    <span className="text-brandText-secondary">({log.entityType} • {log.entityId})</span>
                    {log.details && <p className="text-[11px] text-brandText-muted">{log.details}</p>}
                  </div>
                  <div className="text-right shrink-0 text-[11px] text-brandText-muted">
                    <p>{log.actorMobile}</p>
                    <p>{log.createdAt?.slice(0, 19).replace('T', ' ')}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
export default NightlifeManagePage;
