import React from 'react';

interface PageShellProps {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  wide?: boolean;
  actions?: React.ReactNode;
  children: React.ReactNode;
}

/** Common page frame: title block + content. */
export const PageShell: React.FC<PageShellProps> = ({ eyebrow, title, subtitle, wide, actions, children }) => (
  <div className="relative min-h-screen overflow-hidden bg-background text-brandText">
    <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(214,163,74,0.12),transparent_24%),radial-gradient(circle_at_bottom,_rgba(36,74,125,0.18),transparent_32%)]" />
    <main className={`${wide ? 'max-w-7xl' : 'max-w-5xl'} relative z-10 mx-auto px-4 sm:px-6 py-10`}>
      <div className="flex items-start justify-between gap-4 flex-wrap mb-8">
        <div>
          {eyebrow && <p className="text-[11px] font-bold tracking-[0.2em] text-[#f7d98a] mb-2">{eyebrow}</p>}
          <h1 className="text-2xl sm:text-3xl font-black text-white">{title}</h1>
          {subtitle && <p className="text-sm text-[#d7c9a5] mt-2 max-w-2xl">{subtitle}</p>}
        </div>
        {actions}
      </div>
      {children}
    </main>
  </div>
);

export const Panel: React.FC<{ className?: string; children: React.ReactNode }> = ({ className = '', children }) => (
  <div className={`rounded-2xl border border-[#D6A34A]/25 bg-[#101F35]/85 p-5 shadow-[0_0_18px_rgba(0,0,0,0.24)] ${className}`}>{children}</div>
);

export const EmptyState: React.FC<{ text: string; children?: React.ReactNode }> = ({ text, children }) => (
  <div className="rounded-2xl border border-dashed border-[#D6A34A]/25 bg-[#101F35]/60 py-14 text-center">
    <p className="text-sm text-[#d7c9a5]">{text}</p>
    {children && <div className="mt-4">{children}</div>}
  </div>
);

export const StatusPill: React.FC<{ status: string }> = ({ status }) => {
  const s = (status || '').toUpperCase();
  const cls =
    ['CONFIRMED', 'APPROVED', 'SUCCESS', 'PAID', 'COMPLETED', 'ACTIVE', 'NOTIFIED'].includes(s)
      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
      : ['REJECTED', 'FAILED', 'CANCELLED', 'INACTIVE'].includes(s)
      ? 'bg-rose-500/15 text-rose-300 border-rose-500/30'
      : 'bg-amber-500/15 text-amber-300 border-amber-500/30';
  return <span className={`inline-block px-2.5 py-0.5 rounded-full border text-[10px] font-bold tracking-wide ${cls}`}>{s || '—'}</span>;
};
