import React, { useEffect, useState } from 'react';
import '../../events.css';
import { MyEventsPage } from '../../pages/MyEventsPage';
import { useAuth } from '../../../../store/useAuth';
import { useAppStore } from '../../store/appStore';

export function EventsBookingsSection() {
  const user = useAuth((state) => state.user);
  const token = useAuth((state) => state.token);
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    if (user && token) {
      useAppStore.getState().setAuthUser({
        id: user.id,
        fullName: user.fullName,
        mobileNumber: user.mobileNumber,
        email: user.email || `${user.mobileNumber}@zinewood.local`,
        role: user.role || 'USER',
        token,
      });
    }
    setAuthReady(true);
  }, [user, token]);

  if (!authReady) {
    return <p className="py-12 text-center text-sm text-slate-400">Loading event bookings...</p>;
  }

  return (
    <div className="events-scope min-h-full px-3 py-6 sm:px-5">
      <MyEventsPage />
    </div>
  );
}
