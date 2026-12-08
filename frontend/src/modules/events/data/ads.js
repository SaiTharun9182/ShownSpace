/**
 * Mock Sponsored Ad Units for Tendy & Trendy Tickets Left Rail & Banners
 * NOTE: All advertisers, brands, offers, and creative copy are entirely FICTIONAL demonstration data.
 * No real brands or commercial endorsements are implied.
 */

export const MOCK_ADS = [
  {
    id: 'ad-ridepulse-01',
    advertiser: 'RidePulse Express',
    category: 'transport',
    headline: 'Skip Event Parking Hassles',
    body: 'Get ₹150 off your first 3 roundtrips to concert arenas & stadiums.',
    image: 'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=600&q=80',
    fallbackGradient: 'from-amber-600 via-orange-600 to-rose-700',
    size: 'skyscraper', // 160x600 feel
    targetCategories: ['all', 'music-shows', 'festivals', 'parties', 'comedy-shows'],
    targetCities: ['all'],
    targetPages: ['all'],
    ctaLabel: 'Claim Demo Ride',
    badge: 'Commute Partner',
    disclosure: 'Sample Advertisement • Fictional Mobility Partner'
  },
  {
    id: 'ad-soundcraft-02',
    advertiser: 'SoundCraft Pro',
    category: 'tech',
    headline: 'Feel Every Beat Live',
    body: 'Studio grade ANC headphones tuned for live audio recordings & arenas.',
    image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=600&q=80',
    fallbackGradient: 'from-purple-900 via-indigo-900 to-slate-900',
    size: 'square', // 200x200 feel
    targetCategories: ['music-shows', 'screening', 'festivals'],
    targetCities: ['all'],
    targetPages: ['all'],
    ctaLabel: 'Explore Sound',
    badge: 'Audio Demo',
    disclosure: 'Sample Advertisement • Fictional Electronics Brand'
  },
  {
    id: 'ad-bitesprint-03',
    advertiser: 'BiteSprint Feast',
    category: 'food',
    headline: 'Pre-Event Snacking Deals',
    body: 'Order gourmet meal boxes delivered directly outside venue gates.',
    image: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=600&q=80',
    fallbackGradient: 'from-red-600 to-amber-600',
    size: 'square',
    targetCategories: ['comedy-shows', 'kids', 'screenings', 'parties'],
    targetCities: ['hyderabad', 'bengaluru', 'mumbai'],
    targetPages: ['events', 'category'],
    ctaLabel: 'See Menus',
    badge: 'Food Delivery',
    disclosure: 'Sample Advertisement • Fictional Dining Network'
  },
  {
    id: 'ad-neopay-04',
    advertiser: 'NeoPay FlexiCard',
    category: 'fintech',
    headline: '10% Instant Cashback on Tickets',
    body: 'Pay with NeoPay RuPay credit line on all Tendy & Trendy Tickets events and cinema bookings.',
    image: 'https://images.unsplash.com/photo-1559526324-4b87b5e36e44?auto=format&fit=crop&w=600&q=80',
    fallbackGradient: 'from-blue-700 via-indigo-800 to-violet-900',
    size: 'skyscraper',
    targetCategories: ['all'],
    targetCities: ['all'],
    targetPages: ['all'],
    ctaLabel: 'Check Eligibility',
    badge: 'Exclusive Offer',
    disclosure: 'Sample Advertisement • Fictional Payment Partner'
  },
  {
    id: 'ad-stayhaven-05',
    advertiser: 'StayHaven Boutique',
    category: 'hospitality',
    headline: 'Weekend Stays Near Venues',
    body: 'Cozy boutique hotels within walking distance of prime cultural auditoriums.',
    image: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=600&q=80',
    fallbackGradient: 'from-teal-800 to-emerald-950',
    size: 'skyscraper',
    targetCategories: ['festivals', 'conferences', 'exhibitions'],
    targetCities: ['hyderabad', 'mumbai', 'goa', 'bengaluru'],
    targetPages: ['details', 'tickets', 'events'],
    ctaLabel: 'Book Demo Stay',
    badge: 'Travel Stay',
    disclosure: 'Sample Advertisement • Fictional Hotel Group'
  },
  {
    id: 'ad-cloudbrew-06',
    advertiser: 'CloudBrew Roasters',
    category: 'beverage',
    headline: 'Artisanal Cold Brews',
    body: 'Claim a complimentary artisanal brew at all partner auditorium kiosks.',
    image: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=600&q=80',
    fallbackGradient: 'from-amber-900 to-amber-700',
    size: 'square',
    targetCategories: ['workshops', 'meetups', 'talks', 'conferences'],
    targetCities: ['all'],
    targetPages: ['all'],
    ctaLabel: 'Get Coupon',
    badge: 'Coffee Partner',
    disclosure: 'Sample Advertisement • Fictional Cafe Chain'
  },
  {
    id: 'ad-urbanfit-07',
    advertiser: 'UrbanFit MindBody',
    category: 'wellness',
    headline: 'Recharge Your Soul',
    body: '7-day unlimited pass to sound baths, sunrise yoga & meditative Pilates.',
    image: 'https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&w=600&q=80',
    fallbackGradient: 'from-emerald-700 to-teal-900',
    size: 'square',
    targetCategories: ['spirituality', 'workshops'],
    targetCities: ['hyderabad', 'bengaluru', 'pune'],
    targetPages: ['all'],
    ctaLabel: 'Try 7 Days Free',
    badge: 'Wellness Pass',
    disclosure: 'Sample Advertisement • Fictional Fitness Studio'
  },
  {
    id: 'ad-festgear-08',
    advertiser: 'FestGear Threads',
    category: 'apparel',
    headline: 'Concert & Fest Outfits',
    body: 'Limited edition festival bomber jackets, neon tees & glow accessories.',
    image: 'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=600&q=80',
    fallbackGradient: 'from-pink-600 via-rose-600 to-fuchsia-700',
    size: 'skyscraper',
    targetCategories: ['festivals', 'music-shows', 'parties'],
    targetCities: ['all'],
    targetPages: ['all'],
    ctaLabel: 'Shop Fest Merch',
    badge: 'Streetwear Demo',
    disclosure: 'Sample Advertisement • Fictional Fashion Label'
  },
  {
    id: 'ad-zenstream-09',
    advertiser: 'ZenStream Pass',
    category: 'entertainment',
    headline: '4K Live Event Streaming',
    body: 'Cannot attend in person? Stream sold-out arena shows in spatial surround sound.',
    image: 'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?auto=format&fit=crop&w=600&q=80',
    fallbackGradient: 'from-violet-900 via-purple-900 to-slate-900',
    size: 'banner',
    targetCategories: ['all'],
    targetCities: ['all'],
    targetPages: ['all'],
    ctaLabel: 'Watch Demo Stream',
    badge: 'Digital Pass',
    disclosure: 'Sample Advertisement • Fictional Streaming Service'
  },
  {
    id: 'ad-payswift-10',
    advertiser: 'PaySwift ZeroFee',
    category: 'fintech',
    headline: 'Zero Convenience Fee',
    body: 'Pay with UPI on PaySwift and get zero convenience fees on your first two tickets.',
    image: 'https://images.unsplash.com/photo-1563013544-824ae1b704d3?auto=format&fit=crop&w=600&q=80',
    fallbackGradient: 'from-cyan-800 to-blue-900',
    size: 'banner',
    targetCategories: ['all'],
    targetCities: ['all'],
    targetPages: ['checkout', 'tickets', 'details'],
    ctaLabel: 'Apply Demo Code',
    badge: 'Zero Fee Promo',
    disclosure: 'Sample Advertisement • Fictional Gateway'
  }
];

export const DEMO_NIGHTLIFE_ADS = [
  {
    id: 'demo-nightlife-neon-harbor',
    venueName: 'Neon Harbor Live',
    headline: 'DJ spotlight',
    subtitle: 'Live sets and a full dance floor',
    locality: 'City Centre',
    distanceKm: 3.2,
    imageUrl: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=800&q=80',
    targetUrl: '/events/parties-nightlife?chip=dj-nights',
    ctaText: 'View event',
    isDemo: true
  },
  {
    id: 'demo-nightlife-skyline-sessions',
    venueName: 'Skyline Sessions',
    headline: 'Rooftop sound',
    subtitle: 'Open-air music with a city view',
    locality: 'Central District',
    distanceKm: 5.4,
    imageUrl: 'https://images.unsplash.com/photo-1506157786151-b8491531f063?auto=format&fit=crop&w=800&q=80',
    targetUrl: '/events/parties-nightlife?chip=rooftop-venues',
    ctaText: 'View event',
    isDemo: true
  },
  {
    id: 'demo-nightlife-lightbox',
    venueName: 'The Lightbox Stage',
    headline: 'Live music picks',
    subtitle: 'New bands, bright lights, big sound',
    locality: 'Arts Quarter',
    distanceKm: 7.1,
    imageUrl: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=800&q=80',
    targetUrl: '/events/parties-nightlife?chip=live-music',
    ctaText: 'View event',
    isDemo: true
  }
];
