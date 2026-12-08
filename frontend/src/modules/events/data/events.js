/**
 * Mock Events Data for Tendy & Trendy Tickets
 * High quality curated demonstration events covering Hyderabad, Bengaluru, Mumbai, Delhi-NCR, Goa, Pune
 * All venues, performers, schedules, and ticket tiers are realistic demonstrations.
 */

export const MOCK_EVENTS = [
  {
    id: 'evt-hyd-01',
    slug: 'sunburn-reloaded-hyderabad-arena',
    title: 'Sunburn Reloaded: Neon Horizon Arena 2026',
    category: { slug: 'music-shows', name: 'Music Shows' },
    city: 'Hyderabad',
    neighborhood: 'Gachibowli',
    venue: 'GMC Balayogi Athletic Stadium Grounds',
    address: 'Old Mumbai Highway, Gachibowli, Hyderabad, Telangana 500032',
    dateTime: 'Today • 5:00 PM',
    isoDate: new Date().toISOString(),
    isRunningToday: true,
    duration: '6 hrs 30 mins',
    ageRestriction: '18+ Only',
    language: 'English, Hindi',
    startingPrice: 1499,
    isFree: false,
    squadBookingEnabled: true,
    bookingStatus: 'available',
    featured: true,
    promoted: true,
    sampleAvailability: 'Filling Fast',
    interestedCount: 3840,
    tags: ['EDM', 'Arena Festival', 'DJ Night', 'Laser Show', 'Trending'],
    posterUrl: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=800&q=80',
    bannerUrl: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1600&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=1200&q=80'
    ],
    description: 'Hyderabad get ready to experience the biggest electronic dance music extravaganza of the winter! Sunburn Reloaded brings international sensations, thunderous bass lines, hypnotic laser visuals, and 30,000 music enthusiasts under the starlit open sky of Gachibowli Stadium.',
    highlights: [
      { title: 'Global Headliners', description: 'Featuring 4 top-tier international & home-grown electronic producers.', icon: 'Headphones' },
      { title: '400 kW Cryo Stage', description: 'Massive festival trussing, CO2 jets, confetti cannons and kinetic laser pyros.', icon: 'Flame' },
      { title: 'Curated Food Village', description: 'Over 25 artisanal craft beer stations & Hyderabadi street food pop-ups.', icon: 'Utensils' },
      { title: 'VIP Sky Deck Access', description: 'Elevated luxury viewing lounge with dedicated hospitality lounges.', icon: 'Crown' }
    ],
    performers: [
      {
        name: 'Kavinsky Beat (Live)',
        role: 'Headliner DJ & Producer',
        bio: 'French synthwave and progressive house pioneer famous for arena anthems.',
        image: 'https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?auto=format&fit=crop&w=400&q=80'
      },
      {
        name: 'Arjun Vagale Experience',
        role: 'Techno Maestro',
        bio: 'Leading Indian techno ambassador and globetrotting festival favorite.',
        image: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80'
      },
      {
        name: 'Symphony Sisters',
        role: 'Live Vocal EDM Duo',
        bio: 'High energy acoustic electronic duo blending Indian classical vocals with future bass.',
        image: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=400&q=80'
      }
    ],
    schedule: [
      { time: '05:00 PM', title: 'Gates Open & Sunburn Village Kickoff', description: 'Flea bazaar, neon face painting booths, and warm-up indie DJ sets.' },
      { time: '06:30 PM', title: 'Sunset Deep House Session', description: 'Atmospheric melodic techno as twilight sets over Gachibowli.' },
      { time: '08:15 PM', title: 'Symphony Sisters Live Audio Blast', description: 'Electric live vocal synths and crowd favorites.' },
      { time: '09:45 PM', title: 'Kavinsky Headline Arena Explosion', description: 'Main set featuring 90 minutes of anthems, fireworks and laser finale.' }
    ],
    venueFacilities: [
      { name: 'Ample Stadium Parking', icon: 'Car' },
      { name: 'Wheelchair Ramps & Zones', icon: 'Accessibility' },
      { name: 'First Aid & Paramedics', icon: 'ShieldCheck' },
      { name: 'High-speed 5G Wi-Fi Kiosks', icon: 'Wifi' }
    ],
    ticketTypes: [
      {
        id: 'tier-early-ga',
        name: 'Early Bird General Admission',
        price: 1499,
        availableSeats: 35,
        maxPerOrder: 6,
        badge: 'Limited Left',
        description: 'Entry to general arena grounds, festival stage access, and food village.',
        inclusions: ['Standard standing access in GA arena', 'Access to food & beverage village', 'Free water refill stations']
      },
      {
        id: 'tier-phase-vip',
        name: 'VIP Premium Zone',
        price: 3499,
        availableSeats: 120,
        maxPerOrder: 6,
        badge: 'Popular',
        description: 'Exclusive front-stage elevated zone with fast-track entry gates.',
        inclusions: ['Dedicated priority entry lane', 'Access to elevated front-of-house VIP pen', '2 complimentary beverage coupons', 'Exclusive air-conditioned restrooms']
      },
      {
        id: 'tier-platinum-lounge',
        name: 'Sky Deck Platinum Table (4 Pax)',
        price: 18999,
        availableSeats: 8,
        maxPerOrder: 2,
        badge: 'Exclusive',
        description: 'Private table for 4 atop elevated viewing deck with butler service.',
        inclusions: ['Private lounge seating for 4 guests', 'Dedicated concierge & premium bottle service', 'Backstage artist village walkway tour', 'VIP valet parking tokens (2 cars)']
      }
    ],
    faqs: [
      {
        question: 'Are physical wristbands required for entry?',
        answer: 'Yes, e-tickets booked on Tendy & Trendy Tickets can be exchanged at the box office counters 2 days prior to the event or at the stadium gates from 2:00 PM on event day.'
      },
      {
        question: 'Is outside food and drinks permitted inside?',
        answer: 'Outside food, liquids, and sharp objects are prohibited. Over 25 certified gourmet F&B counters and free hydration booths are available on grounds.'
      },
      {
        question: 'Is there parking space at GMC Balayogi Stadium?',
        answer: 'Yes, designated parking slots for 2-wheelers and 4-wheelers are available inside the stadium complex on a first-come, first-served basis.'
      }
    ]
  },
  {
    id: 'evt-hyd-02',
    slug: 'zakir-khan-tathastu-live-hyderabad',
    title: 'Zakir Khan Live: Papa Kehte Hain Tour',
    category: { slug: 'comedy-shows', name: 'Comedy Shows' },
    city: 'Hyderabad',
    neighborhood: 'Hitec City',
    venue: 'Shilpakala Vedika Auditorium',
    address: 'Hitech City Main Road, Madhapur, Hyderabad, Telangana 500081',
    dateTime: 'Sunday, Nov 22, 2026 • 7:30 PM',
    isoDate: '2026-11-22T19:30:00+05:30',
    duration: '2 hrs 00 mins',
    ageRestriction: '16+ Only',
    language: 'Telugu, Hindi, Urdu',
    startingPrice: 999,
    isFree: false,
    squadBookingEnabled: true,
    bookingStatus: 'available',
    featured: true,
    promoted: false,
    sampleAvailability: 'Almost Sold Out',
    interestedCount: 4520,
    tags: ['Standup Comedy', 'Zakir Khan', 'Storytelling', 'Auditorium Special'],
    posterUrl: 'https://images.unsplash.com/photo-1585699324551-f6c309eedeca?auto=format&fit=crop&w=800&q=80',
    bannerUrl: 'https://images.unsplash.com/photo-1514306191717-452ec28c7814?auto=format&fit=crop&w=1600&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1585699324551-f6c309eedeca?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1514306191717-452ec28c7814?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1527224857830-43a7acc85260?auto=format&fit=crop&w=1200&q=80'
    ],
    description: 'The Rondu Sakht Launda returns to Hyderabad with a brand-new emotional, hilarious, and deeply relatable solo special. Zakir explores fatherhood, nostalgic school friendships, moving cities, and the funny side of Indian family drama in his quintessential soulful storytelling style.',
    highlights: [
      { title: 'Brand New Material', description: 'Fresh 90-minute set never recorded or telecast on streaming platforms.', icon: 'Mic' },
      { title: 'Acoustically Tuned Hall', description: 'Shilpakala Vedika crystal-clear Meyer Sound audio matrix.', icon: 'Volume2' },
      { title: 'Central HITEC City Hub', description: 'Right beside Hitec City Metro station for seamless commute.', icon: 'MapPin' }
    ],
    performers: [
      {
        name: 'Zakir Khan',
        role: 'Stand-up Comedian & Storyteller',
        bio: 'India’s biggest stand-up star known for Haq Se Single, Kaksha Gyarvi, and Tathastu.',
        image: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80'
      },
      {
        name: 'Suhani Shah',
        role: 'Opening Act',
        bio: 'Renowned mentalist and conversationalist setting the tone for the night.',
        image: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80'
      }
    ],
    schedule: [
      { time: '06:30 PM', title: 'Doors Open & Seating Commences', description: 'Find your reserved row & seat number inside the main hall.' },
      { time: '07:30 PM', title: 'Opening Act with Suhani Shah', description: 'High energy mentalism & interactive comedy icebreaker.' },
      { time: '08:00 PM', title: 'Zakir Khan: Papa Kehte Hain', description: 'The much awaited 90-minute solo stand-up experience.' }
    ],
    venueFacilities: [
      { name: 'Fully Air Conditioned', icon: 'Wind' },
      { name: 'Underground Parking', icon: 'Car' },
      { name: 'Snack & Coffee Kiosks', icon: 'Coffee' },
      { name: 'Metro Connected (Hitec Station)', icon: 'Navigation' }
    ],
    ticketTypes: [
      {
        id: 'tier-balcony',
        name: 'Balcony Tier 2',
        price: 999,
        availableSeats: 12,
        maxPerOrder: 4,
        badge: 'Filling Fast',
        description: 'Upper tier comfortable seating with elevated central stage view.',
        inclusions: ['Reserved balcony chair seating', 'Clear acoustics & video wall view']
      },
      {
        id: 'tier-gold',
        name: 'Gold Middle Stalls',
        price: 1799,
        availableSeats: 48,
        maxPerOrder: 6,
        badge: 'Bestseller',
        description: 'Prime ground stall seats with direct unhindered sightlines to the stage.',
        inclusions: ['Center ground stall seating (Rows F-N)', 'Free auditorium program booklet']
      },
      {
        id: 'tier-vip-front',
        name: 'Platinum Front Rows',
        price: 2999,
        availableSeats: 6,
        maxPerOrder: 2,
        badge: 'Only 6 Left',
        description: 'Front 4 rows (A-D) with ultimate stage intimacy and photo lanyard.',
        inclusions: ['Front row priority seating', 'Exclusive event commemorative lanyard', 'Guaranteed meet & greet wave']
      }
    ],
    faqs: [
      {
        question: 'Is photography or recording allowed during the show?',
        answer: 'Photography, video recording, and mobile flashlight usage are strictly prohibited once the performance begins.'
      },
      {
        question: 'What is the refund policy?',
        answer: 'Tickets are non-refundable once confirmed, but can be freely transferred to friends or family.'
      }
    ]
  },
  {
    id: 'evt-hyd-03',
    slug: 'hyderabad-sourdough-baking-masterclass',
    title: 'Artisanal Sourdough & Fermentation Masterclass',
    category: { slug: 'workshops', name: 'Workshops' },
    city: 'Hyderabad',
    neighborhood: 'Jubilee Hills',
    venue: 'The Culinary Studio & Bakehouse',
    address: 'Road No 36, CBI Colony, Jubilee Hills, Hyderabad, Telangana 500033',
    dateTime: 'Saturday, Nov 07, 2026 • 10:00 AM',
    isoDate: '2026-11-07T10:00:00+05:30',
    duration: '4 hrs 30 mins',
    ageRestriction: 'All Ages Welcome',
    language: 'English',
    startingPrice: 2200,
    isFree: false,
    squadBookingEnabled: false,
    bookingStatus: 'available',
    featured: false,
    promoted: false,
    sampleAvailability: 'Limited Seats',
    interestedCount: 1120,
    tags: ['Baking', 'Culinary Arts', 'Weekend Workshop', 'Hands-on', 'Certificate'],
    posterUrl: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=800&q=80',
    bannerUrl: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=1600&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=1200&q=80'
    ],
    description: 'Unlock the secret to bubbly, crisp, golden artisanal sourdough loaves. Chef Gayatri Rao guides you through hydration ratios, starter feeding science, stretch-and-fold techniques, Dutch oven baking, and scoring intricate wheat designs. Take home your own mature starter and freshly baked loaf.',
    highlights: [
      { title: '100% Hands-on Station', description: 'Individual marble workbench with commercial oven access.', icon: 'CheckCircle' },
      { title: 'Take Home Starter Kit', description: '15-year-old active heirloom starter jar, banneton basket, and scoring lame.', icon: 'Package' },
      { title: 'Gourmet Brunch Included', description: 'Burrata sourdough toast and French press coffee tasting.', icon: 'Coffee' }
    ],
    performers: [
      {
        name: 'Chef Gayatri Rao',
        role: 'Master Boulangere & Le Cordon Bleu Alum',
        bio: 'Pioneer of sourdough artisan baking in South India and founder of Crumb & Crust.',
        image: 'https://images.unsplash.com/photo-1577219491135-ce391730fb2c?auto=format&fit=crop&w=400&q=80'
      }
    ],
    schedule: [
      { time: '10:00 AM', title: 'Welcome & Sourdough Science', description: 'Flour types, wild yeasts, hydration levels, and ferment chemistry.' },
      { time: '11:15 AM', title: 'Kneading, Bulk Fermentation & Folding', description: 'Tactile dough work on individual marble counters.' },
      { time: '01:00 PM', title: 'Scoring Mastery & Dutch Oven Bake', description: 'Baking at 240°C and bread scoring patterns.' },
      { time: '02:00 PM', title: 'Tasting Brunch & Certificate Distribution', description: 'Enjoy warm fresh bread with artisanal cheeses and dips.' }
    ],
    venueFacilities: [
      { name: 'Air-Conditioned Kitchen Studio', icon: 'Check' },
      { name: 'Valet Parking', icon: 'Car' },
      { name: 'Aprons & Baking Kits Provided', icon: 'Box' }
    ],
    ticketTypes: [
      {
        id: 'tier-baking-single',
        name: 'Solo Baker Workstation',
        price: 2200,
        availableSeats: 8,
        maxPerOrder: 2,
        badge: 'Only 8 Seats',
        description: 'Complete individual station with ingredients, take-home kit, and brunch.',
        inclusions: ['Personal marble baking station', 'Heirloom starter jar + Banneton proofing basket', 'Gourmet artisan brunch', 'Certificate of completion']
      },
      {
        id: 'tier-baking-couple',
        name: 'Duo Companion Station (2 Pax)',
        price: 3999,
        availableSeats: 4,
        maxPerOrder: 1,
        badge: 'Save ₹400',
        description: 'Shared station for couples or friends baking side-by-side.',
        inclusions: ['Joint station setup for 2 persons', '2 complete take-home gift boxes', 'Brunch for two']
      }
    ],
    faqs: [
      {
        question: 'Do I need prior baking experience?',
        answer: 'Not at all! This masterclass is designed for absolute beginners as well as passionate home cooks.'
      },
      {
        question: 'What do I need to bring?',
        answer: 'Just your enthusiasm. Professional aprons, baking tools, and carry bags are provided.'
      }
    ]
  },
  {
    id: 'evt-blr-04',
    slug: 'prateek-kuhad-silhouettes-tour-bengaluru',
    title: 'Prateek Kuhad: Silhouettes Winter Tour 2026',
    category: { slug: 'music-shows', name: 'Music Shows' },
    city: 'Bengaluru',
    neighborhood: 'Hebbal',
    venue: 'Manpho Convention Center Grounds',
    address: 'Near Manyata Tech Park, Hebbal Outer Ring Rd, Bengaluru, Karnataka 560045',
    dateTime: 'Today • 6:30 PM',
    isoDate: new Date().toISOString(),
    isRunningToday: true,
    duration: '3 hrs 00 mins',
    ageRestriction: 'All Ages Welcome',
    language: 'Hindi, English',
    startingPrice: 1299,
    isFree: false,
    featured: true,
    promoted: true,
    sampleAvailability: 'Filling Fast',
    interestedCount: 6180,
    tags: ['Indie Pop', 'Acoustic', 'Live Band', 'Romantic', 'Open Air'],
    posterUrl: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=800&q=80',
    bannerUrl: 'https://images.unsplash.com/photo-1465847899084-d164df4dedc6?auto=format&fit=crop&w=1600&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1465847899084-d164df4dedc6?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1429962714451-bb934ecdc4ec?auto=format&fit=crop&w=1200&q=80'
    ],
    description: 'Experience pure acoustic magic under the crisp Bengaluru winter sky. Prateek Kuhad serenades with viral classics like cold/mess, Kasoor, Co2, alongside an exclusive live premier of his latest album Silhouettes with a lush string ensemble.',
    highlights: [
      { title: 'Lush 12-Piece String Section', description: 'Arranged exclusively for this winter open-air tour.', icon: 'Music' },
      { title: 'Intimate Candlelit Ambiance', description: 'Bespoke lantern lighting and soft glow stage design.', icon: 'Sparkles' },
      { title: 'Food Truck Carnival', description: 'Bengaluru best artisanal burger, coffee, and dessert trucks.', icon: 'Coffee' }
    ],
    performers: [
      {
        name: 'Prateek Kuhad',
        role: 'Singer-Songwriter & Multi-Instrumentalist',
        bio: 'Globally celebrated indie musician with over 500 million streams across the world.',
        image: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=400&q=80'
      }
    ],
    schedule: [
      { time: '05:00 PM', title: 'Open-Air Food & Vinyl Village', description: 'Explore local crafts, indie vinyl listening booths, and hot drinks.' },
      { time: '06:30 PM', title: 'Acoustic Opening Set', description: 'Fresh indie talent from Bangalore.' },
      { time: '07:30 PM', title: 'Prateek Kuhad Live with Strings', description: '2-hour non-stop acoustic and indie rock set.' }
    ],
    venueFacilities: [
      { name: 'Parking for 2000+ Cars', icon: 'Car' },
      { name: 'F&B Counters & Restrooms', icon: 'Utensils' },
      { name: 'Uber & Ola Pick-up Points', icon: 'MapPin' }
    ],
    ticketTypes: [
      {
        id: 'tier-silh-ga',
        name: 'General Lawn Access',
        price: 1299,
        availableSeats: 150,
        maxPerOrder: 6,
        badge: 'Available',
        description: 'Lawn standing zone with crystal clear acoustic line arrays.',
        inclusions: ['Lawn access', 'F&B village entry']
      },
      {
        id: 'tier-silh-fan',
        name: 'Front Fan Pit',
        price: 2499,
        availableSeats: 40,
        maxPerOrder: 4,
        badge: 'Filling Fast',
        description: 'Closest zone right in front of Prateek and the grand piano.',
        inclusions: ['Front row stage access', 'Fast-track security entry', 'Commemorative tour poster']
      }
    ],
    faqs: [
      {
        question: 'Are children allowed?',
        answer: 'Yes, this is an all-ages family-friendly concert. Children aged 5 and above need a valid ticket.'
      }
    ]
  },
  {
    id: 'evt-bom-05',
    slug: 'mughal-e-azam-musical-broadway-mumbai',
    title: 'Mughal-E-Azam: The Grand Broadway Musical',
    category: { slug: 'performances', name: 'Performances' },
    city: 'Mumbai',
    neighborhood: 'Bandra West',
    venue: 'Bal Gandharva Rang Mandir',
    address: 'Near Patwardhan Park, Bandra West, Mumbai, Maharashtra 400050',
    dateTime: 'Sunday, Dec 13, 2026 • 4:00 PM',
    isoDate: '2026-12-13T16:00:00+05:30',
    duration: '2 hrs 45 mins',
    ageRestriction: '8+ Years',
    language: 'Hindi, Urdu with English Subtitles',
    startingPrice: 1800,
    isFree: false,
    featured: true,
    promoted: false,
    sampleAvailability: 'Limited Seats',
    interestedCount: 5210,
    tags: ['Musical', 'Broadway', 'Theatre', 'Kathak', 'Manish Malhotra'],
    posterUrl: 'https://images.unsplash.com/photo-1507676184212-d03ab07a01bf?auto=format&fit=crop&w=800&q=80',
    bannerUrl: 'https://images.unsplash.com/photo-1469488865564-c2de10f69f96?auto=format&fit=crop&w=1600&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1507676184212-d03ab07a01bf?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1469488865564-c2de10f69f96?auto=format&fit=crop&w=1200&q=80'
    ],
    description: 'Directed by Feroz Abbas Khan with opulent royal costumes by Manish Malhotra. Witness the legendary tale of Prince Salim and court dancer Anarkali brought to life with 35 live classical Kathak dancers, original 1960 songs sung live on stage without lip-sync, and majestic palace sets.',
    highlights: [
      { title: 'Live Singing on Stage', description: 'Zero lip-syncing; all songs performed live by classically trained singers.', icon: 'Mic' },
      { title: 'Manish Malhotra Costumes', description: 'Over 500 handcrafted royal silks, zardozi embroidery, and regal turbans.', icon: 'Sparkles' },
      { title: 'Mayurbhanj Chhau & Kathak', description: 'Choreographed by award-winning maestro Mayuri Upadhya.', icon: 'Drama' }
    ],
    performers: [
      {
        name: 'Feroz Abbas Khan',
        role: 'Director',
        bio: 'Acclaimed theatre and film director known for groundbreaking global theatrical spectacles.',
        image: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80'
      },
      {
        name: 'Priyanka Barve',
        role: 'Lead Actress (Anarkali)',
        bio: 'Renowned Hindustani classical vocalist who captivates audiences with pristine pitch and grace.',
        image: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80'
      }
    ],
    schedule: [
      { time: '03:15 PM', title: 'Auditorium Doors Open', description: 'Foyer reception and digital show brochures.' },
      { time: '04:00 PM', title: 'Act I: The Court of Akbar', description: 'Court intrigues, royal celebrations, and the first dance of Anarkali.' },
      { time: '05:15 PM', title: 'Intermission (20 Mins)', description: 'Auditorium refreshments and theatre store.' },
      { time: '05:35 PM', title: 'Act II: Pyar Kiya Toh Darna Kya & Climax', description: 'The famous Sheesh Mahal mirror scene and dramatic finale.' }
    ],
    venueFacilities: [
      { name: 'Wheelchair Elevator & Accessible Seating', icon: 'Accessibility' },
      { name: 'English Subtitle Screens', icon: 'Tv' },
      { name: 'Underground Car Parking', icon: 'Car' }
    ],
    ticketTypes: [
      {
        id: 'tier-balcony-theatre',
        name: 'Silver Balcony',
        price: 1800,
        availableSeats: 22,
        maxPerOrder: 6,
        badge: 'Available',
        description: 'Upper tier with complete stage choreography panorama view.',
        inclusions: ['Reserved tier seating', 'Program synopsis leaflet']
      },
      {
        id: 'tier-gold-stalls',
        name: 'Gold Royal Stalls',
        price: 3500,
        availableSeats: 30,
        maxPerOrder: 6,
        badge: 'Recommended',
        description: 'Ground floor orchestra seats with intimate proximity to live singers.',
        inclusions: ['Center orchestra seat', 'Complimentary intermission tea/coffee']
      },
      {
        id: 'tier-vip-box',
        name: 'Imperial VIP Box (Front Central)',
        price: 6500,
        availableSeats: 6,
        maxPerOrder: 2,
        badge: 'Luxury',
        description: 'Prime central front rows with leather plush seats and souvenir brochure.',
        inclusions: ['Front row premium seating', 'Hardcover Manish Malhotra costume collector book', 'VIP lounge access before the show']
      }
    ],
    faqs: [
      {
        question: 'Are there English subtitles?',
        answer: 'Yes! High definition digital screens on either side of the stage display synchronized English subtitles for all Urdu dialogues and lyrics.'
      }
    ]
  },
  {
    id: 'evt-del-06',
    slug: 'india-ai-frontier-summit-2026-delhi',
    title: 'India AI Frontier & DeepTech Summit 2026',
    category: { slug: 'conferences', name: 'Conferences' },
    city: 'Delhi-NCR',
    neighborhood: 'Pragati Maidan',
    venue: 'Bharat Mandapam Convention Centre',
    address: 'Pragati Maidan, New Delhi, Delhi 110001',
    dateTime: 'Thursday, Dec 17, 2026 • 9:00 AM',
    isoDate: '2026-12-17T09:00:00+05:30',
    duration: '8 hrs 00 mins',
    ageRestriction: 'Professional delegates',
    language: 'English',
    startingPrice: 3499,
    isFree: false,
    featured: false,
    promoted: true,
    sampleAvailability: 'Available',
    interestedCount: 2980,
    tags: ['Artificial Intelligence', 'Founders', 'Venture Capital', 'DeepTech', 'Keynotes'],
    posterUrl: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=800&q=80',
    bannerUrl: 'https://images.unsplash.com/photo-1505373877841-8d25f7d46678?auto=format&fit=crop&w=1600&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1505373877841-8d25f7d46678?auto=format&fit=crop&w=1200&q=80'
    ],
    description: 'The premier gathering of AI researchers, foundation model builders, enterprise CTOs, and sovereign compute architects at the iconic Bharat Mandapam. Delve into autonomous agentic workflows, edge AI inference, robotics, and generative multimodal systems.',
    highlights: [
      { title: '40+ Keynote Speakers', description: 'Leaders from top global AI research labs, tech unicorns, and academia.', icon: 'Briefcase' },
      { title: '1-on-1 VC Pitch Pods', description: 'Curated 15-minute speed pitching sessions with 50+ deeptech investors.', icon: 'DollarSign' },
      { title: 'Hands-on Model Hack Lab', description: 'Deploy and fine-tune open-weight LLMs with subsidized GPU clusters.', icon: 'Cpu' }
    ],
    performers: [
      {
        name: 'Dr. Anand Ramanathan',
        role: 'Chief AI Scientist, HyperCompute',
        bio: 'Pioneer of low-precision neural quantization and mixture-of-agents architectures.',
        image: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=400&q=80'
      },
      {
        name: 'Elena Rostova',
        role: 'VP AI Research, Nexus Robotics',
        bio: 'Specialist in embodied physical intelligence and vision-language-action foundation models.',
        image: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=400&q=80'
      }
    ],
    schedule: [
      { time: '09:00 AM', title: 'Registration & Continental Networking Breakfast', description: 'Badge pick-up and networking foyer.' },
      { time: '10:00 AM', title: 'Inaugural Keynote: Scaling Agents in Production', description: 'State of multimodal reasoning models.' },
      { time: '01:00 PM', title: 'Networking Luncheon at Plenary Garden', description: 'Multi-cuisine banquet and startup booth showcase.' },
      { time: '02:30 PM', title: 'Breakout Tracks: FinTech AI vs Healthcare AI', description: 'Dual interactive panel discussions with live Q&A.' }
    ],
    venueFacilities: [
      { name: 'High Density 10G Wi-Fi', icon: 'Wifi' },
      { name: 'Simultaneous Translation Equipment', icon: 'Headphones' },
      { name: 'Metro Direct Link (Supreme Court Station)', icon: 'MapPin' }
    ],
    ticketTypes: [
      {
        id: 'tier-conf-delegate',
        name: 'Full Conference Pass',
        price: 3499,
        availableSeats: 80,
        maxPerOrder: 5,
        badge: 'Early Bird',
        description: 'Complete access to all keynote halls, exhibit expo, and gourmet networking lunch.',
        inclusions: ['Keynote & breakout tracks access', '5-star delegate buffet lunch', 'Summit swag bag & presentation slide decks']
      },
      {
        id: 'tier-conf-founder-vc',
        name: 'Founder & VC VIP All-Access',
        price: 8999,
        availableSeats: 25,
        maxPerOrder: 3,
        badge: 'Exclusive',
        description: 'Includes private VC networking lounge access and evening cocktail reception.',
        inclusions: ['All delegate perks', 'Entry to exclusive VC & Founder matchmaking zone', 'VIP evening gala dinner & cocktails with speakers']
      }
    ],
    faqs: [
      {
        question: 'Can I claim GST invoice for corporate reimbursement?',
        answer: 'Yes! Upon checkout on Tendy & Trendy Tickets, enter your company name and GSTIN to receive a tax-compliant corporate invoice.'
      }
    ]
  },
  {
    id: 'evt-hyd-07',
    slug: 'hyderabad-astronomy-stargazing-camp',
    title: 'Dark Sky Stargazing & Planetary Astro-Camp',
    category: { slug: 'kids', name: 'Kids & Family' },
    city: 'Hyderabad',
    neighborhood: 'Ananthagiri Hills',
    venue: 'Ananthagiri Nature Resort & Observatory Meadows',
    address: 'Vikarabad Road, Ananthagiri Hills, Telangana 501101',
    dateTime: 'Today • 5:30 PM',
    isoDate: new Date().toISOString(),
    isRunningToday: true,
    duration: '12 hrs (Overnight)',
    ageRestriction: 'All Ages • Family Friendly',
    language: 'Telugu, English, Hindi',
    startingPrice: 1650,
    isFree: false,
    squadBookingEnabled: true,
    bookingStatus: 'available',
    featured: false,
    promoted: false,
    sampleAvailability: 'Available',
    interestedCount: 1840,
    tags: ['Stargazing', 'Telescopes', 'Astronomy', 'Camping', 'Kids Friendly'],
    posterUrl: 'https://images.unsplash.com/photo-1506703719100-a0f3a48c0f86?auto=format&fit=crop&w=800&q=80',
    bannerUrl: 'https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=1600&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1506703719100-a0f3a48c0f86?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=1200&q=80'
    ],
    description: 'Escape city light pollution and head to the pristine dark skies of Ananthagiri Hills just 75 km from Hyderabad. Peer through 12-inch motorized Dobsonian telescopes to view Saturn’s rings, Jupiter’s Galilean moons, the Orion Nebula, and meteor showers alongside expert astrophysicists.',
    highlights: [
      { title: 'High-Power Telescopes', description: 'Computerized astronomical telescopes with astrophotography phone mounts.', icon: 'Eye' },
      { title: 'Bonfire & Barbecue', description: 'Cozy campfire, warm hot chocolate, live acoustic songs, and dinner under the stars.', icon: 'Flame' },
      { title: 'Meteor Shower Tracking', description: 'Guided constellation spotting with green laser astronomy pointers.', icon: 'Compass' }
    ],
    performers: [
      {
        name: 'Prof. Ramesh Kulkarni',
        role: 'Senior Astronomer & Educator',
        bio: 'Retired ISRO scientist and astronomy popularizer with 30 years of dark sky expeditions.',
        image: 'https://images.unsplash.com/photo-1537368910025-700350fe46c7?auto=format&fit=crop&w=400&q=80'
      }
    ],
    schedule: [
      { time: '05:30 PM', title: 'Check-in & Solar Sunset Observation', description: 'View sunspots through certified solar safety filters.' },
      { time: '07:30 PM', title: 'Laser Constellation Tour & Planetary Deep Dives', description: 'Observe Jupiter and Saturn at maximum clarity.' },
      { time: '09:00 PM', title: 'Campfire Dinner & Astronomy Quiz', description: 'Delicious hot dinner and engaging prizes for young stargazers.' },
      { time: '11:00 PM', title: 'Deep Space Messier Objects Session', description: 'Late-night tracking of Andromeda galaxy and star clusters.' }
    ],
    venueFacilities: [
      { name: 'Weather-Proof Tents with Sleeping Bags', icon: 'Home' },
      { name: 'Clean Modern Washrooms', icon: 'CheckCircle' },
      { name: 'Emergency Power Backup', icon: 'Zap' }
    ],
    ticketTypes: [
      {
        id: 'tier-camp-tent',
        name: 'Overnight Stargazing Tent (Single)',
        price: 1650,
        availableSeats: 30,
        maxPerOrder: 6,
        badge: 'Popular',
        description: 'Includes evening telescope sessions, dinner, camp bed, and morning breakfast.',
        inclusions: ['Access to high-powered telescopes', 'Campfire dinner + morning breakfast', 'Telescope astrophotography support']
      },
      {
        id: 'tier-camp-family',
        name: 'Family Dome Tent (4 Pax)',
        price: 5499,
        availableSeats: 10,
        maxPerOrder: 2,
        badge: 'Best Family Value',
        description: 'Spacious 4-person camping dome with bedding, all meals, and telescope priority.',
        inclusions: ['Private 4-person dome tent', 'All meals for 4 (dinner, hot cocoa, breakfast)', 'Junior astronomer badge & star map kit']
      }
    ],
    faqs: [
      {
        question: 'What should we pack for the night?',
        answer: 'Evenings in Ananthagiri Hills get chilly; carry a warm jacket or hoodie, closed sports shoes, and a flashlight (red light preferred).'
      }
    ]
  },
  {
    id: 'evt-goa-08',
    slug: 'goa-sun-and-bass-beach-carnival',
    title: 'Vagator Sunset & Deep Bass Carnival 2026',
    category: { slug: 'parties', name: 'Parties & Nightlife' },
    city: 'Goa',
    neighborhood: 'Vagator',
    venue: 'HillTop Vagator Amphitheatre & Beach Deck',
    address: 'Ozran Beach Road, Small Vagator, Anjuna, Goa 403509',
    dateTime: 'Wednesday, Dec 30, 2026 • 4:00 PM',
    isoDate: '2026-12-30T16:00:00+05:30',
    duration: '10 hrs 00 mins',
    ageRestriction: '21+ Only',
    language: 'English',
    startingPrice: 1999,
    isFree: false,
    featured: true,
    promoted: true,
    sampleAvailability: 'Filling Fast',
    interestedCount: 7420,
    tags: ['Goa New Year', 'Beach Party', 'Psytrance & Techno', 'Sunset Sundowner'],
    posterUrl: 'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?auto=format&fit=crop&w=800&q=80',
    bannerUrl: 'https://images.unsplash.com/photo-1533105079780-92b9be482077?auto=format&fit=crop&w=1600&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1533105079780-92b9be482077?auto=format&fit=crop&w=1200&q=80'
    ],
    description: 'Ring in the year-end festival week at Goa’s most legendary open-air cliffside sanctuary. Featuring world-renowned progressive psy, melodic techno selectors, UV neon art installations, fire dancers, and sunset over the Arabian Sea.',
    highlights: [
      { title: 'Cliffside Ocean View', description: 'Overlooking the rolling waves of Small Vagator beach.', icon: 'Compass' },
      { title: 'UV Psychedelic Art Decor', description: 'International geometric stretch canopies and UV reactive paintings.', icon: 'Palette' },
      { title: 'Fire Dancers & Acrobats', description: 'Spectacular seaside fire poi performance at sundown.', icon: 'Flame' }
    ],
    performers: [
      {
        name: 'Astrix (Live Psy Set)',
        role: 'Psy-Trance Titan',
        bio: 'Legendary producer headlining festivals across Europe, Brazil, and Asia.',
        image: 'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=400&q=80'
      },
      {
        name: 'Nusha Melodic',
        role: 'Techno Empress',
        bio: 'Romanian techno dynamo bringing heavy basslines and melodic precision.',
        image: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80'
      }
    ],
    schedule: [
      { time: '04:00 PM', title: 'Sunset Chill & Beachside Beats', description: 'Downtempo groove as the golden sun sinks into the sea.' },
      { time: '07:00 PM', title: 'Fire Shows & Prime Melodic Techno', description: 'Live fire acrobatics and thumping sound system.' },
      { time: '10:00 PM', title: 'Astrix 3-Hour Mind Expansion', description: 'Hypnotic psytrance finale into the early hours.' }
    ],
    venueFacilities: [
      { name: 'Cocktail & Craft Beer Bars', icon: 'GlassWater' },
      { name: 'Security & Medical Aid', icon: 'ShieldCheck' },
      { name: 'Beach Access Path', icon: 'Navigation' }
    ],
    ticketTypes: [
      {
        id: 'tier-goa-sunset',
        name: 'Sunset GA Entry (Entry before 6 PM)',
        price: 1999,
        availableSeats: 50,
        maxPerOrder: 6,
        badge: 'Early Bird',
        description: 'Discounted entry for guests entering before 6 PM to enjoy the sunset.',
        inclusions: ['Access to main dance floor and beach trail', '1 complimentary welcome brew']
      },
      {
        id: 'tier-goa-allnight',
        name: 'VIP All-Night Pass',
        price: 3999,
        availableSeats: 40,
        maxPerOrder: 6,
        badge: 'Unlimited Entry',
        description: 'Anytime entry with access to elevated VIP viewing deck and dedicated bar.',
        inclusions: ['Priority skip-the-line wristband', 'Elevated VIP bar lounge', '2 cocktail vouchers']
      }
    ],
    faqs: [
      {
        question: 'Is ID proof mandatory at the gate?',
        answer: 'Yes, original government ID proving age 21 or older is strictly verified at gate security.'
      }
    ]
  },
  {
    id: 'evt-hyd-09',
    slug: 'hyderabad-heritage-walk-and-biryani-trail',
    title: 'Old City Heritage Walk & Nizami Biryani Trail',
    category: { slug: 'meetups', name: 'Meetups & Culture' },
    city: 'Hyderabad',
    neighborhood: 'Old City',
    venue: 'Charminar West Gate Steps',
    address: 'Charminar Rd, Char Kaman, Ghansi Bazaar, Hyderabad, Telangana 500002',
    dateTime: 'Sunday, Nov 15, 2026 • 7:00 AM',
    isoDate: '2026-11-15T07:00:00+05:30',
    duration: '3 hrs 30 mins',
    ageRestriction: 'All Ages Welcome',
    language: 'Telugu, Hindi, Urdu, English',
    startingPrice: 799,
    isFree: false,
    squadBookingEnabled: false,
    bookingStatus: 'available',
    featured: false,
    promoted: false,
    sampleAvailability: 'Filling Fast',
    interestedCount: 2150,
    tags: ['Heritage Walk', 'Food Trail', 'Biryani', 'Photography', 'Old City'],
    posterUrl: 'https://images.unsplash.com/photo-1589308078059-be1415eab4c3?auto=format&fit=crop&w=800&q=80',
    bannerUrl: 'https://images.unsplash.com/photo-1548013146-72479768bada?auto=format&fit=crop&w=1600&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1589308078059-be1415eab4c3?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1548013146-72479768bada?auto=format&fit=crop&w=1200&q=80'
    ],
    description: 'Immerse yourself in the living history of 430-year-old Hyderabad. Stroll through the labyrinthine alleys of Laad Bazaar, discover historic kaman arches and Ittar perfume makers, learn the architectural secrets of the Qutb Shahi dynasty, and conclude with authentic breakfast Osmania biscuits, Irani chai, and dum biryani at historic culinary landmarks.',
    highlights: [
      { title: 'Certified Heritage Historian', description: 'Led by renowned Deccan architectural researcher Sajjad Shahid.', icon: 'Compass' },
      { title: 'Nizami Food Tastings', description: 'Includes 4 legendary food stops: Irani chai, bun maska, nihari and kachhi dum biryani.', icon: 'Utensils' },
      { title: 'Exclusive Rooftop Photospot', description: 'Private rooftop access directly overlooking Charminar minarets.', icon: 'Camera' }
    ],
    performers: [
      {
        name: 'Sajjad Shahid & Team',
        role: 'Heritage Architect & Storyteller',
        bio: 'Secretary of INTACH Hyderabad and celebrated chronicler of Deccan culture.',
        image: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80'
      }
    ],
    schedule: [
      { time: '07:00 AM', title: 'Assemble at Charminar West Steps', description: 'Audio receiver distribution and introduction to Qutb Shahi foundation.' },
      { time: '08:00 AM', title: 'Chowmahalla Palace & Laad Bazaar Secrets', description: 'Discover handmade lac bangles and royal perfume alchemy.' },
      { time: '09:30 AM', title: 'Legendary Breakfast & Biryani Feast', description: 'Curated traditional tasting session at heritage dining room.' }
    ],
    venueFacilities: [
      { name: 'Wireless Audio Tour Receivers', icon: 'Headphones' },
      { name: 'Bottled Mineral Water Included', icon: 'Coffee' },
      { name: 'Metro Connected (Charminar Station)', icon: 'Navigation' }
    ],
    ticketTypes: [
      {
        id: 'tier-walk-single',
        name: 'Heritage Explorer Ticket',
        price: 799,
        availableSeats: 15,
        maxPerOrder: 4,
        badge: 'Popular',
        description: 'Complete guided heritage walk with audio tour kit and all food tastings.',
        inclusions: ['3.5-hour curated historical walking tour', 'Audio guide headset during the walk', 'All 4 heritage food and chai tastings', 'Charminar souvenir postcard']
      }
    ],
    faqs: [
      {
        question: 'Is modest clothing recommended for the walk?',
        answer: 'Yes, as we will pass through historic market streets and sacred monuments, modest attire covering shoulders and knees is recommended.'
      }
    ]
  },
  {
    id: 'evt-pun-10',
    slug: 'zen-sound-healing-and-mindfulness-pune',
    title: 'Tibetan Sound Bath & Mindful Breathing Immersion',
    category: { slug: 'spirituality', name: 'Spirituality & Wellness' },
    city: 'Pune',
    neighborhood: 'Koregaon Park',
    venue: 'Osho Riverbed Amphitheatre & Zen Gardens',
    address: 'Lane 1, Koregaon Park, Pune, Maharashtra 411001',
    dateTime: 'Sunday, Nov 29, 2026 • 7:30 AM',
    isoDate: '2026-11-29T07:30:00+05:30',
    duration: '2 hrs 30 mins',
    ageRestriction: '14+ Years',
    language: 'English',
    startingPrice: 850,
    isFree: false,
    featured: false,
    promoted: false,
    sampleAvailability: 'Available',
    interestedCount: 940,
    tags: ['Sound Bath', 'Singing Bowls', 'Meditation', 'Mindfulness', 'Wellness'],
    posterUrl: 'https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&w=800&q=80',
    bannerUrl: 'https://images.unsplash.com/photo-1545205597-3d9d02c29597?auto=format&fit=crop&w=1600&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1545205597-3d9d02c29597?auto=format&fit=crop&w=1200&q=80'
    ],
    description: 'Surrender mental stress to the therapeutic frequencies of handmade Nepalese bronze singing bowls, gongs, rain sticks, and ocean drums. Experience deep theta brainwave resonance in the serene lush canopy of Koregaon Park.',
    highlights: [
      { title: '14 Handmade Singing Bowls', description: 'Tuned precisely to 432Hz solfeggio healing frequencies.', icon: 'Sparkles' },
      { title: 'Pranayama & Yoga Nidra', description: 'Somatic breathwork sequence to reset the nervous system.', icon: 'CheckCircle' },
      { title: 'Herbal Infusions Bar', description: 'Fresh chamomile, lemongrass, and tulsi tea served post-meditation.', icon: 'Coffee' }
    ],
    performers: [
      {
        name: 'Aarti Divatia',
        role: 'Sound Healer & Yoga Therapist',
        bio: 'Certified by the International Academy of Sound Healing with 12 years of clinical practice.',
        image: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=400&q=80'
      }
    ],
    schedule: [
      { time: '07:30 AM', title: 'Arrival & Herbal Cleansing', description: 'Settle onto mats with natural eye pillows.' },
      { time: '08:00 AM', title: 'Guided Somatic Breath Sequence', description: 'Gentle nervous system down-regulation.' },
      { time: '08:45 AM', title: 'Immersive Gong & Bronze Bowl Sound Bath', description: '60 minutes of uninterrupted vibrational acoustic immersion.' }
    ],
    venueFacilities: [
      { name: 'Eco-Friendly Yoga Mats Provided', icon: 'Check' },
      { name: 'Quiet Forest Setting', icon: 'Compass' }
    ],
    ticketTypes: [
      {
        id: 'tier-sound-single',
        name: 'Sound Bath Mat Seat',
        price: 850,
        availableSeats: 20,
        maxPerOrder: 4,
        badge: 'Available',
        description: 'Complete session ticket with organic yoga mat, lavender eye pillow, and herbal tea.',
        inclusions: ['Premium yoga mat usage', 'Silk lavender eye pillow', 'Hot herbal tea post session']
      }
    ],
    faqs: [
      {
        question: 'What should I wear?',
        answer: 'Wear loose, comfortable clothing (cotton or linen preferred) that allows you to lie down comfortably for an hour.'
      }
    ]
  },
  {
    id: 'evt-hyd-11',
    slug: 'sunset-open-air-cinema-interstellar-hyderabad',
    title: 'Sunset Open-Air Cinema: Interstellar IMAX Cut',
    category: { slug: 'screening', name: 'Screening' },
    city: 'Hyderabad',
    neighborhood: 'Financial District',
    venue: 'OneGolf Rooftop Arena & Sky Lawn',
    address: 'Nanakramguda, Financial District, Hyderabad, Telangana 500032',
    dateTime: 'Today • 6:30 PM',
    isoDate: new Date().toISOString(),
    isRunningToday: true,
    duration: '3 hrs 15 mins',
    ageRestriction: '12+ Years',
    language: 'English, Telugu',
    startingPrice: 650,
    isFree: false,
    squadBookingEnabled: true,
    bookingStatus: 'available',
    featured: false,
    promoted: false,
    sampleAvailability: 'Filling Fast',
    interestedCount: 3100,
    tags: ['Open Air Cinema', 'Christopher Nolan', 'Sci-Fi', 'Rooftop', 'Under The Stars'],
    posterUrl: 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=800&q=80',
    bannerUrl: 'https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?auto=format&fit=crop&w=1600&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?auto=format&fit=crop&w=1200&q=80'
    ],
    description: 'Watch Christopher Nolan’s breathtaking masterpiece *Interstellar* under a blanket of stars from a breezy rooftop 20 floors above Hyderabad’s illuminated financial skyline. Equipped with individual silent disco wireless headphones for an ultra-immersive spatial audio experience.',
    highlights: [
      { title: 'Silent Disco Wireless Audio', description: 'Individual hi-fi wireless headphones with Hans Zimmer’s organ soundtrack crystal clear.', icon: 'Headphones' },
      { title: 'Bean Bags & Picnic Loungers', description: 'Cozy beanbags, cushions, and warm fleece blankets.', icon: 'Home' },
      { title: 'Gourmet Popcorn Bar', description: 'Caramel, truffle cheese, and peri-peri popcorn pop-ups.', icon: 'Popcorn' }
    ],
    performers: [
      {
        name: 'Christopher Nolan Special',
        role: 'Film Presentation',
        bio: 'High definition 4K projection featuring remastered audio score by Hans Zimmer.',
        image: 'https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?auto=format&fit=crop&w=400&q=80'
      }
    ],
    schedule: [
      { time: '06:30 PM', title: 'Gates Open & Rooftop Sundowner', description: 'Collect your silent disco headphones and enjoy sunset mocktails.' },
      { time: '07:15 PM', title: 'Movie Screening Begins', description: 'Part 1: Earth and the launch into the wormhole.' },
      { time: '08:45 PM', title: 'Intermission & Warm Food Delivery', description: 'Order artisan pizzas directly to your beanbag.' },
      { time: '09:05 PM', title: 'Part 2 & The Fifth Dimension', description: 'Tesseract sequence and emotional conclusion.' }
    ],
    venueFacilities: [
      { name: 'Complimentary Warm Blankets', icon: 'Check' },
      { name: 'Skyline View Deck', icon: 'Compass' },
      { name: 'Elevator & Basement Parking', icon: 'Car' }
    ],
    ticketTypes: [
      {
        id: 'tier-cinema-beanbag',
        name: 'Comfy Beanbag + Silent Headphones',
        price: 650,
        availableSeats: 25,
        maxPerOrder: 4,
        badge: 'Popular',
        description: 'Single bean bag lounger with silent headphones and popcorn voucher.',
        inclusions: ['Plush outdoor beanbag', 'Noise-isolating RF wireless headphones', 'Small popcorn tub']
      },
      {
        id: 'tier-cinema-cabana',
        name: 'VIP Couple Sky Cabana (2 Pax)',
        price: 1800,
        availableSeats: 6,
        maxPerOrder: 1,
        badge: 'Romantic',
        description: 'Private curtained daybed lounger for two with blankets and nachos.',
        inclusions: ['Daybed cabana for two', '2 sets of headphones', 'Artisanal nachos and two beverages']
      }
    ],
    faqs: [
      {
        question: 'What happens if it rains?',
        answer: 'The venue features an automated retractable weather roof that closes silently in case of drizzle without interrupting the movie.'
      }
    ]
  },
  {
    id: 'evt-hyd-12',
    slug: 'hyderabad-startup-demo-day-and-mixer',
    title: 'Hyderabad Tech Mixer: Open Source & AI Builders',
    category: { slug: 'meetups', name: 'Meetups & Tech' },
    city: 'Hyderabad',
    neighborhood: 'Hitec City',
    venue: 'T-Hub 2.0 Innovation Amphitheatre',
    address: 'Knowledge City, Raidurg, Hyderabad, Telangana 500081',
    dateTime: 'Saturday, Nov 21, 2026 • 4:00 PM',
    isoDate: '2026-11-21T16:00:00+05:30',
    duration: '4 hrs 00 mins',
    ageRestriction: 'All Tech Builders',
    language: 'English',
    startingPrice: 0,
    isFree: true,
    squadBookingEnabled: false,
    bookingStatus: 'available',
    featured: false,
    promoted: false,
    sampleAvailability: 'Limited Seats',
    interestedCount: 1680,
    tags: ['Tech Meetup', 'Free Entry', 'Open Source', 'T-Hub', 'Networking'],
    posterUrl: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=800&q=80',
    bannerUrl: 'https://images.unsplash.com/photo-1515187029135-18ee286d815b?auto=format&fit=crop&w=1600&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1515187029135-18ee286d815b?auto=format&fit=crop&w=1200&q=80'
    ],
    description: 'Join Hyderabad’s top engineers, founders, and open-source contributors inside the world’s largest innovation campus, T-Hub 2.0. Lightning talks on WebAssembly, local LLM agents on devices, developer tools, followed by pizza and high-energy networking.',
    highlights: [
      { title: 'T-Hub Innovation Tour', description: 'Explore the landmark 585,000 sq ft innovation incubator building.', icon: 'Building' },
      { title: '6 Lightning Demos', description: '5-minute live code demos of homegrown developer tools.', icon: 'Terminal' },
      { title: 'Free Entry & Pizza', description: 'Sponsored complimentary craft pizzas and cold brew drinks.', icon: 'Pizza' }
    ],
    performers: [
      {
        name: 'Varun Sharma',
        role: 'Staff Engineer & OSS Lead',
        bio: 'Core maintainer of open-source vector databases and agent runtime libraries.',
        image: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=400&q=80'
      }
    ],
    schedule: [
      { time: '04:00 PM', title: 'Check-in & Badge Networking', description: 'Grab badge stickers and coffee.' },
      { time: '04:45 PM', title: 'Lightning Product Demos (6x5 mins)', description: 'Quick technical demos from local builders.' },
      { time: '06:00 PM', title: 'Pizza Mixer & Unconference Circles', description: 'Open discussions on AI infra, frontend perf, and startup hiring.' }
    ],
    venueFacilities: [
      { name: 'Fast T-Hub Public Wi-Fi', icon: 'Wifi' },
      { name: 'Raidurg Metro Shuttle', icon: 'Navigation' }
    ],
    ticketTypes: [
      {
        id: 'tier-mixer-free',
        name: 'Community Free RSVP',
        price: 0,
        availableSeats: 45,
        maxPerOrder: 2,
        badge: 'Free Event',
        description: 'Complimentary pass for tech practitioners and enthusiasts.',
        inclusions: ['Access to all talks and T-Hub amphitheatre', 'Free pizza and refreshments', 'Networking directory access']
      }
    ],
    faqs: [
      {
        question: 'Is this event really free?',
        answer: 'Yes! Tendy & Trendy Tickets partners with developer communities to support free community meetups. Just RSVP your ticket to guarantee your seat.'
      }
    ]
  },
  {
    id: 'evt-hyd-13',
    slug: 'hyderabad-indie-short-film-gala',
    title: 'Hyderabad Indie Short Film Festival & Director Showcase',
    category: { slug: 'short-films', name: 'Short Films' },
    city: 'Hyderabad',
    neighborhood: 'Banjara Hills',
    venue: 'Lamakaan Cultural Space Amphitheatre',
    address: 'Off Road No. 1, Banjara Hills, Hyderabad, Telangana 500034',
    dateTime: 'Tomorrow • 5:30 PM',
    isoDate: new Date(Date.now() + 86400000).toISOString(),
    isRunningToday: false,
    duration: '3 hrs 45 mins',
    ageRestriction: '16+ Only',
    language: 'Telugu, Hindi, English',
    startingPrice: 350,
    isFree: false,
    squadBookingEnabled: false,
    bookingStatus: 'sold_out',
    sampleAvailability: 'Sold Out',
    featured: true,
    interestedCount: 2240,
    tags: ['Short Films', 'Indie Cinema', 'Director Q&A', 'Film Festival', 'Screening'],
    posterUrl: 'https://images.unsplash.com/photo-1485846234645-a62644f84728?auto=format&fit=crop&w=800&q=80',
    bannerUrl: 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=1600&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1485846234645-a62644f84728?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=1200&q=80'
    ],
    description: 'Celebrate the next wave of visionary cinema at the Hyderabad Indie Short Film Festival. Featuring 8 selected regional and international short films followed by an interactive panel and Q&A with rising independent filmmakers.',
    highlights: [
      { title: '8 Curated Short Films', description: 'Selected from over 400 festival submissions across documentary, sci-fi, and narrative fiction.', icon: 'Film' },
      { title: 'Director & Cast Q&A', description: 'Meet the creative crew behind award-winning shorts in an open amphitheatre session.', icon: 'Users' },
      { title: 'Filmmakers Networking Mixer', description: 'Connect with screenwriters, cinematographers, and film enthusiasts over Irani chai and samosas.', icon: 'Coffee' }
    ],
    performers: [
      {
        name: 'Prashant Varma & Panel',
        role: 'Festival Jury & Special Guest',
        bio: 'Leading new-wave director mentoring independent short filmmakers.',
        image: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80'
      }
    ],
    schedule: [
      { time: '05:30 PM', title: 'Registration & Festival Booklet Collection', description: 'Grab your festival lanyard and voting token.' },
      { time: '06:00 PM', title: 'Part 1: Regional Emerging Voices', description: 'Screening of 4 breakthrough regional short films (75 mins).' },
      { time: '07:20 PM', title: 'Break & Lamakaan Chai Gathering', description: 'Refreshments in the courtyard.' },
      { time: '07:45 PM', title: 'Part 2: International Shorts & Audience Choice Vote', description: 'Screening followed by live audience ballot voting.' },
      { time: '08:45 PM', title: 'Filmmaker Q&A and Awards Presentation', description: 'Interactive conversation with directors and jury.' }
    ],
    venueFacilities: [
      { name: 'Open Air Courtyard Seating', icon: 'Check' },
      { name: 'Cafeteria & Snacks', icon: 'Coffee' }
    ],
    ticketTypes: [
      {
        id: 'tier-shortfilm-pass',
        name: 'Festival Day Pass + Voting Token',
        price: 350,
        availableSeats: 40,
        maxPerOrder: 6,
        badge: 'General',
        description: 'Complete festival access including all screenings, festival booklet, and voting rights.',
        inclusions: ['Access to all 8 short film screenings', 'Audience choice voting ballot', 'Complimentary Irani chai token']
      },
      {
        id: 'tier-shortfilm-supporter',
        name: 'Patron Supporter Pass',
        price: 750,
        availableSeats: 12,
        maxPerOrder: 4,
        badge: 'VIP',
        description: 'Reserved front-row seating, signed festival catalog, and private mixer pass.',
        inclusions: ['Reserved front-row amphitheatre seat', 'Official festival booklet', 'Access to post-screening director dinner table']
      }
    ],
    faqs: [
      {
        question: 'Are English subtitles provided?',
        answer: 'Yes, all non-English short films feature clear English subtitles.'
      },
      {
        question: 'How do I cast my vote for the audience award?',
        answer: 'You will receive a voting QR token at check-in to submit your rating directly on Tendy & Trendy Tickets.'
      }
    ]
  }
];
