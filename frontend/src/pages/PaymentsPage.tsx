import React, { useEffect, useState } from 'react';
import { PageShell, EmptyState, Panel, StatusPill } from '../components/ui/PageShell';
import { FormMessage } from '../components/auth/AuthShell';
import { PaymentHistoryItem, fetchPaymentHistory } from '../services/api';

const money = (n: number) => `₹${Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

export default function PaymentsPage() {
  const [items, setItems] = useState<PaymentHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchPaymentHistory()
      .then((d) => setItems([...d].sort((a, b) => String(b.paymentTime).localeCompare(String(a.paymentTime)))))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const paid = items.filter((p) => ['SUCCESS', 'PAID', 'COMPLETED'].includes(String(p.paymentStatus).toUpperCase()));
  const total = paid.reduce((sum, p) => sum + Number(p.amount || 0), 0);

  return (
    <PageShell eyebrow="WALLET" title="Payment history" subtitle="Every payment made for your movie bookings.">
      {error && <div className="mb-4"><FormMessage type="error">{error}</FormMessage></div>}
      {loading ? (
        <p className="text-sm text-[#d7c9a5]">Loading…</p>
      ) : items.length === 0 ? (
        <EmptyState text="No payments yet. Book a movie to see it here." />
      ) : (
        <>
          <div className="grid sm:grid-cols-2 gap-4 mb-6">
            <Panel><p className="text-xs uppercase tracking-[0.12em] text-[#f7d98a]">Payments</p><p className="text-2xl font-black text-white mt-1">{items.length}</p></Panel>
            <Panel><p className="text-xs uppercase tracking-[0.12em] text-[#f7d98a]">Total paid</p><p className="text-2xl font-black text-emerald-300 mt-1">{money(total)}</p></Panel>
          </div>
          <div className="overflow-x-auto rounded-2xl border border-[#f4c86d]/25 bg-[#120d13]/80">
            <table className="w-full text-sm">
              <thead className="bg-[#1a1012] text-[#d7c9a5] text-xs uppercase tracking-wide">
                <tr>
                  {['Date', 'Booking', 'Method', 'Amount', 'Status', 'Transaction'].map((h) => (
                    <th key={h} className="text-left px-4 py-3 font-semibold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f4c86d]/15">
                {items.map((p) => (
                  <tr key={p.paymentId} className="bg-[#0f1117]/50">
                    <td className="px-4 py-3 text-[#f5ead9]">{p.paymentTime ? new Date(p.paymentTime).toLocaleString() : '—'}</td>
                    <td className="px-4 py-3 font-mono text-xs text-white">{p.bookingReference}</td>
                    <td className="px-4 py-3 text-[#f5ead9]">{String(p.paymentMethod || '').replace('_', ' ')}</td>
                    <td className="px-4 py-3 font-bold text-white">{money(p.amount)}</td>
                    <td className="px-4 py-3"><StatusPill status={p.paymentStatus} /></td>
                    <td className="px-4 py-3 font-mono text-xs text-[#d7c9a5]">{p.transactionReference || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </PageShell>
  );
}
