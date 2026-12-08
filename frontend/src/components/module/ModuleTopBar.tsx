import React from 'react';
import { NotificationDropdown } from '../navbar/NotificationDropdown';
import { useAuth } from '../../store/useAuth';
import { Logo } from '../ui/Logo';

/** Slim brand bar shown above full-page modules (Sports): way back home + the main notification bell. */
export const ModuleTopBar: React.FC<{ title: string }> = ({ title }) => {
  const { user } = useAuth();
  return (
    <div className="sticky top-0 z-[60] border-b border-[#D6A34A]/20 bg-[#071326]/95 text-[#F8F6F0] backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
        <Logo to="/home" compact />
        <span className="hidden sm:inline text-xs font-bold tracking-wide text-[#AEBBD0]">/ {title}</span>
      </div>
        <div className="flex items-center gap-2">
          <span className="hidden sm:inline text-xs text-slate-400 truncate max-w-[160px]">{user?.fullName}</span>
          <NotificationDropdown />
        </div>
      </div>
    </div>
  );
};
