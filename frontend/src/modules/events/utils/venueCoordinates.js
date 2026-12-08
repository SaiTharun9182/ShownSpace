/**
 * Venue Coordinates & Landmark Data Helper
 * Provides exact geographic locations, transit landmarks (gates, valet, metro),
 * and default user origin locations for events in Hyderabad and other key metros.
 */

// Known venue coordinates database
export const KNOWN_VENUES = {
  // Hyderabad Venues
  'GMC Balayogi Athletic Stadium Grounds': { lat: 17.4475, lng: 78.3496, city: 'Hyderabad' },
  'Charminar West Gate Steps': { lat: 17.3616, lng: 78.4747, city: 'Hyderabad' },
  'The Culinary Studio & Bakehouse': { lat: 17.4325, lng: 78.4071, city: 'Hyderabad' },
  'Lamakaan Cultural Space Amphitheatre': { lat: 17.4244, lng: 78.4485, city: 'Hyderabad' },
  'OneGolf Rooftop Arena & Sky Lawn': { lat: 17.4143, lng: 78.3431, city: 'Hyderabad' },
  'Ananthagiri Nature Resort & Observatory Meadows': { lat: 17.3117, lng: 77.9625, city: 'Hyderabad' },
  'T-Hub 2.0 Innovation Amphitheatre': { lat: 17.4402, lng: 78.3601, city: 'Hyderabad' },
  'T-Hub Phase 2 Campus': { lat: 17.4402, lng: 78.3601, city: 'Hyderabad' },
  'Shilpakala Vedika': { lat: 17.4498, lng: 78.3792, city: 'Hyderabad' },
  'Shilpakala Vedika Auditorium': { lat: 17.4498, lng: 78.3792, city: 'Hyderabad' },
  'HITEX Exhibition Center': { lat: 17.4716, lng: 78.3739, city: 'Hyderabad' },
  'Gachibowli Indoor Stadium': { lat: 17.4443, lng: 78.3488, city: 'Hyderabad' },
  'Boulder Hills Golf Club': { lat: 17.4326, lng: 78.3582, city: 'Hyderabad' },
  'Prasad\'s Multiplex & Large Screen': { lat: 17.4125, lng: 78.4682, city: 'Hyderabad' },
  'PVR Inorbit Mall Cyberabad': { lat: 17.4354, lng: 78.3872, city: 'Hyderabad' },
  'AMB Cinemas Gachibowli': { lat: 17.4582, lng: 78.3621, city: 'Hyderabad' },
  'Jubilee Hills International Centre': { lat: 17.4312, lng: 78.4075, city: 'Hyderabad' },
  'Hyderabad International Convention Centre (HICC)': { lat: 17.4721, lng: 78.3745, city: 'Hyderabad' },
  'Heart Cup Coffee Gachibowli': { lat: 17.4418, lng: 78.3615, city: 'Hyderabad' },
  'Novotel Hyderabad Convention Centre': { lat: 17.4735, lng: 78.3728, city: 'Hyderabad' },

  // Bengaluru Venues
  'Manpho Convention Centre': { lat: 13.0416, lng: 77.6189, city: 'Bengaluru' },
  'Manpho Convention Center Grounds': { lat: 13.0416, lng: 77.6189, city: 'Bengaluru' },
  'Jaymahal Palace Hotel': { lat: 12.9982, lng: 77.5947, city: 'Bengaluru' },
  'Kanteerava Indoor Stadium': { lat: 12.9698, lng: 77.5927, city: 'Bengaluru' },

  // Mumbai Venues
  'Bal Gandharva Rang Mandir': { lat: 19.0657, lng: 72.8335, city: 'Mumbai' },
  'Jio World Garden, BKC': { lat: 19.0657, lng: 72.8687, city: 'Mumbai' },
  'Mahalaxmi Racecourse': { lat: 18.9833, lng: 72.8198, city: 'Mumbai' },

  // Delhi-NCR Venues
  'Bharat Mandapam Convention Centre': { lat: 28.6186, lng: 77.2415, city: 'Delhi-NCR' },
  'Jawaharlal Nehru Stadium': { lat: 28.5828, lng: 77.2344, city: 'Delhi-NCR' },
  'Major Dhyan Chand National Stadium': { lat: 28.6128, lng: 77.2372, city: 'Delhi-NCR' },

  // Goa Venues
  'HillTop Vagator Amphitheatre & Beach Deck': { lat: 15.6030, lng: 73.7336, city: 'Goa' },
  'Vagator Beach Arena': { lat: 15.6030, lng: 73.7336, city: 'Goa' },

  // Pune Venues
  'Osho Riverbed Amphitheatre & Zen Gardens': { lat: 18.5362, lng: 73.8941, city: 'Pune' },
};

// City default coordinates fallback
export const CITY_COORDINATES = {
  'Hyderabad': { lat: 17.4399, lng: 78.3820, label: 'Hitec City, Hyderabad' },
  'Bengaluru': { lat: 12.9716, lng: 77.5946, label: 'MG Road, Bengaluru' },
  'Mumbai': { lat: 19.0760, lng: 72.8777, label: 'Bandra West, Mumbai' },
  'Delhi-NCR': { lat: 28.6139, lng: 77.2090, label: 'Connaught Place, New Delhi' },
  'Goa': { lat: 15.4909, lng: 73.8278, label: 'Panaji, Goa' },
  'Pune': { lat: 18.5204, lng: 73.8567, label: 'FC Road, Pune' },
};

// Quick Select Preset Origin Points for User Location
export const ORIGIN_PRESETS = [
  { label: 'Hitec City (Cyber Towers)', latitude: 17.4504, longitude: 78.3808, city: 'Hyderabad' },
  { label: 'Jubilee Hills (Checkpost)', latitude: 17.4319, longitude: 78.4073, city: 'Hyderabad' },
  { label: 'Banjara Hills (Road No. 1)', latitude: 17.4156, longitude: 78.4485, city: 'Hyderabad' },
  { label: 'Gachibowli (DLF Cybercity)', latitude: 17.4474, longitude: 78.3582, city: 'Hyderabad' },
  { label: 'Madhapur (Metro Station)', latitude: 17.4498, longitude: 78.3912, city: 'Hyderabad' },
  { label: 'Secunderabad (Clock Tower)', latitude: 17.4399, longitude: 78.4983, city: 'Hyderabad' },
  { label: 'Kondapur (Botanical Garden)', latitude: 17.4611, longitude: 78.3615, city: 'Hyderabad' },
  { label: 'Kukatpally (KPHB Colony)', latitude: 17.4938, longitude: 78.3986, city: 'Hyderabad' },
];

/**
 * Resolves destination coordinates for an event
 */
export function getEventCoordinates(event) {
  if (!event) {
    return { latitude: 17.4475, longitude: 78.3496, venue: 'Event Arena, Hyderabad' };
  }

  // 1. Authoritative coordinates directly from Database ORM Entity
  if (
    event.latitude !== undefined &&
    event.latitude !== null &&
    event.longitude !== undefined &&
    event.longitude !== null &&
    !isNaN(Number(event.latitude)) &&
    !isNaN(Number(event.longitude)) &&
    Number(event.latitude) !== 0
  ) {
    return {
      latitude: Number(event.latitude),
      longitude: Number(event.longitude),
      venue: event.venue || 'Event Venue',
      city: event.city || 'Hyderabad'
    };
  }

  // Exact venue match
  if (event.venue && KNOWN_VENUES[event.venue]) {
    const loc = KNOWN_VENUES[event.venue];
    return {
      latitude: loc.lat,
      longitude: loc.lng,
      venue: event.venue,
      city: event.city || loc.city
    };
  }

  // Fuzzy venue search
  if (event.venue) {
    for (const [name, coords] of Object.entries(KNOWN_VENUES)) {
      if (event.venue.toLowerCase().includes(name.toLowerCase()) || name.toLowerCase().includes(event.venue.toLowerCase())) {
        return {
          latitude: coords.lat,
          longitude: coords.lng,
          venue: event.venue,
          city: event.city || coords.city
        };
      }
    }
  }

  // City match fallback
  const city = event.city || 'Hyderabad';
  const cityCoords = CITY_COORDINATES[city] || CITY_COORDINATES['Hyderabad'];
  return {
    latitude: cityCoords.lat,
    longitude: cityCoords.lng,
    venue: event.venue || `${city} Arena`,
    city: city
  };
}

/**
 * Returns micro-landmarks (Gate, Valet, Metro) around the venue
 */
export function getVenueLandmarks(destLat, destLon, venueName = 'Venue') {
  return [
    {
      id: 1,
      type: 'gate',
      name: `${venueName} - Gate 2 Cab Drop-off`,
      latitude: destLat + 0.0014,
      longitude: destLon - 0.0012,
      walkTimeMinutes: 2,
      distanceOffsetMeters: 120,
      indoorInstructions: 'Direct turnstile access for Uber, Ola, and Rapido drop-offs. Present digital ticket QR.',
      fareOrFee: 'Free designated bay'
    },
    {
      id: 2,
      type: 'parking',
      name: 'Main Valet & Underground Parking P1',
      latitude: destLat - 0.0016,
      longitude: destLon + 0.0015,
      walkTimeMinutes: 3,
      distanceOffsetMeters: 180,
      indoorInstructions: 'Covered basement valet desk. Free 4-hour parking with VIP Pass barcode scan at barrier.',
      fareOrFee: '₹100 flat / Free for VIP'
    },
    {
      id: 3,
      type: 'metro',
      name: 'Metro Link / Public Transit Skywalk',
      latitude: destLat + 0.0035,
      longitude: destLon + 0.0028,
      walkTimeMinutes: 6,
      distanceOffsetMeters: 420,
      indoorInstructions: 'Air-conditioned pedestrian skywalk leads directly to Venue Concourse Level 1.',
      fareOrFee: 'TSRTC / Hyderabad Metro Blue Line'
    }
  ];
}
