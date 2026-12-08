import React, { useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { useEventOrganiserStore } from '../../store/eventOrganiserStore';

export function EventOrganiserRouteShell() {
  const loadCatalog = useEventOrganiserStore((state) => state.loadCatalog);
  const error = useEventOrganiserStore((state) => state.error);
  useEffect(() => { loadCatalog(); }, [loadCatalog]);
  return (
    <div className="space-y-4">
      {error && <div role="status" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">{error}</div>}
      <Outlet />
    </div>
  );
}
