import React, { useState } from 'react';
import { Copy, Check, Mail, Send, X, Users, ShieldAlert, Sparkles, UserPlus } from 'lucide-react';
import { motion } from 'framer-motion';
import { useRoomsStore } from '../../store/roomsStore';
import { useAppStore } from '../../store/appStore';

export function InviteModal() {
  const { inviteModalOpen, activeInviteRoom, closeInviteModal, inviteMemberByEmail } = useRoomsStore();
  const { addToast } = useAppStore();

  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [email, setEmail] = useState('');
  const [sending, setSending] = useState(false);

  if (!inviteModalOpen || !activeInviteRoom) return null;

  const roomLink = `${window.location.origin}/events/squad-booking/${activeInviteRoom.id}?code=${activeInviteRoom.code}`;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(roomLink);
    setCopiedLink(true);
    addToast({ title: 'Link Copied', message: 'Shareable room link copied to clipboard.', type: 'success' });
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(activeInviteRoom.code);
    setCopiedCode(true);
    addToast({ title: 'Code Copied', message: `Code "${activeInviteRoom.code}" copied to clipboard.`, type: 'success' });
    setTimeout(() => setCopiedCode(false), 2500);
  };

  const handleSendEmail = (e) => {
    e.preventDefault();
    if (!email.trim() || !email.includes('@')) return;

    setSending(true);
    setTimeout(() => {
      inviteMemberByEmail(activeInviteRoom.id, email);
      setSending(false);
      setEmail('');
      addToast({
        title: 'Invitation Sent (Simulated)',
        message: `An invitation to join "${activeInviteRoom.name}" was dispatched to ${email}.`,
        type: 'info'
      });
    }, 400);
  };

  const confirmedCount = activeInviteRoom.members.filter((m) => m.status === 'confirmed').length;
  const pendingCount = activeInviteRoom.members.filter((m) => m.status === 'invited').length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={closeInviteModal}
        className="fixed inset-0 bg-black/60 backdrop-blur-sm"
      />

      {/* Dialog */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-border p-6 z-10 space-y-5"
      >
        <div className="flex items-center justify-between pb-3 border-b border-border/80">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
              <UserPlus className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-brandText">Invite Friends to Room</h3>
              <p className="text-xs text-brandText-secondary truncate max-w-[280px]">
                {activeInviteRoom.name}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={closeInviteModal}
            className="p-1 rounded-xl text-brandText-muted hover:text-brandText hover:bg-gray-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 1. Shareable Link */}
        <div className="space-y-1.5">
          <label className="block text-xs font-bold uppercase tracking-wider text-brandText">
            Shareable Invitation Link
          </label>
          <div className="flex items-center gap-2">
            <input
              type="text"
              readOnly
              value={roomLink}
              className="flex-1 px-3.5 py-2.5 rounded-xl border border-border bg-gray-50 text-xs font-mono text-brandText-secondary truncate select-all outline-none"
            />
            <button
              type="button"
              onClick={handleCopyLink}
              className="px-4 py-2.5 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-hover shadow-xs flex items-center gap-1.5 transition-all flex-shrink-0"
            >
              {copiedLink ? <Check className="w-3.5 h-3.5 text-white" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedLink ? 'Copied' : 'Copy Link'}</span>
            </button>
          </div>
        </div>

        {/* 2. Room Code */}
        <div className="p-4 rounded-2xl bg-gray-50 border border-border/80 flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-brandText-muted uppercase tracking-wider block">
              Room Secret Code
            </span>
            <span className="text-xl font-black font-mono tracking-widest text-primary">
              {activeInviteRoom.code}
            </span>
          </div>

          <button
            type="button"
            onClick={handleCopyCode}
            className="px-3 py-1.5 rounded-xl bg-white border border-border text-xs font-semibold text-brandText hover:border-gray-300 shadow-xs flex items-center gap-1.5"
          >
            {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-primary" />}
            <span>{copiedCode ? 'Copied' : 'Copy Code'}</span>
          </button>
        </div>

        {/* 3. Send Simulated Email Invite */}
        <form onSubmit={handleSendEmail} className="space-y-1.5">
          <label className="block text-xs font-bold uppercase tracking-wider text-brandText">
            Invite via Email
          </label>
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Mail className="w-4 h-4 text-brandText-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                placeholder="friend@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-border text-xs text-brandText bg-white focus:border-primary outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={sending}
              className="px-4 py-2.5 rounded-xl bg-gray-900 text-white text-xs font-bold hover:bg-black transition-colors flex items-center gap-1.5 flex-shrink-0 disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{sending ? 'Sending...' : 'Invite'}</span>
            </button>
          </div>
          <p className="text-[11px] text-brandText-muted">
            *Prototype mode: Invites are simulated in the local session without real SMTP mail dispatch.
          </p>
        </form>

        {/* Member Capacity status */}
        <div className="pt-2 border-t border-border/60 flex items-center justify-between text-xs text-brandText-secondary">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-primary" />
            <span>
              Group Capacity: <strong>{confirmedCount + pendingCount} / {activeInviteRoom.maxMembers}</strong>
            </span>
          </div>
          <span className="text-[11px] text-brandText-muted">
            {activeInviteRoom.maxMembers - (confirmedCount + pendingCount)} slots remaining
          </span>
        </div>

        <button
          type="button"
          onClick={closeInviteModal}
          className="w-full py-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-xs font-bold text-brandText transition-colors text-center"
        >
          Done
        </button>
      </motion.div>
    </div>
  );
}
