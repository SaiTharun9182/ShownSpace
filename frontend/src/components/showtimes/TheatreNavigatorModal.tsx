import React, { useEffect, useMemo, useState } from 'react';
import { Accessibility, ArrowRight, Footprints, MapPinned, X } from 'lucide-react';
import { NavNode, NavPath, fetchNavLocations, fetchNavPaths } from '../../services/api';

const ICON: Record<string, string> = {
  ENTRANCE: '🚪', TICKET_COUNTER: '🎟️', FOOD_COURT: '🍿', RESTROOM: '🚻', LIFT: '🛗', AUDITORIUM: '🎬', PARKING: '🅿️',
};

/** Inside-the-theatre guide: key locations and walking paths, with a wheelchair-accessible filter. */
export const TheatreNavigatorModal: React.FC<{ theatreId: number; theatreName: string; onClose: () => void }> = ({
  theatreId, theatreName, onClose,
}) => {
  const [nodes, setNodes] = useState<NavNode[]>([]);
  const [paths, setPaths] = useState<NavPath[]>([]);
  const [accessibleOnly, setAccessibleOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [from, setFrom] = useState<number | ''>('');

  useEffect(() => {
    setLoading(true);
    Promise.all([fetchNavLocations(theatreId), fetchNavPaths(theatreId, accessibleOnly)])
      .then(([n, p]) => {
        setNodes(n);
        setPaths(p);
        setError(null);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [theatreId, accessibleOnly]);

  const shown = useMemo(() => (from === '' ? paths : paths.filter((p) => p.fromNodeId === from)), [paths, from]);

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-slate-800 bg-slate-900 shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-slate-800 p-5">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-cyan-400">Inside the theatre</p>
            <h2 className="mt-1 text-lg font-extrabold text-white">{theatreName}</h2>
          </div>
          <button onClick={onClose} className="rounded-lg border border-slate-700 p-1.5 text-slate-400 hover:text-white" aria-label="Close">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="overflow-y-auto p-5 space-y-5">
          {error && <p className="rounded-lg bg-rose-950/60 px-3 py-2 text-sm text-rose-300">{error}</p>}
          {loading ? (
            <p className="text-sm text-slate-400">Loading theatre map…</p>
          ) : nodes.length === 0 ? (
            <p className="text-sm text-slate-400">This theatre has no indoor map yet.</p>
          ) : (
            <>
              <div>
                <h3 className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-400">
                  <MapPinned className="h-4 w-4" /> Locations
                </h3>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {nodes.map((n) => (
                    <button
                      key={n.id}
                      onClick={() => setFrom(from === n.id ? '' : n.id)}
                      className={`rounded-xl border p-3 text-left text-xs transition ${
                        from === n.id ? 'border-cyan-500/60 bg-cyan-500/10' : 'border-slate-800 bg-slate-950/60 hover:border-slate-600'
                      }`}
                    >
                      <span className="text-lg">{ICON[n.nodeType] || '📍'}</span>
                      <span className="mt-1 block font-bold text-slate-100">{n.name}</span>
                      {n.description && <span className="block text-[11px] text-slate-500">{n.description}</span>}
                    </button>
                  ))}
                </div>
                <p className="mt-2 text-[11px] text-slate-500">Tap a location to see where you can walk from there.</p>
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between gap-3">
                  <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-400">
                    <Footprints className="h-4 w-4" /> Walking paths
                  </h3>
                  <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-300">
                    <input type="checkbox" checked={accessibleOnly} onChange={(e) => setAccessibleOnly(e.target.checked)} className="accent-cyan-500" />
                    <Accessibility className="h-4 w-4 text-cyan-400" /> Wheelchair-accessible only
                  </label>
                </div>
                {shown.length === 0 ? (
                  <p className="text-sm text-slate-400">No paths to show.</p>
                ) : (
                  <ul className="space-y-2">
                    {shown.map((p) => (
                      <li key={p.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/60 px-3 py-2.5 text-xs">
                        <span className="flex min-w-0 items-center gap-2 font-semibold text-slate-100">
                          <span className="truncate">{p.fromNodeName}</span>
                          <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                          <span className="truncate">{p.toNodeName}</span>
                        </span>
                        <span className="shrink-0 text-right text-slate-400">
                          {Number(p.distance).toFixed(0)} m · {p.accessible ? '♿ accessible' : 'stairs'}
                          {p.description ? <span className="block text-[11px] text-slate-500">{p.description}</span> : null}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
