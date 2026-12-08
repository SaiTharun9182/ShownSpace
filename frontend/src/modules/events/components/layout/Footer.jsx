import React from 'react';
import { Link } from 'react-router-dom';
import { Ticket, ShieldCheck, Heart, Sparkles, Mail, MapPin, Award } from 'lucide-react';
import { CITIES } from '../../data/cities';
import { DISCOVERY_CATEGORIES } from '../../data/categories';
import { useAppStore } from '../../store/appStore';

export function Footer() {
  const { setSelectedCity } = useAppStore();

  return (
    <footer className="bg-white border-t border-border mt-16 text-brandText">
      {/* Top Banner: Safe & Verified Assurance */}
      <div className="border-b border-border/80 bg-gray-50/60 py-6">
        <div className="max-w-[1520px] mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-center md:text-left">
            <div className="flex items-center justify-center md:justify-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary-100/70 text-primary flex items-center justify-center flex-shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-brandText">100% Verified Demonstrations</p>
                <p className="text-[11px] text-brandText-secondary">Fictional event listings designed for UI/UX exploration</p>
              </div>
            </div>

            <div className="flex items-center justify-center md:justify-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-100/70 text-amber-700 flex items-center justify-center flex-shrink-0">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-brandText">Zero Layout Shifts</p>
                <p className="text-[11px] text-brandText-secondary">Persistent left ad rail with CLS-reserved slot heights</p>
              </div>
            </div>

            <div className="flex items-center justify-center md:justify-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-100/70 text-emerald-700 flex items-center justify-center flex-shrink-0">
                <Award className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-brandText">Instant Ticket Simulation</p>
                <p className="text-[11px] text-brandText-secondary">Accurate tax breakdowns, hold timer & confetti preview</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Links Body */}
      <div className="max-w-[1520px] mx-auto px-4 sm:px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8">
          {/* Brand Col */}
          <div className="lg:col-span-2 space-y-4">
            <Link to="/events" className="flex items-center gap-2">
              <img
                src="/images/show-and-space-logo.png"
                alt="Show & Space — Watch, Stream, Explore"
                className="block h-20 w-32 object-contain"
              />
            </Link>
            <p className="text-xs text-brandText-secondary leading-relaxed max-w-sm">
              Show & Space is your destination to watch, stream, and explore movies, live events, sports, and entertainment.
            </p>

            <div className="pt-2">
              <span className="text-xs font-bold text-brandText block mb-2">Subscribe to Weekend Drop Alerts</span>
              <div className="flex max-w-sm gap-2">
                <input
                  type="email"
                  placeholder="Enter your email"
                  className="flex-1 px-3.5 py-2 rounded-xl bg-gray-100 text-xs border border-transparent focus:border-primary/40 focus:bg-white focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => alert('Subscribed to Show & Space Demo Drops!')}
                  className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primary-hover transition-colors"
                >
                  Join
                </button>
              </div>
            </div>
          </div>

          {/* Categories */}
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-brandText mb-3 block">
              Event Categories
            </span>
            <ul className="space-y-2 text-xs text-brandText-secondary">
              {DISCOVERY_CATEGORIES.slice(0, 6).map((cat) => (
                <li key={cat.id}>
                  <Link
                    to={`/events/category/${cat.slug}`}
                    className="hover:text-primary transition-colors"
                  >
                    {cat.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Popular Cities */}
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-brandText mb-3 block">
              Cities
            </span>
            <ul className="space-y-2 text-xs text-brandText-secondary">
              {CITIES.slice(0, 6).map((city) => (
                <li key={city.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCity(city.name);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="hover:text-primary transition-colors text-left"
                  >
                    Events in {city.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Help & Policies */}
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-brandText mb-3 block">
              Quick Links
            </span>
            <ul className="space-y-2 text-xs text-brandText-secondary">
              <li>
                <Link to="/events/my-events" className="hover:text-primary transition-colors">
                  My Saved Events
                </Link>
              </li>
              <li>
                <Link to="/events" className="hover:text-primary transition-colors">
                  Browse All Events
                </Link>
              </li>
              <li>
                <span className="text-brandText-muted">Terms of Service (Demo)</span>
              </li>
              <li>
                <span className="text-brandText-muted">Privacy Policy (Demo)</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom copyright & demo disclaimer */}
        <div className="pt-8 mt-8 border-t border-border flex flex-col sm:flex-row items-center justify-between text-xs text-brandText-muted gap-4">
          <p>© 2026 Show & Space. All rights reserved. Built with React & Vite.</p>
          <p className="text-[11px] text-brandText-secondary text-center sm:text-right">
            <strong>Demonstration Notice:</strong> All event titles, venues, artists, and sponsor ads are fictional demonstration artifacts.
          </p>
        </div>
      </div>
    </footer>
  );
}
