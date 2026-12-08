import React, { useState, useRef, useEffect } from 'react';
import { Send, Pin, Sparkles, MessageSquare, Bot, Check, PinOff, Smile } from 'lucide-react';
import { useRoomsStore } from '../../../store/roomsStore';
import { useAppStore } from '../../../store/appStore';

export function RoomActivityTab({ room }) {
  const { postMessage, updateRoom } = useRoomsStore();
  const { demoUser } = useAppStore();

  const [text, setText] = useState('');
  const [pinCurrent, setPinCurrent] = useState(false);
  const [editingAnnouncement, setEditingAnnouncement] = useState(false);
  const [announcementText, setAnnouncementText] = useState(room?.pinnedAnnouncement || '');

  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [room?.messages]);

  if (!room) return null;

  const currentMember = room.members.find((m) => m.id === demoUser?.id) || {
    id: demoUser?.id || 'usr-veera',
    name: demoUser?.name || 'Veera Reddy',
    avatar: demoUser?.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80'
  };

  const handleSend = (e) => {
    e.preventDefault();
    if (!text.trim()) return;

    postMessage(room.id, {
      text: text.trim(),
      member: currentMember,
      isPinned: pinCurrent
    });

    setText('');
    setPinCurrent(false);
  };

  const handleSaveAnnouncement = (e) => {
    e.preventDefault();
    updateRoom(room.id, { pinnedAnnouncement: announcementText.trim() });
    setEditingAnnouncement(false);
  };

  const formatTime = (ts) => {
    if (!ts) return '';
    const date = new Date(ts);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="bg-white rounded-3xl border border-border/80 shadow-card overflow-hidden flex flex-col h-[650px]">
      {/* Top Announcements Banner */}
      <div className="p-4 bg-gradient-to-r from-primary-50/70 to-rose-50/40 border-b border-primary/20 flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5 flex-1 min-w-0">
          <Pin className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" />
          {editingAnnouncement ? (
            <form onSubmit={handleSaveAnnouncement} className="flex-1 flex gap-2">
              <input
                type="text"
                value={announcementText}
                onChange={(e) => setAnnouncementText(e.target.value)}
                className="w-full text-xs px-2.5 py-1 rounded-lg border border-primary outline-none"
              />
              <button
                type="submit"
                className="px-2.5 py-1 rounded-lg bg-primary text-white text-xs font-bold"
              >
                Save
              </button>
            </form>
          ) : (
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-primary block">
                Pinned Room Announcement
              </span>
              <p className="text-xs font-medium text-brandText leading-relaxed">
                {room.pinnedAnnouncement || 'No pinned announcements yet. Host can pin important updates.'}
              </p>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            setAnnouncementText(room.pinnedAnnouncement || '');
            setEditingAnnouncement(!editingAnnouncement);
          }}
          className="text-[11px] font-bold text-primary hover:text-primary-hover flex-shrink-0"
        >
          {editingAnnouncement ? 'Cancel' : 'Edit'}
        </button>
      </div>

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-gray-50/30">
        {room.messages.map((msg) => {
          if (msg.isSystem) {
            return (
              <div key={msg.id} className="flex items-center justify-center my-3">
                <span className="px-3 py-1 rounded-full bg-gray-100 border border-border text-[11px] text-brandText-secondary font-medium flex items-center gap-1.5 shadow-2xs">
                  <Bot className="w-3.5 h-3.5 text-primary" />
                  <span>{msg.text}</span>
                  <span className="text-[10px] text-brandText-muted">({formatTime(msg.timestamp)})</span>
                </span>
              </div>
            );
          }

          const isMe = msg.memberId === currentMember.id;

          return (
            <div
              key={msg.id}
              className={`flex items-start gap-3 ${isMe ? 'flex-row-reverse' : 'flex-row'}`}
            >
              <img
                src={msg.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${msg.memberName}`}
                alt={msg.memberName}
                className="w-8 h-8 rounded-full object-cover flex-shrink-0 ring-1 ring-border"
              />

              <div className={`max-w-[75%] space-y-1 ${isMe ? 'text-right' : 'text-left'}`}>
                <div className="flex items-center gap-2 text-[11px] text-brandText-muted">
                  <span className="font-bold text-brandText">{isMe ? 'You' : msg.memberName}</span>
                  <span>{formatTime(msg.timestamp)}</span>
                  {msg.isPinned && (
                    <span className="inline-flex items-center gap-0.5 text-primary font-bold">
                      <Pin className="w-2.5 h-2.5" /> Pinned
                    </span>
                  )}
                </div>

                <div
                  className={`p-3 rounded-2xl text-xs leading-relaxed shadow-xs ${
                    isMe
                      ? 'bg-primary text-white rounded-tr-xs'
                      : 'bg-white border border-border text-brandText rounded-tl-xs'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* Message Input Bar */}
      <form onSubmit={handleSend} className="p-3 border-t border-border bg-white flex items-center gap-2">
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={`Message ${room.name} squad...`}
          className="flex-1 px-4 py-2.5 rounded-2xl border border-border text-xs bg-gray-50 focus:bg-white focus:border-primary outline-none"
        />

        <button
          type="button"
          onClick={() => setPinCurrent(!pinCurrent)}
          className={`p-2.5 rounded-xl border transition-colors ${
            pinCurrent
              ? 'bg-primary-50 text-primary border-primary'
              : 'text-brandText-muted hover:bg-gray-100 border-transparent'
          }`}
          title="Pin message as announcement"
        >
          <Pin className="w-4 h-4" />
        </button>

        <button
          type="submit"
          className="px-4 py-2.5 rounded-2xl bg-primary hover:bg-primary-hover text-white text-xs font-bold shadow-md shadow-primary/20 transition-all flex items-center gap-1.5"
        >
          <Send className="w-3.5 h-3.5" />
          <span>Send</span>
        </button>
      </form>
    </div>
  );
}
