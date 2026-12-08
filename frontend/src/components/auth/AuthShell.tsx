import React, { useState } from 'react';
import { ArrowRight, Eye, EyeOff, Film, LockKeyhole, Mail, Phone, Sparkles, UserRound } from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';

interface AuthShellProps {
  eyebrow: string;
  title: string;
  description: string;
  children: React.ReactNode;
  footer: React.ReactNode;
}

export const AuthShell: React.FC<AuthShellProps> = ({ eyebrow, title, description, children, footer }) => {
  const reduceMotion = useReducedMotion();

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-background text-brandText">
      <div className="pointer-events-none absolute inset-0">
        <img
          src="/images/zinewood-theatre.svg"
          alt=""
          aria-hidden="true"
          className="h-full w-full object-cover object-[35%_center] opacity-100 md:object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#071326]/60 via-[#071326]/30 to-[#071326]/65" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#071326]/55 via-transparent to-[#071326]/35" />
      </div>
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute -left-48 top-1/4 h-96 w-96 rounded-full bg-[#ff9a43]/10 blur-[100px]"
        animate={reduceMotion ? undefined : { x: [0, 40, 0], opacity: [0.35, 0.65, 0.35] }}
        transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
      />

      <main className="relative z-10 mx-auto grid w-full max-w-7xl flex-1 items-center gap-8 px-4 pb-10 pt-4 sm:px-6 md:grid-cols-[minmax(0,1fr)_minmax(390px,470px)] lg:gap-16 lg:px-8">
        <motion.aside
          initial={reduceMotion ? false : { opacity: 0, x: -24 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.65, ease: 'easeOut' }}
          className="hidden max-w-xl md:block"
        >
          <span className="inline-flex items-center gap-2 rounded-full border border-[#f4c86d]/25 bg-black/25 px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-[0.22em] text-[#f7d98a] backdrop-blur-md">
            <Sparkles className="h-3.5 w-3.5" /> Movies · Events · Sports
          </span>
          <h2 className="mt-7 font-serif text-5xl font-bold leading-[1.08] text-[#ffe2a1] lg:text-6xl">
            Your next
            <br />
            great night
            <br />
            <span className="text-white">starts here.</span>
          </h2>
          <p className="mt-5 max-w-md text-sm leading-7 text-white/65 lg:text-base">
            Find the show that makes you smile, bring your favorite people, and leave the little details to us.
          </p>
          <div className="mt-8 flex flex-wrap gap-2">
            {[
              { label: 'Choose your moment', icon: Film },
              { label: 'Book in a few taps', icon: ArrowRight },
              { label: 'Enjoy the show', icon: Sparkles },
            ].map(({ label, icon: Icon }, index) => (
              <motion.span
                key={label}
                initial={reduceMotion ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: reduceMotion ? 0 : 0.35, delay: reduceMotion ? 0 : 0.15 + index * 0.1 }}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-black/25 px-3 py-2 text-[10px] font-semibold text-white/70 backdrop-blur"
              >
                <Icon className="h-3 w-3 text-[#f7d98a]" /> {label}
              </motion.span>
            ))}
          </div>
        </motion.aside>

        <motion.section
          initial={reduceMotion ? false : { opacity: 0, y: 18, scale: 0.99 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: reduceMotion ? 0 : 0.5, ease: 'easeOut' }}
          className="mx-auto w-full max-w-[470px] rounded-[28px] border border-[#D6A34A]/35 bg-[#101F35]/90 p-6 shadow-[0_24px_90px_rgba(0,0,0,0.65),0_0_35px_rgba(214,163,74,0.08)] backdrop-blur-xl sm:bg-[#101F35]/95 sm:p-8"
        >
          <div className="mb-6">
            <p className="mb-2 text-[10px] font-extrabold tracking-[0.22em] text-[#f7d98a]">{eyebrow}</p>
            <h1 className="font-serif text-3xl font-bold leading-tight text-[#ffe2a1] sm:text-[2.1rem]">{title}</h1>
            <p className="mt-2 text-sm leading-relaxed text-[#d7c9bd]">{description}</p>
          </div>
          {children}
          <p className="mt-6 border-t border-[#f4c86d]/15 pt-5 text-center text-xs text-[#cbbcb0]">{footer}</p>
        </motion.section>
      </main>
    </div>
  );
};

interface FieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  icon?: React.ReactNode;
}

const iconForField = (id?: string) => {
  if (id?.toLowerCase().includes('password')) return LockKeyhole;
  if (id?.toLowerCase().includes('mobile') || id?.toLowerCase().includes('phone')) return Phone;
  if (id?.toLowerCase().includes('name')) return UserRound;
  if (id?.toLowerCase().includes('email')) return Mail;
  return Film;
};

export const Field: React.FC<FieldProps> = ({ label, id, type, icon, ...rest }) => {
  const [showPassword, setShowPassword] = useState(false);
  const Icon = icon ? null : iconForField(id);
  const isPassword = type === 'password';

  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#e7ca8a]">
        {label}
      </label>
      <div className="group relative">
        <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-[#b8a894] transition-colors group-focus-within:text-[#f7d98a]">
          {icon ?? (Icon && <Icon className="h-4 w-4" aria-hidden="true" />)}
        </span>
        <input
          id={id}
          {...rest}
          type={isPassword && showPassword ? 'text' : type}
          className="w-full rounded-xl border border-[#D6A34A]/25 bg-[#071326]/75 py-3 pl-10 pr-11 text-sm text-[#F8F6F0] placeholder:text-[#AEBBD0]/70 shadow-inner shadow-black/20 outline-none transition duration-200 focus:border-[#F2B45C]/80 focus:bg-[#152842]/90 focus:ring-2 focus:ring-[#F2B45C]/15"
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword((visible) => !visible)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            aria-pressed={showPassword}
            className="absolute inset-y-0 right-2 flex w-9 items-center justify-center rounded-lg text-[#b8a894] transition hover:text-[#f7d98a] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#f7d98a]"
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        )}
      </div>
    </div>
  );
};

export const FormMessage: React.FC<{ type: 'error' | 'success'; children: React.ReactNode }> = ({ type, children }) => (
  <div
    role="status"
    className={`rounded-xl border p-3 text-xs ${
      type === 'error'
        ? 'border-rose-700/50 bg-rose-950/45 text-rose-200'
        : 'border-emerald-700/40 bg-emerald-950/35 text-emerald-200'
    }`}
  >
    {children}
  </div>
);

export const SubmitButton: React.FC<{ loading: boolean; children: React.ReactNode }> = ({ loading, children }) => (
  <button
    type="submit"
    disabled={loading}
    className="group flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#f7d071] via-[#f2b84f] to-[#e99b2f] py-3.5 text-sm font-extrabold text-[#211007] shadow-[0_12px_30px_rgba(229,151,49,0.27)] transition duration-200 hover:-translate-y-0.5 hover:brightness-110 hover:shadow-[0_15px_36px_rgba(229,151,49,0.38)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffe2a1] disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transform-none motion-reduce:transition-none"
  >
    {loading ? (
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#211007]/30 border-t-[#211007]" aria-hidden="true" />
    ) : null}
    {children}
    {!loading && <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />}
  </button>
);
