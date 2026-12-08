/**
 * Date and Time utilities for Tendy & Trendy Tickets
 */

export function formatDate(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (isNaN(date.getTime())) return isoString;
  return new Intl.DateTimeFormat('en-IN', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  }).format(date);
}

export function formatTime(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  }).format(date);
}

/**
 * Returns days remaining from now to the given event ISO date
 */
export function getDaysRemaining(isoString) {
  if (!isoString) return null;
  const eventDate = new Date(isoString);
  if (isNaN(eventDate.getTime())) return null;
  const now = new Date();
  const diffTime = eventDate.getTime() - now.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays;
}

/**
 * Returns true if the event starts within the next 7 days and is in the future
 */
export function isStartingSoon(isoString) {
  const days = getDaysRemaining(isoString);
  return days !== null && days >= 0 && days <= 7;
}

export function getCountdownBadgeText(isoString) {
  const days = getDaysRemaining(isoString);
  if (days === null) return null;
  if (days === 0) return 'Starts Today!';
  if (days === 1) return 'Tomorrow';
  if (days > 1 && days <= 7) return `In ${days} Days`;
  return null;
}

/**
 * Returns true if the event is running today
 */
export function isEventRunningToday(event) {
  if (!event) return false;
  if (event.isRunningToday) return true;
  if (!event.isoDate) return false;
  const eventDate = new Date(event.isoDate);
  if (isNaN(eventDate.getTime())) return false;
  const now = new Date();
  return (
    eventDate.getFullYear() === now.getFullYear() &&
    eventDate.getMonth() === now.getMonth() &&
    eventDate.getDate() === now.getDate()
  );
}

