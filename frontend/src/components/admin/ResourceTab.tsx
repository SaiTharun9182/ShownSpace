import React, { useCallback, useEffect, useState } from 'react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import { adminGet, adminSend, apiGet } from '../../services/api';
import { FormMessage } from '../auth/AuthShell';
import { EmptyState, StatusPill } from '../ui/PageShell';

export interface FieldDef {
  key: string;
  label: string;
  type?: 'text' | 'number' | 'date' | 'time' | 'datetime-local' | 'textarea';
  required?: boolean;
  step?: string;
}
export interface ColumnDef {
  label: string;
  render: (row: any) => React.ReactNode;
}

interface ResourceTabProps {
  /** admin path ("movies") or a full /api/... url */
  listUrl: string;
  columns: ColumnDef[];
  fields?: FieldDef[];
  createUrl?: string;
  updateUrl?: (row: any) => string;
  deleteUrl?: (row: any) => string;
  /** convert a table row into form values (defaults to the row itself) */
  toForm?: (row: any) => Record<string, any>;
  extraActions?: (row: any, reload: () => void, setMsg: (m: { type: 'error' | 'success'; text: string } | null) => void) => React.ReactNode;
  toolbar?: React.ReactNode;
  noun: string;
}

const input = 'w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-rose-500 focus:outline-none';

export const ResourceTab: React.FC<ResourceTabProps> = ({
  listUrl, columns, fields = [], createUrl, updateUrl, deleteUrl, toForm, extraActions, toolbar, noun,
}) => {
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<{ type: 'error' | 'success'; text: string } | null>(null);
  const [editing, setEditing] = useState<{ row: any | null; values: Record<string, any> } | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = listUrl.startsWith('/api/') ? await apiGet(listUrl) : await adminGet(listUrl);
      setRows(Array.isArray(data) ? data : []);
    } catch (e: any) {
      setMsg({ type: 'error', text: e.message });
    } finally {
      setLoading(false);
    }
  }, [listUrl]);

  useEffect(() => {
    load();
  }, [load]);

  const openNew = () => setEditing({ row: null, values: {} });
  const openEdit = (row: any) => setEditing({ row, values: toForm ? toForm(row) : { ...row } });

  const buildBody = (values: Record<string, any>) => {
    const body: Record<string, any> = {};
    for (const f of fields) {
      const raw = values[f.key];
      if (raw === undefined || raw === null || raw === '') continue;
      body[f.key] = f.type === 'number' ? Number(raw) : raw;
    }
    return body;
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setBusy(true);
    setMsg(null);
    try {
      const body = buildBody(editing.values);
      if (editing.row) await adminSend('PUT', updateUrl!(editing.row), body);
      else await adminSend('POST', createUrl!, body);
      setEditing(null);
      setMsg({ type: 'success', text: `${noun} saved.` });
      await load();
    } catch (err: any) {
      setMsg({ type: 'error', text: err.message });
    } finally {
      setBusy(false);
    }
  };

  const remove = async (row: any) => {
    if (!window.confirm(`Delete this ${noun.toLowerCase()}?`)) return;
    try {
      await adminSend('DELETE', deleteUrl!(row));
      setMsg({ type: 'success', text: `${noun} deleted.` });
      await load();
    } catch (err: any) {
      setMsg({ type: 'error', text: err.message });
    }
  };

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-400">{loading ? 'Loading…' : `${rows.length} record(s)`}</p>
        <div className="flex items-center gap-2">
          {toolbar}
          {createUrl && fields.length > 0 && (
            <button onClick={openNew} className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3 py-2 text-xs font-bold text-white hover:bg-rose-500">
              <Plus className="h-4 w-4" /> New {noun.toLowerCase()}
            </button>
          )}
        </div>
      </div>
      {msg && <div className="mb-4"><FormMessage type={msg.type}>{msg.text}</FormMessage></div>}

      {!loading && rows.length === 0 ? (
        <EmptyState text={`No ${noun.toLowerCase()} records.`} />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-800">
          <table className="w-full text-sm">
            <thead className="bg-slate-900 text-xs uppercase tracking-wide text-slate-400">
              <tr>
                {columns.map((c) => <th key={c.label} className="px-4 py-3 text-left font-semibold">{c.label}</th>)}
                {(updateUrl || deleteUrl || extraActions) && <th className="px-4 py-3 text-right font-semibold">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {rows.map((row, i) => (
                <tr key={row.id ?? i} className="bg-slate-900/40">
                  {columns.map((c) => <td key={c.label} className="px-4 py-3 text-slate-200">{c.render(row)}</td>)}
                  {(updateUrl || deleteUrl || extraActions) && (
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        {extraActions?.(row, load, setMsg)}
                        {updateUrl && fields.length > 0 && (
                          <button onClick={() => openEdit(row)} className="rounded-lg border border-slate-700 p-1.5 text-slate-300 hover:text-white" aria-label="Edit"><Pencil className="h-3.5 w-3.5" /></button>
                        )}
                        {deleteUrl && (
                          <button onClick={() => remove(row)} className="rounded-lg border border-slate-700 p-1.5 text-slate-300 hover:text-rose-300" aria-label="Delete"><Trash2 className="h-3.5 w-3.5" /></button>
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm">
          <form onSubmit={save} className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-slate-800 bg-slate-900 p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-white">{editing.row ? 'Edit' : 'New'} {noun.toLowerCase()}</h3>
              <button type="button" onClick={() => setEditing(null)} className="rounded-lg border border-slate-700 p-1.5 text-slate-400" aria-label="Close"><X className="h-4 w-4" /></button>
            </div>
            <div className="space-y-3">
              {fields.map((f) => (
                <div key={f.key}>
                  <label className="mb-1 block text-xs font-semibold text-slate-400">{f.label}{f.required ? ' *' : ''}</label>
                  {f.type === 'textarea' ? (
                    <textarea className={input} rows={3} required={f.required} value={editing.values[f.key] ?? ''}
                      onChange={(e) => setEditing({ ...editing, values: { ...editing.values, [f.key]: e.target.value } })} />
                  ) : (
                    <input className={input} type={f.type || 'text'} step={f.step} required={f.required} value={editing.values[f.key] ?? ''}
                      onChange={(e) => setEditing({ ...editing, values: { ...editing.values, [f.key]: e.target.value } })} />
                  )}
                </div>
              ))}
            </div>
            <button disabled={busy} className="mt-5 w-full rounded-xl bg-gradient-to-r from-rose-600 to-rose-500 py-3 text-sm font-bold text-white disabled:opacity-50">
              {busy ? 'Saving…' : 'Save'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};

export const ActiveCell: React.FC<{ row: any }> = ({ row }) => <StatusPill status={row.active === false ? 'INACTIVE' : 'ACTIVE'} />;
