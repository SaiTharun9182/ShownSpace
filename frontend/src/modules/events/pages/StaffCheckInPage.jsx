import React, { useState, useEffect, useRef } from 'react';
import { QrCode, Search, CheckCircle2, AlertCircle, ShieldCheck, Users, Clock, Camera, CameraOff, Building2 } from 'lucide-react';
import { nightlifeService } from '../services/nightlifeService';
import { useAppStore } from '../store/appStore';

function playFeedbackTone(success = true) {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = success ? 'sine' : 'sawtooth';
    osc.frequency.setValueAtTime(success ? 880 : 240, ctx.currentTime);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.14);
  } catch {
    // Ignore audio context restriction
  }
}

export function StaffCheckInPage() {
  const { authUser, setDemoAuthModalOpen, addToast } = useAppStore();
  const [query, setQuery] = useState('');
  const [lookupResult, setLookupResult] = useState(null);
  const [guestsToAdmit, setGuestsToAdmit] = useState(1);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [lastCheckIn, setLastCheckIn] = useState(null);
  const [assignedVenues, setAssignedVenues] = useState([]);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraStatus, setCameraStatus] = useState('');
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const isStaff = authUser?.role === 'STAFF' || authUser?.role === 'ADMIN';

  useEffect(() => {
    if (!isStaff) return;
    nightlifeService.getStaffVenues()
      .then((res) => setAssignedVenues(Array.isArray(res) ? res : (res.venues || [])))
      .catch(() => setAssignedVenues([]));
  }, [isStaff, authUser?.token]);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
    setCameraStatus('');
  };

  const toggleCameraScanner = async () => {
    if (cameraActive) {
      stopCamera();
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraStatus('Camera access unavailable in this browser context. Paste QR token manually below.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      streamRef.current = stream;
      setCameraActive(true);
      setCameraStatus('Camera ready. Point at QR gate pass...');
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      if ('BarcodeDetector' in window) {
        const detector = new window.BarcodeDetector({ formats: ['qr_code'] });
        const scanLoop = async () => {
          if (!streamRef.current || !videoRef.current) return;
          try {
            const codes = await detector.detect(videoRef.current);
            if (codes.length > 0 && codes[0].rawValue) {
              const token = codes[0].rawValue;
              setQuery(token);
              stopCamera();
              playFeedbackTone(true);
              const res = await nightlifeService.staffLookup(token);
              setLookupResult(res);
              return;
            }
          } catch {
            // Continue scanning frames
          }
          if (streamRef.current) requestAnimationFrame(scanLoop);
        };
        requestAnimationFrame(scanLoop);
      } else {
        setCameraStatus('Camera active (live preview). Enter token manually if BarcodeDetector is unsupported.');
      }
    } catch {
      setCameraStatus('Camera permission denied or unavailable. Enter QR token or Booking Reference manually.');
    }
  };

  const handleLookup = async (e) => {
    e?.preventDefault();
    if (!query.trim()) return;
    setLoading(true);
    setErrorMsg('');
    setLastCheckIn(null);
    try {
      const res = await nightlifeService.staffLookup(query.trim());
      setLookupResult(res);
    } catch (err) {
      setErrorMsg(err.message || 'Lookup failed');
      setLookupResult(null);
    } finally {
      setLoading(false);
    }
  };

  const handleCheckIn = async (qrToken) => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await nightlifeService.staffCheckIn({
        qrToken,
        guestsToAdmit: Number(guestsToAdmit) || 1
      });
      setLastCheckIn(res);
      playFeedbackTone(true);
      navigator.vibrate?.(80);
      addToast({
        title: 'Guest Checked In',
        message: `${res.guestsAdmitted} guest(s) admitted for ${res.bookingReference}`,
        type: 'success'
      });
      const updated = await nightlifeService.staffLookup(res.bookingReference);
      setLookupResult(updated);
    } catch (err) {
      playFeedbackTone(false);
      navigator.vibrate?.([80, 50, 80]);
      setErrorMsg(err.message || 'Check-in rejected');
    } finally {
      setLoading(false);
    }
  };

  if (!isStaff) {
    return (
      <div className="max-w-lg mx-auto py-16 text-center space-y-4 bg-white rounded-3xl border border-border p-8 shadow-card">
        <div className="w-14 h-14 rounded-2xl bg-primary-50 text-primary mx-auto flex items-center justify-center">
          <ShieldCheck className="w-7 h-7" />
        </div>
        <h1 className="text-xl font-black text-brandText">Staff Gate Check-In Access Required</h1>
        <p className="text-xs text-brandText-secondary leading-relaxed">
          Only authenticated venue staff or admin accounts can scan QR passes and record guest check-ins.
        </p>
        <button
          type="button"
          onClick={() => setDemoAuthModalOpen(true)}
          className="px-6 py-2.5 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-hover"
        >
          Sign In as Staff / Admin
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-16">
      <div className="bg-white rounded-3xl border border-border/80 shadow-card p-6 space-y-2">
        <div className="flex items-center gap-2 text-xs font-bold uppercase text-primary">
          <QrCode className="w-4 h-4" />
          <span>Staff Gate Scanner & Verification</span>
        </div>
        <h1 className="text-2xl font-black text-brandText">Parties & Nightlife Check-In Console</h1>
        <p className="text-xs text-brandText-secondary">
          Signed in as <strong>{authUser.fullName}</strong> ({authUser.role}) • Scan or enter QR token or Booking Reference (e.g. <code className="font-mono">ZW-NL-...</code>).
        </p>
        <div className="pt-2 flex flex-wrap items-center gap-2 text-[11px]">
          <span className="font-bold text-brandText-muted flex items-center gap-1">
            <Building2 className="w-3.5 h-3.5 text-primary" /> Authorized Venues:
          </span>
          {assignedVenues.length > 0 ? assignedVenues.map((v) => (
            <span key={v.id} className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold">
              {v.name} ({v.city})
            </span>
          )) : (
            <span className="text-brandText-muted">No venue scope assigned yet — ask an Organizer/Admin in Venue Studio.</span>
          )}
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-border/80 shadow-card p-5 space-y-3">
        <form onSubmit={handleLookup} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-brandText-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Paste QR Token (NLQR-...) or Booking Reference (ZW-NL-...)"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-border text-xs font-mono"
            />
          </div>
          <button
            type="button"
            onClick={toggleCameraScanner}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border ${
              cameraActive ? 'bg-gray-900 text-white border-gray-900' : 'bg-gray-50 text-brandText border-border hover:bg-gray-100'
            }`}
          >
            {cameraActive ? <CameraOff className="w-4 h-4" /> : <Camera className="w-4 h-4 text-primary" />}
            <span>{cameraActive ? 'Stop Camera' : 'Camera QR Scan'}</span>
          </button>
          <button
            type="submit"
            disabled={loading}
            className="px-6 py-2.5 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-hover disabled:opacity-50"
          >
            {loading ? 'Checking...' : 'Lookup Pass'}
          </button>
        </form>

        {cameraActive && (
          <div className="rounded-2xl overflow-hidden bg-black relative max-w-sm mx-auto">
            <video ref={videoRef} playsInline muted className="w-full h-56 object-cover" />
          </div>
        )}
        {cameraStatus && (
          <p className="text-[11px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
            {cameraStatus}
          </p>
        )}
      </div>

      {errorMsg && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
          <AlertCircle className="w-5 h-5 text-rose-600 flex-shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {lastCheckIn && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
          <span>
            Admitted <strong>{lastCheckIn.guestsAdmitted}</strong> guest(s) on <strong>{lastCheckIn.bookingReference}</strong>. Remaining entitlements: {lastCheckIn.remainingEntitlements}.
          </span>
        </div>
      )}

      {lookupResult?.booking && (
        <div className="space-y-5">
          <div className="bg-white rounded-3xl border border-border/80 shadow-card p-6 space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border/70">
              <div>
                <span className="font-mono font-bold text-primary">{lookupResult.booking.bookingReference}</span>
                <h2 className="text-base font-extrabold text-brandText">{lookupResult.booking.eventTitle}</h2>
                <p className="text-brandText-secondary">{lookupResult.booking.venue} • {lookupResult.booking.eventDate}</p>
              </div>
              <span className={`px-3 py-1 rounded-full font-bold text-[11px] ${
                lookupResult.booking.bookingStatus === 'CONFIRMED' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
              }`}>
                {lookupResult.booking.bookingStatus}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div><span className="text-brandText-muted block">Primary Guest</span><strong>{lookupResult.booking.attendeeName}</strong></div>
              <div><span className="text-brandText-muted block">Guest Count</span><strong>{lookupResult.booking.guestCount || lookupResult.booking.quantity}</strong></div>
              <div><span className="text-brandText-muted block">Table</span><strong>{lookupResult.booking.tableCategoryName || 'None'}</strong></div>
              <div><span className="text-brandText-muted block">Tier</span><strong>{lookupResult.booking.ticketTierName || 'Table Only'}</strong></div>
            </div>
          </div>

          <div className="space-y-3">
            {(lookupResult.passes || []).map((p) => {
              const remaining = p.totalEntitlements - p.checkedInCount;
              return (
                <div key={p.id} className="bg-white rounded-2xl border border-border/80 shadow-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-primary">{p.id}</span>
                      <span className="px-2 py-0.5 rounded-full bg-gray-100 font-bold text-[10px]">{p.status}</span>
                    </div>
                    <p className="font-extrabold text-brandText">{p.passHolderName} • {p.tierOrTableName}</p>
                    <p className="text-brandText-secondary flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-primary" />
                      Checked in: <strong>{p.checkedInCount}</strong> / {p.totalEntitlements} (Remaining: {remaining})
                    </p>
                  </div>

                  {remaining > 0 ? (
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min={1}
                        max={remaining}
                        value={Math.min(guestsToAdmit, remaining)}
                        onChange={(e) => setGuestsToAdmit(Number(e.target.value) || 1)}
                        className="w-16 px-2.5 py-2 rounded-xl border border-border text-xs text-center font-bold"
                      />
                      <button
                        type="button"
                        disabled={loading}
                        onClick={() => handleCheckIn(p.qrToken)}
                        className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                      >
                        Check In
                      </button>
                    </div>
                  ) : (
                    <span className="text-xs font-bold text-emerald-700 flex items-center gap-1">
                      <CheckCircle2 className="w-4 h-4" /> Fully Checked In
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          {lookupResult.checkInLogs?.length > 0 && (
            <div className="bg-white rounded-3xl border border-border/80 shadow-card p-5 space-y-2 text-xs">
              <h3 className="font-extrabold text-brandText flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-primary" />
                <span>Check-In Audit History</span>
              </h3>
              {lookupResult.checkInLogs.map((log) => (
                <div key={log.id} className="flex flex-wrap justify-between gap-2 p-2.5 rounded-xl bg-gray-50 border border-border/60">
                  <span>Admitted <strong>{log.guestsAdmitted}</strong> guest(s) on {log.passId} ({log.checkInMethod})</span>
                  <span className="text-brandText-secondary">Staff: {log.staffName} ({log.staffIdentifier}) • {String(log.checkedInAt).slice(0, 19).replace('T', ' ')}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

