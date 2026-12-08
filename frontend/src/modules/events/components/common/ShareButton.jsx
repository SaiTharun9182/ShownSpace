import React from 'react';
import { motion } from 'framer-motion';
import { Share2 } from 'lucide-react';
import { useAppStore } from '../../store/appStore';

export function ShareButton({
  title,
  text,
  url,
  className = '',
  size = 'md',
  showLabel = false
}) {
  const { addToast } = useAppStore();

  const handleShare = async (e) => {
    e.preventDefault();
    e.stopPropagation();

    const shareUrl = url || window.location.href;
    const shareData = {
      title: title || 'Tendy & Trendy Tickets Event',
      text: text || 'Check out this event on Tendy & Trendy Tickets!',
      url: shareUrl
    };

    if (navigator.share && navigator.canShare && navigator.canShare(shareData)) {
      try {
        await navigator.share(shareData);
        return;
      } catch (err) {
        if (err.name !== 'AbortError') {
          // fallback to clipboard
        } else {
          return;
        }
      }
    }

    // Fallback: Copy to clipboard
    try {
      await navigator.clipboard.writeText(shareUrl);
      addToast({
        title: 'Link Copied!',
        message: 'Event link copied to your clipboard.',
        type: 'success'
      });
    } catch (err) {
      addToast({
        title: 'Sharing',
        message: shareUrl,
        type: 'info'
      });
    }
  };

  const sizeClasses = {
    sm: 'w-8 h-8 p-1.5',
    md: 'w-10 h-10 p-2',
    lg: 'w-12 h-12 p-2.5'
  };

  const iconSizes = {
    sm: 'w-4 h-4',
    md: 'w-5 h-5',
    lg: 'w-6 h-6'
  };

  return (
    <div className="relative inline-flex items-center">
      <motion.button
        type="button"
        onClick={handleShare}
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        className={`flex items-center justify-center rounded-full bg-white/90 backdrop-blur-md text-brandText-secondary hover:text-brandText hover:bg-white border border-black/5 shadow-sm transition-colors ${sizeClasses[size]} ${className}`}
        aria-label="Share event"
      >
        <Share2 className={`${iconSizes[size]} stroke-[2]`} />
      </motion.button>
      {showLabel && (
        <span className="ml-2 text-xs font-medium text-brandText-secondary">Share</span>
      )}
    </div>
  );
}
