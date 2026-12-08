import React, { useState, useEffect, useMemo } from 'react';
import { useStore } from '../../store/useStore';
import {
  getFullRideComparisonOptions,
  createSimulatedRideBooking,
} from '../../utils/rideHailing';
import { RideProviderOption, ActiveRideBooking } from '../../types';
import {
  X,
  Car,
  Navigation,
  Clock,
  ShieldCheck,
  Star,
  Phone,
  AlertTriangle,
  CheckCircle2,
  Sparkles,
  RefreshCw,
  Zap,
  MapPin,
  ChevronRight,
  Layers,
  Check,
  Radio,
  ArrowRight,
} from 'lucide-react';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';

interface InAppRideModalProps {
  theatreName?: string;
  theatreAddress?: string;
  theatreLat?: number;
  theatreLng?: number;
  distanceKm?: number;
  durationMinutes?: number;
}

export const InAppRideModal: React.FC<InAppRideModalProps> = ({
  theatreName: propTheatreName,
  theatreAddress: propTheatreAddress,
  theatreLat: propTheatreLat,
  theatreLng: propTheatreLng,
  distanceKm: propDistanceKm,
  durationMinutes: propDurationMinutes,
}) => {
  const {
    isRideModalOpen,
    setIsRideModalOpen,
    selectedCity,
    userLocation,
    selectedTheatre,
    selectedRideProviderFilter,
    setSelectedRideProviderFilter,
    activeRideBooking,
    setActiveRideBooking,
  } = useStore();

  const [activeTab, setActiveTab] = useState<'comparison' | 'active_ride'>('comparison');
  const [selectedOption, setSelectedOption] = useState<RideProviderOption | null>(null);
  const [searching, setSearching] = useState(false);
  const [searchProgress, setSearchProgress] = useState(0);
  const [driverCallToast, setDriverCallToast] = useState(false);

  // Fallbacks and coordinate resolution
  const targetTheatreName = propTheatreName || selectedTheatre?.name || 'AMB Cinemas: Gachibowli';
  const targetAddress = propTheatreAddress || selectedTheatre?.address || '';
  const targetLat = propTheatreLat || selectedTheatre?.latitude || 17.4563;
  const targetLng = propTheatreLng || selectedTheatre?.longitude || 78.3615;
  const distance = Math.max(propDistanceKm || 6.2, 1);
  const transitMins = propDurationMinutes || Math.round(distance * 2.8 + 4);

  // Generate comparison options across Uber, Ola, Rapido
  const allRideOptions = useMemo(() => {
    return getFullRideComparisonOptions(
      userLocation.latitude,
      userLocation.longitude,
      targetLat,
      targetLng,
      targetTheatreName,
      distance
    );
  }, [userLocation, targetLat, targetLng, targetTheatreName, distance]);

  // Filtered options based on user filter
  const displayedOptions = useMemo(() => {
    if (selectedRideProviderFilter === 'all') return allRideOptions;
    return allRideOptions.filter((opt) => opt.provider === selectedRideProviderFilter);
  }, [allRideOptions, selectedRideProviderFilter]);

  // Pre-select first option on open
  useEffect(() => {
    if (!selectedOption && displayedOptions.length > 0) {
      setSelectedOption(displayedOptions[0]);
    }
  }, [displayedOptions, selectedOption]);

  // If there is already an active booking, set tab to active_ride
  useEffect(() => {
    if (activeRideBooking && activeRideBooking.status !== 'cancelled') {
      setActiveTab('active_ride');
    }
  }, [activeRideBooking]);

  // Simulated search animation effect
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    if (searching) {
      setSearchProgress(10);
      const interval = setInterval(() => {
        setSearchProgress((prev) => {
          if (prev >= 95) {
            clearInterval(interval);
            return 95;
          }
          return prev + 18;
        });
      }, 350);

      timer = setTimeout(() => {
        clearInterval(interval);
        setSearching(false);
        if (selectedOption) {
          const newBooking = createSimulatedRideBooking(
            selectedOption,
            selectedCity,
            userLocation.label,
            userLocation.latitude,
            userLocation.longitude,
            targetTheatreName,
            targetLat,
            targetLng
          );
          newBooking.status = 'confirmed';
          newBooking.simulatedProgressPercent = 25;
          setActiveRideBooking(newBooking);
          setActiveTab('active_ride');
        }
      }, 2200);
    }
    return () => {
      clearTimeout(timer);
    };
  }, [searching, selectedOption, selectedCity, userLocation, targetTheatreName, targetLat, targetLng]);

  // Simulated ride progress advancement (purely local timer, no network)
  useEffect(() => {
    if (!activeRideBooking || activeRideBooking.status === 'cancelled' || activeRideBooking.status === 'completed') return;

    const progressTimer = setInterval(() => {
      const next = Math.min(activeRideBooking.simulatedProgressPercent + 15, 100);
      setActiveRideBooking({
        ...activeRideBooking,
        simulatedProgressPercent: next,
        status: next >= 100 ? 'completed' : next > 75 ? 'in_transit' : next > 40 ? 'arriving' : 'confirmed',
      });
    }, 4500);

    return () => clearInterval(progressTimer);
  }, [activeRideBooking]);

  if (!isRideModalOpen) return null;

  const handleStartBooking = (option: RideProviderOption) => {
    setSelectedOption(option);
    setSearching(true);
  };

  const handleCancelBooking = () => {
    if (confirm('Are you sure you want to cancel this ride?')) {
      setActiveRideBooking(null);
      setActiveTab('comparison');
    }
  };

  const providerLogoColors = {
    uber: {
      bg: 'bg-black text-white border-slate-700',
      pill: 'bg-black text-white border border-slate-700',
      badge: 'border-slate-600 bg-slate-900 text-slate-100',
      accent: 'text-cyan-400',
    },
    ola: {
      bg: 'bg-emerald-950/70 text-emerald-200 border-emerald-800/80',
      pill: 'bg-emerald-950 text-emerald-300 border border-emerald-700',
      badge: 'border-emerald-800/60 bg-emerald-950/40 text-emerald-300',
      accent: 'text-emerald-400',
    },
    rapido: {
      bg: 'bg-amber-950/70 text-amber-200 border-amber-800/80',
      pill: 'bg-amber-950 text-amber-300 border border-amber-700',
      badge: 'border-amber-800/60 bg-amber-950/40 text-amber-300',
      accent: 'text-amber-400',
    },
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-3 sm:p-5 bg-black/85 backdrop-blur-md animate-in fade-in duration-200 overflow-y-auto">
      <div className="relative w-full max-w-2xl bg-slate-950 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        
        {/* MODAL HEADER */}
        <div className="p-4 sm:p-5 bg-gradient-to-r from-slate-900 via-slate-950 to-slate-900 border-b border-slate-800/90 relative">
          
          <button
            onClick={() => setIsRideModalOpen(false)}
            className="absolute top-4 right-4 p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-cyan-600 via-rose-600 to-amber-500 flex items-center justify-center text-white shadow-lg shadow-rose-950/40">
              <Car className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg sm:text-xl font-bold text-white tracking-tight">
                  In-App Ride Booking & Fare Comparison
                </h2>
                <Badge variant="warning" size="sm" className="hidden sm:inline-flex text-[10px]">
                  Demo Mode
                </Badge>
              </div>
              <p className="text-xs text-slate-400">
                Demo only: sample Uber, Ola & Rapido fares, generated offline (no live connection)
              </p>
            </div>
          </div>

          {/* LIVE TRIP ROUTE STRIP */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 truncate">
              <div className="flex flex-col items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-cyan-400" />
                <span className="w-0.5 h-3 bg-slate-700" />
                <MapPin className="w-3 h-3 text-rose-500" />
              </div>
              <div className="flex flex-col truncate">
                <div className="flex items-center gap-1 text-[11px] text-slate-400">
                  <span className="font-semibold text-slate-200 truncate">
                    {userLocation.label.split(',')[0]}
                  </span>
                  <ArrowRight className="w-3 h-3 text-slate-500 flex-shrink-0" />
                  <span className="font-semibold text-rose-300 truncate">
                    {targetTheatreName.split(':')[0]}
                  </span>
                </div>
                <span className="text-[10px] text-slate-500 truncate">
                  {selectedCity} • Direct Cinema Drop-off
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3 bg-slate-950/80 px-3 py-1.5 rounded-xl border border-slate-800/80 flex-shrink-0">
              <div className="flex items-center gap-1.5 text-slate-300">
                <Navigation className="w-3.5 h-3.5 text-rose-400" />
                <span className="font-extrabold text-white">{distance}</span>
                <span className="text-[10px] text-slate-400">km</span>
              </div>
              <span className="w-px h-3.5 bg-slate-800" />
              <div className="flex items-center gap-1.5 text-slate-300">
                <Clock className="w-3.5 h-3.5 text-cyan-400" />
                <span className="font-extrabold text-white">~{transitMins}</span>
                <span className="text-[10px] text-slate-400">mins</span>
              </div>
            </div>
          </div>

          {/* TAB SEGMENTS (Compare vs Active Ride) */}
          <div className="flex items-center justify-between mt-3 pt-2">
            <div className="flex items-center gap-1.5 bg-slate-950/70 p-1 rounded-xl border border-slate-800">
              <button
                onClick={() => setActiveTab('comparison')}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                  activeTab === 'comparison'
                    ? 'bg-rose-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Fare Comparison
              </button>
              <button
                onClick={() => setActiveTab('active_ride')}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                  activeTab === 'active_ride'
                    ? 'bg-rose-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <span>Live Ride Status</span>
                {activeRideBooking && (
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                )}
              </button>
            </div>

            {/* Provider Filter Badges (Only in comparison tab) */}
            {activeTab === 'comparison' && (
              <div className="hidden sm:flex items-center gap-1">
                {(['all', 'uber', 'ola', 'rapido'] as const).map((prov) => (
                  <button
                    key={prov}
                    onClick={() => setSelectedRideProviderFilter(prov)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold uppercase tracking-wider transition-all ${
                      selectedRideProviderFilter === prov
                        ? 'bg-slate-800 text-white border border-slate-700'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {prov}
                  </button>
                ))}
              </div>
            )}
          </div>

        </div>

        {/* MODAL BODY */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          
          {/* SEARCHING ANIMATION OVERLAY */}
          {searching && (
            <div className="py-12 flex flex-col items-center justify-center text-center space-y-4 animate-in fade-in duration-200">
              <div className="relative w-20 h-20">
                <div className="absolute inset-0 rounded-full border-4 border-rose-500/20 animate-ping" />
                <div className="absolute inset-0 rounded-full border-2 border-dashed border-rose-500 animate-spin" />
                <div className="absolute inset-2 rounded-full bg-slate-900 flex items-center justify-center text-rose-500">
                  <Radio className="w-8 h-8 animate-pulse text-rose-500" />
                </div>
              </div>
              <div>
                <h3 className="text-base font-bold text-white">
                  Finding a demo {selectedOption?.providerName} driver...
                </h3>
                <p className="text-xs text-slate-400 mt-1 max-w-sm">
                  Simulating a nearby driver search around {userLocation.label.split(',')[0]}
                </p>
              </div>
              <div className="w-64 bg-slate-900 rounded-full h-2 overflow-hidden border border-slate-800">
                <div
                  className="bg-gradient-to-r from-cyan-500 via-rose-500 to-amber-500 h-full transition-all duration-300"
                  style={{ width: `${searchProgress}%` }}
                />
              </div>
              <span className="text-[11px] text-slate-400 font-mono">
                {searchProgress}% - Demo search, no live data
              </span>
            </div>
          )}

          {/* VIEW: COMPARISON LIST */}
          {!searching && activeTab === 'comparison' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-400 pb-1">
                <span className="font-medium">
                  Showing {displayedOptions.length} available ride options to {targetTheatreName.split(':')[0]}
                </span>
                <span className="text-[11px] text-amber-400/90 font-semibold">Demo fares · offline simulation</span>
              </div>

              <div className="grid grid-cols-1 gap-2.5">
                {displayedOptions.map((opt) => {
                  const style = providerLogoColors[opt.provider];
                  const isOptSelected = selectedOption?.id === opt.id;

                  return (
                    <div
                      key={opt.id}
                      onClick={() => setSelectedOption(opt)}
                      className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-3 group ${
                        isOptSelected
                          ? 'bg-slate-900 border-rose-500/80 ring-1 ring-rose-500/30 shadow-lg'
                          : 'bg-slate-950/60 border-slate-800/90 hover:bg-slate-900/60 hover:border-slate-700'
                      }`}
                    >
                      {/* Left info & Provider Brand */}
                      <div className="flex items-center gap-3 truncate">
                        <div
                          className={`w-11 h-11 rounded-xl flex items-center justify-center font-black text-xs uppercase flex-shrink-0 border ${style.pill}`}
                        >
                          {opt.iconType === 'bike' ? (
                            <Zap className="w-5 h-5" />
                          ) : opt.iconType === 'auto' ? (
                            <Car className="w-5 h-5" />
                          ) : (
                            <Car className="w-5 h-5" />
                          )}
                        </div>

                        <div className="truncate">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-white text-sm">
                              {opt.serviceName}
                            </span>
                            <span
                              className={`text-[10px] font-bold px-1.5 py-0.5 rounded uppercase border ${style.badge}`}
                            >
                              {opt.providerName}
                            </span>
                            {opt.iconType === 'bike' && (
                              <span className="text-[10px] bg-amber-500/20 text-amber-300 px-1.5 py-0.5 rounded font-semibold">
                                Traffic-Buster
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-400 truncate mt-0.5">
                            {opt.tagline}
                          </p>
                          <div className="flex items-center gap-2 mt-1 text-[11px] text-slate-400">
                            <span className="flex items-center gap-1 text-cyan-300 font-medium">
                              <Clock className="w-3 h-3" />
                              {opt.etaMinutes} mins away
                            </span>
                            <span>•</span>
                            <span className="text-slate-400">
                              {opt.availableDriversNearby} nearby
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Right Fare & Action */}
                      <div className="flex flex-col items-end flex-shrink-0 gap-1.5">
                        <div className="text-right">
                          <span className="text-base sm:text-lg font-black text-white block leading-none">
                            {opt.fareFormatted}
                          </span>
                          <span className="text-[10px] text-slate-400 uppercase font-semibold">
                            Est. Total
                          </span>
                        </div>

                        <Button
                          size="sm"
                          variant={isOptSelected ? 'primary' : 'secondary'}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleStartBooking(opt);
                          }}
                          className="text-xs py-1.5 px-3 font-bold"
                        >
                          Book {opt.providerName}
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Bottom Quick-Info Notice */}
              <div className="p-3 bg-slate-900/60 rounded-xl border border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span>Demo booking: nothing is sent to Uber, Ola or Rapido and no real ride is created</span>
                </div>
                {selectedOption && (
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={() => handleStartBooking(selectedOption)}
                    className="font-bold text-xs"
                  >
                    Confirm & Book {selectedOption.serviceName}
                  </Button>
                )}
              </div>
            </div>
          )}

          {/* VIEW: ACTIVE RIDE & CONFIRMATION FLOW */}
          {!searching && activeTab === 'active_ride' && (
            <div className="space-y-4">
              {!activeRideBooking ? (
                <div className="py-12 text-center space-y-3">
                  <Car className="w-12 h-12 text-slate-600 mx-auto" />
                  <h3 className="text-sm font-bold text-slate-300">No active ride in progress</h3>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto">
                    Pick a demo ride from Uber, Ola or Rapido to see the simulated driver tracking and arrival updates here.
                  </p>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => setActiveTab('comparison')}
                  >
                    Browse Fares
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  
                  {/* DEMO BOOKING HEADER */}
                  <div className="flex items-center justify-between bg-slate-900 p-2 rounded-xl border border-slate-800">
                    <span className="text-xs font-bold text-slate-300 px-2 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                      Demo Booking: {activeRideBooking.bookingId}
                    </span>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300 bg-amber-950/50 border border-amber-800/60 px-2 py-0.5 rounded">
                      Simulation
                    </span>
                  </div>

                  {/* SUB-VIEW 1: IN-APP LIVE TRACKING (Option B) */}
                  {(
                    <div className="space-y-4 animate-in fade-in duration-200">
                      
                      {/* STATUS BANNER */}
                      <div className="p-4 bg-gradient-to-r from-emerald-950/60 via-slate-900 to-slate-950 border border-emerald-600/50 rounded-2xl flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
                            <CheckCircle2 className="w-6 h-6 animate-pulse" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-xs uppercase font-extrabold text-emerald-400 tracking-wider">
                                Demo Booking Confirmed
                              </span>
                              <span className="text-[10px] bg-slate-800 text-slate-300 px-1.5 py-0.5 rounded font-mono">
                                {activeRideBooking.providerName}
                              </span>
                            </div>
                            <h3 className="text-sm sm:text-base font-bold text-white mt-0.5">
                              Driver arriving in {activeRideBooking.etaMinutes} mins (0.8 km away)
                            </h3>
                          </div>
                        </div>

                        {/* START OTP BADGE */}
                        <div className="text-right bg-slate-950 px-3.5 py-2 rounded-xl border border-slate-800">
                          <span className="text-[10px] text-slate-400 uppercase font-bold block">
                            Start OTP
                          </span>
                          <span className="text-lg font-black text-amber-300 font-mono tracking-widest leading-none">
                            {activeRideBooking.otp}
                          </span>
                        </div>
                      </div>

                      {/* SIMULATED LIVE TRACKING PROGRESS STEPPER */}
                      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 space-y-3">
                        <div className="flex items-center justify-between text-xs font-bold text-slate-300">
                          <span className="flex items-center gap-1.5 text-cyan-400">
                            <Car className="w-3.5 h-3.5 animate-bounce" />
                            Live Trip Progression
                          </span>
                          <span className="font-mono text-slate-400">
                            {activeRideBooking.simulatedProgressPercent}% En Route
                          </span>
                        </div>

                        {/* Step bar */}
                        <div className="w-full bg-slate-950 rounded-full h-2.5 overflow-hidden border border-slate-800">
                          <div
                            className="bg-gradient-to-r from-emerald-500 via-cyan-500 to-rose-500 h-full transition-all duration-700"
                            style={{ width: `${Math.max(activeRideBooking.simulatedProgressPercent, 15)}%` }}
                          />
                        </div>

                        <div className="grid grid-cols-4 text-[10px] text-center pt-1 font-semibold text-slate-400">
                          <span className="text-emerald-400">Driver Assigned</span>
                          <span className={activeRideBooking.simulatedProgressPercent > 35 ? 'text-emerald-400' : ''}>
                            Arrived at Pickup
                          </span>
                          <span className={activeRideBooking.simulatedProgressPercent > 70 ? 'text-cyan-400' : ''}>
                            In Transit to Cinema
                          </span>
                          <span className={activeRideBooking.simulatedProgressPercent >= 100 ? 'text-rose-400' : ''}>
                            At Box Office
                          </span>
                        </div>
                      </div>

                      {/* DRIVER & VEHICLE DETAILS CARD */}
                      <div className="p-4 bg-slate-900/90 border border-slate-800 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex items-center gap-3.5">
                          {/* Driver Avatar */}
                          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-slate-800 to-slate-700 border border-slate-600 flex items-center justify-center text-white font-extrabold text-base shadow-md">
                            {activeRideBooking.driverName.charAt(0)}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-white text-sm">
                                {activeRideBooking.driverName}
                              </span>
                              <div className="flex items-center gap-1 bg-amber-950/50 border border-amber-800/60 px-1.5 py-0.5 rounded text-[10px] text-amber-300 font-bold">
                                <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-400" />
                                {activeRideBooking.driverRating}
                              </div>
                            </div>
                            <span className="text-xs text-slate-400 block mt-0.5">
                              {activeRideBooking.driverTrips.toLocaleString()} completed rides • Top Rated
                            </span>
                            <div className="flex items-center gap-2 mt-1">
                              <span className="text-xs font-semibold text-cyan-300">
                                {activeRideBooking.vehicleModel} ({activeRideBooking.vehicleColor})
                              </span>
                              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-950 border border-slate-700 text-slate-100 font-bold tracking-wider">
                                {activeRideBooking.vehiclePlate}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Call / Action Buttons */}
                        <div className="flex items-center gap-2 flex-shrink-0">
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => {
                              setDriverCallToast(true);
                              setTimeout(() => setDriverCallToast(false), 3000);
                            }}
                            className="text-xs gap-1.5"
                          >
                            <Phone className="w-3.5 h-3.5 text-emerald-400" />
                            <span>Call Driver</span>
                          </Button>
                          <Button
                            size="sm"
                            variant="danger"
                            onClick={handleCancelBooking}
                            className="text-xs"
                          >
                            Cancel
                          </Button>
                        </div>
                      </div>

                      {/* CALL DRIVER TOAST SIMULATION */}
                      {driverCallToast && (
                        <div className="p-3 bg-emerald-950 border border-emerald-700 text-emerald-200 rounded-xl text-xs flex items-center justify-between animate-in fade-in duration-200">
                          <span className="flex items-center gap-2">
                            <Phone className="w-4 h-4 animate-bounce text-emerald-400" />
                            Demo call to {activeRideBooking.driverName} ({activeRideBooking.driverPhone}), no real call is placed
                          </span>
                          <span className="font-mono text-[10px]">Demo call</span>
                        </div>
                      )}

                      {/* DESTINATION CINEMA REMINDER */}
                      <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-2xl flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2.5 truncate">
                          <MapPin className="w-4 h-4 text-rose-500 flex-shrink-0" />
                          <div className="truncate">
                            <span className="text-white font-bold block truncate">
                              {targetTheatreName}
                            </span>
                            <span className="text-slate-400 text-[11px] truncate block">
                              {targetAddress || 'Dedicated Theatre Drop-off Lane'}
                            </span>
                          </div>
                        </div>
                        <div className="text-right flex-shrink-0">
                          <span className="text-xs font-bold text-white block">
                            Fare: {activeRideBooking.fare}
                          </span>
                          <span className="text-[10px] text-emerald-400">Cash / UPI at Drop</span>
                        </div>
                      </div>

                    </div>
                  )}

                </div>
              )}
            </div>
          )}

        </div>

        {/* MODAL FOOTER */}
        <div className="p-3.5 bg-slate-900/90 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            <span>Demo mode · works offline ({selectedCity})</span>
          </div>
          <button
            onClick={() => setIsRideModalOpen(false)}
            className="text-slate-400 hover:text-white font-semibold"
          >
            Close Overlay
          </button>
        </div>

      </div>
    </div>
  );
};
