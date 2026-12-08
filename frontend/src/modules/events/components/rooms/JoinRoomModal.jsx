import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { KeyRound, ArrowRight, X, AlertCircle, Sparkles, CheckCircle2 } from 'lucide-react';
import { motion } from 'framer-motion';
import { useRoomsStore } from '../../store/roomsStore';
import { useAppStore } from '../../store/appStore';

export function JoinRoomModal() {
  const navigate = useNavigate();
  const { joinModalOpen, closeJoinModal, joinRoomByCode, rooms } = useRoomsStore();
  const { demoUser, addToast } = useAppStore();

  const [code, setCode] = useState('');
  const [error, setError] = useState('');

  if (!joinModalOpen) return null;

  const handleJoin = (e) => {
    e?.preventDefault();
    setError('');

    if (!code.trim()) {
      setError('Please enter a valid 4 to 8 character invitation code.');
      return;
    }

    const res = joinRoomByCode(code.trim(), demoUser);
    if (!res.success) {
      setError(res.error || 'Room not found with that code.');
      return;
    }

    addToast({
      title: 'Joined Room!',
      message: `You are now in "${res.room.name}".`,
      type: 'success'
    });

    closeJoinModal();
    setCode('');
    navigate(`/events/squad-booking/${res.room.id}`);
  };

  const sampleCodes = rooms
    .filter((r) => r.status !== 'confirmed')
    .slice(0, 2)
    .map((r) => ({ code: r.code, name: r.name }));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={closeJoinModal}
        className="fixed inset-0 bg-black/60 backdrop-blur-sm"
      />

      {/* Dialog */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border border-border p-6 z-10 space-y-5"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-brandText">Join Booking Room</h3>
              <p className="text-xs text-brandText-secondary">Enter friend's invitation code</p>
            </div>
          </div>

          <button
            type="button"
            onClick={closeJoinModal}
            className="p-1 rounded-xl text-brandText-muted hover:text-brandText hover:bg-gray-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleJoin} className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-brandText mb-1.5">
              Room Invitation Code
            </label>
            <div className="relative">
              <input
                type="text"
                required
                value={code}
                onChange={(e) => {
                  setCode(e.target.value.toUpperCase());
                  setError('');
                }}
                placeholder="e.g., ZINI-7842"
                maxLength={12}
                className="w-full uppercase font-mono tracking-wider px-4 py-3 rounded-2xl border border-border text-center text-lg font-bold text-brandText focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none"
              />
            </div>

            {error && (
              <div className="mt-2 flex items-center gap-1.5 text-xs text-rose-600 font-medium">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}
          </div>

          {/* Sample Demo Codes */}
          {sampleCodes.length > 0 && (
            <div className="pt-2 border-t border-border/60">
              <span className="text-[10px] font-bold uppercase tracking-wider text-brandText-muted block mb-1.5">
                Quick Demo Codes to Test:
              </span>
              <div className="flex flex-wrap gap-2">
                {sampleCodes.map((s) => (
                  <button
                    key={s.code}
                    type="button"
                    onClick={() => setCode(s.code)}
                    className="px-2.5 py-1 rounded-xl bg-gray-100 hover:bg-primary-50 hover:text-primary text-xs font-mono font-bold text-brandText transition-colors flex items-center gap-1"
                  >
                    <span>{s.code}</span>
                    <span className="text-[10px] font-sans text-brandText-muted truncate max-w-[120px]">
                      ({s.name})
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="flex gap-2.5 pt-2">
            <button
              type="button"
              onClick={closeJoinModal}
              className="flex-1 py-3 rounded-2xl bg-gray-100 hover:bg-gray-200 text-xs font-bold text-brandText transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 py-3 rounded-2xl bg-primary hover:bg-primary-hover text-white text-xs font-bold shadow-md shadow-primary/20 transition-all flex items-center justify-center gap-1.5"
            >
              <span>Enter Room</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
