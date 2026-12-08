import { RideOption, RideProviderOption, ActiveRideBooking } from '../types';

/**
 * DEMO MODE - everything in this file is generated locally.
 * No request is ever sent to Uber, Ola or Rapido (no deep links, no iframes, no APIs).
 * Fares, drivers, vehicles and OTPs are made-up sample data so the booking flow can be shown offline.
 */

export function getRideOptions(
  originLat: number,
  originLon: number,
  destLat: number,
  destLon: number,
  destName: string,
  distanceKm: number
): RideOption[] {
  // Normalize distance with fallback
  const km = Math.max(distanceKm || 5, 1);

  // Dynamic Fare models for Indian Metros (Hyderabad / Mumbai / Bengaluru)
  const bikeMin = Math.max(25, Math.round(20 + km * 9));
  const bikeMax = Math.round(bikeMin * 1.25);

  const autoMin = Math.max(35, Math.round(32 + km * 13));
  const autoMax = Math.round(autoMin * 1.25);

  const miniMin = Math.max(65, Math.round(60 + km * 17));
  const miniMax = Math.round(miniMin * 1.28);

  const premierMin = Math.max(95, Math.round(90 + km * 25));
  const premierMax = Math.round(premierMin * 1.3);


  return [
    {
      provider: 'uber',
      serviceName: 'Uber Auto',
      tier: 'Fast & Affordable Auto-rickshaw',
      estimatedFareRange: `₹${autoMin} - ₹${autoMax}`,
      etaMinutes: 3,
    },
    {
      provider: 'uber',
      serviceName: 'Uber Go / Premier',
      tier: 'Comfortable AC Sedan or Hatchback',
      estimatedFareRange: `₹${miniMin} - ₹${premierMax}`,
      etaMinutes: 4,
    },
    {
      provider: 'ola',
      serviceName: 'Ola Mini / Prime Sedan',
      tier: 'Top rated drivers with high luggage capacity',
      estimatedFareRange: `₹${miniMin - 5} - ₹${premierMin + 15}`,
      etaMinutes: 4,
    },
    {
      provider: 'rapido',
      serviceName: 'Rapido Bike / Auto',
      tier: 'Fastest in traffic, solo or budget commute',
      estimatedFareRange: `₹${bikeMin} - ₹${autoMax - 5}`,
      etaMinutes: 2,
    },
  ];
}

export function getFullRideComparisonOptions(
  originLat: number,
  originLon: number,
  destLat: number,
  destLon: number,
  destName: string,
  distanceKm: number
): RideProviderOption[] {
  const km = Math.max(distanceKm || 5, 1);

  // Base fare formulas
  const bikeBase = Math.max(25, Math.round(18 + km * 8.5));
  const autoBase = Math.max(35, Math.round(30 + km * 12.5));
  const goBase = Math.max(65, Math.round(55 + km * 16));
  const sedanBase = Math.max(85, Math.round(75 + km * 20));
  const premierBase = Math.max(110, Math.round(95 + km * 26));

  return [
    // --- UBER ---
    {
      id: 'uber-go',
      provider: 'uber',
      providerName: 'Uber',
      serviceName: 'Uber Go',
      category: 'Economy',
      tagline: 'Affordable compact rides with verified drivers',
      estimatedFareMin: goBase,
      estimatedFareMax: Math.round(goBase * 1.25),
      fareFormatted: `₹${goBase} - ₹${Math.round(goBase * 1.25)}`,
      etaMinutes: 3,
      availableDriversNearby: 6,
      iconType: 'car',
    },
    {
      id: 'uber-premier',
      provider: 'uber',
      providerName: 'Uber',
      serviceName: 'Uber Premier',
      category: 'Premium',
      tagline: 'Spacious sedans with top-rated experienced drivers',
      estimatedFareMin: premierBase,
      estimatedFareMax: Math.round(premierBase * 1.28),
      fareFormatted: `₹${premierBase} - ₹${Math.round(premierBase * 1.28)}`,
      etaMinutes: 4,
      availableDriversNearby: 3,
      iconType: 'car',
    },
    {
      id: 'uber-auto',
      provider: 'uber',
      providerName: 'Uber',
      serviceName: 'Uber Auto',
      category: 'Auto',
      tagline: 'Pocket-friendly metered rickshaws at your doorstep',
      estimatedFareMin: autoBase,
      estimatedFareMax: Math.round(autoBase * 1.2),
      fareFormatted: `₹${autoBase} - ₹${Math.round(autoBase * 1.2)}`,
      etaMinutes: 2,
      availableDriversNearby: 9,
      iconType: 'auto',
    },

    // --- OLA ---
    {
      id: 'ola-mini',
      provider: 'ola',
      providerName: 'Ola',
      serviceName: 'Ola Mini',
      category: 'Economy',
      tagline: 'Dependable AC hatchbacks for everyday city travel',
      estimatedFareMin: Math.max(60, goBase - 5),
      estimatedFareMax: Math.round((goBase - 5) * 1.24),
      fareFormatted: `₹${Math.max(60, goBase - 5)} - ₹${Math.round((goBase - 5) * 1.24)}`,
      etaMinutes: 3,
      availableDriversNearby: 5,
      iconType: 'car',
    },
    {
      id: 'ola-prime-sedan',
      provider: 'ola',
      providerName: 'Ola',
      serviceName: 'Ola Prime Sedan',
      category: 'Sedan',
      tagline: 'Spacious premium legroom with in-cab entertainment',
      estimatedFareMin: sedanBase,
      estimatedFareMax: Math.round(sedanBase * 1.26),
      fareFormatted: `₹${sedanBase} - ₹${Math.round(sedanBase * 1.26)}`,
      etaMinutes: 4,
      availableDriversNearby: 4,
      iconType: 'car',
    },
    {
      id: 'ola-auto',
      provider: 'ola',
      providerName: 'Ola',
      serviceName: 'Ola Auto',
      category: 'Auto',
      tagline: 'Reliable three-wheeler rides with instant OTP confirmation',
      estimatedFareMin: Math.max(32, autoBase - 3),
      estimatedFareMax: Math.round((autoBase - 3) * 1.22),
      fareFormatted: `₹${Math.max(32, autoBase - 3)} - ₹${Math.round((autoBase - 3) * 1.22)}`,
      etaMinutes: 3,
      availableDriversNearby: 7,
      iconType: 'auto',
    },

    // --- RAPIDO ---
    {
      id: 'rapido-bike',
      provider: 'rapido',
      providerName: 'Rapido',
      serviceName: 'Rapido Bike',
      category: 'Bike',
      tagline: 'Zip through traffic jams, sanitized helmet provided',
      estimatedFareMin: bikeBase,
      estimatedFareMax: Math.round(bikeBase * 1.22),
      fareFormatted: `₹${bikeBase} - ₹${Math.round(bikeBase * 1.22)}`,
      etaMinutes: 2,
      availableDriversNearby: 12,
      iconType: 'bike',
    },
    {
      id: 'rapido-auto',
      provider: 'rapido',
      providerName: 'Rapido',
      serviceName: 'Rapido Auto',
      category: 'Auto',
      tagline: 'Guaranteed meter rates with zero surge surprises',
      estimatedFareMin: Math.max(30, autoBase - 5),
      estimatedFareMax: Math.round((autoBase - 5) * 1.2),
      fareFormatted: `₹${Math.max(30, autoBase - 5)} - ₹${Math.round((autoBase - 5) * 1.2)}`,
      etaMinutes: 2,
      availableDriversNearby: 10,
      iconType: 'auto',
    },
    {
      id: 'rapido-cab',
      provider: 'rapido',
      providerName: 'Rapido',
      serviceName: 'Rapido Cab',
      category: 'Economy',
      tagline: 'Low commission, friendly captains, comfortable rides',
      estimatedFareMin: Math.max(60, goBase - 8),
      estimatedFareMax: Math.round((goBase - 8) * 1.22),
      fareFormatted: `₹${Math.max(60, goBase - 8)} - ₹${Math.round((goBase - 8) * 1.22)}`,
      etaMinutes: 3,
      availableDriversNearby: 5,
      iconType: 'car',
    },
  ];
}

// Generate realistic simulated in-app booking state tailored to city & option
export function createSimulatedRideBooking(
  option: RideProviderOption,
  city: string,
  originLabel: string,
  originLat: number,
  originLng: number,
  destName: string,
  destLat: number,
  destLng: number
): ActiveRideBooking {
  const isHyd = city.toLowerCase().includes('hyderabad');
  const isMum = city.toLowerCase().includes('mumbai');

  // Realistic city-appropriate driver profiles
  const hyderabadDrivers = [
    { name: 'Srinivas Rao', rating: 4.93, trips: 3120, phone: '+91 XXXXX XX458' },
    { name: 'Mohd. Abdul Qadeer', rating: 4.96, trips: 4450, phone: '+91 XXXXX XX920' },
    { name: 'K. Venkatesh Goud', rating: 4.91, trips: 2890, phone: '+91 XXXXX XX105' },
    { name: 'Rajendra Prasad', rating: 4.94, trips: 3670, phone: '+91 XXXXX XX891' },
  ];

  const mumbaiDrivers = [
    { name: 'Rajesh Shinde', rating: 4.92, trips: 2840, phone: '+91 XXXXX XX321' },
    { name: 'Santosh Sawant', rating: 4.95, trips: 3950, phone: '+91 XXXXX XX310' },
    { name: 'Mahesh Jadhav', rating: 4.91, trips: 2450, phone: '+91 XXXXX XX283' },
  ];

  const blrDrivers = [
    { name: 'Manjunath Gowda', rating: 4.94, trips: 3410, phone: '+91 XXXXX XX214' },
    { name: 'Naveen Kumar R.', rating: 4.92, trips: 2900, phone: '+91 XXXXX XX812' },
  ];

  const driverPool = isHyd ? hyderabadDrivers : isMum ? mumbaiDrivers : blrDrivers;
  const driver = driverPool[Math.floor(Math.random() * driverPool.length)];

  // State plate generator
  const stateCode = isHyd ? 'TS' : isMum ? 'MH' : 'KA';
  const districtCode = isHyd ? '09' : isMum ? '01' : '05';
  const randomLetters = ['UA', 'BK', 'EM', 'FR', 'CZ', 'DH'][Math.floor(Math.random() * 6)];
  const randomDigits = Math.floor(1000 + Math.random() * 9000);
  const plate = `${stateCode} ${districtCode} ${randomLetters} ${randomDigits}`;

  // Vehicle models based on icon type
  let vehicleModel = 'Maruti Dzire';
  let vehicleColor = 'White';
  if (option.iconType === 'bike') {
    vehicleModel = ['Honda Activa 6G', 'Royal Enfield Hunter 350', 'TVS Jupiter 125'][Math.floor(Math.random() * 3)];
    vehicleColor = ['Matte Black', 'Royal Blue', 'Pearl White'][Math.floor(Math.random() * 3)];
  } else if (option.iconType === 'auto') {
    vehicleModel = ['Bajaj Compact RE', 'Piaggio Ape City', 'TVS King Deluxe'][Math.floor(Math.random() * 3)];
    vehicleColor = isHyd ? 'Yellow & Green' : 'Yellow & Black';
  } else if (option.category === 'Premium' || option.category === 'Sedan') {
    vehicleModel = ['Hyundai Verna', 'Honda City', 'Toyota Glanza'][Math.floor(Math.random() * 3)];
    vehicleColor = ['Silver Metallic', 'Pearl White', 'Deep Ash Grey'][Math.floor(Math.random() * 3)];
  } else {
    vehicleModel = ['Maruti WagonR', 'Tata Tiago', 'Maruti Tour S'][Math.floor(Math.random() * 3)];
    vehicleColor = 'Silver Metallic';
  }

  const generatedOtp = Math.floor(1000 + Math.random() * 9000).toString();
  const randomBookingId = `${option.provider.toUpperCase()}-${Math.floor(100000 + Math.random() * 900000)}`;

  return {
    bookingId: randomBookingId,
    provider: option.provider,
    providerName: option.providerName,
    serviceName: option.serviceName,
    category: option.category,
    pickupLocation: originLabel,
    pickupLat: originLat,
    pickupLng: originLng,
    dropoffLocation: destName,
    dropoffLat: destLat,
    dropoffLng: destLng,
    fare: `₹${option.estimatedFareMin}`,
    etaMinutes: option.etaMinutes,
    otp: generatedOtp,
    driverName: driver.name,
    driverRating: driver.rating,
    driverTrips: driver.trips,
    driverPhone: driver.phone,
    vehicleModel,
    vehicleColor,
    vehiclePlate: plate,
    status: 'searching',
    bookedAt: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
    simulatedProgressPercent: 0,
  };
}
