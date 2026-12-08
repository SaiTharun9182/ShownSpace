export const CATEGORIES = [
  {
    id: 'workshops',
    slug: 'workshops',
    name: 'Workshops',
    shortName: 'Workshops',
    icon: 'Sparkles',
    description: 'Hands-on skill building, creative arts, culinary, and technical masterclasses.',
    badgeColor: 'bg-amber-100 text-amber-800 border-amber-200'
  },
  {
    id: 'music-shows',
    slug: 'music-shows',
    name: 'Music Shows',
    shortName: 'Music',
    icon: 'Music',
    description: 'Live concerts, classical ragas, indie rock, EDM nights, and acoustic sets.',
    badgeColor: 'bg-rose-100 text-rose-800 border-rose-200'
  },
  {
    id: 'comedy-shows',
    slug: 'comedy-shows',
    name: 'Comedy Shows',
    shortName: 'Comedy',
    icon: 'Smile',
    description: 'Stand-up comedy specials, improv theatre, open mics, and roast nights.',
    badgeColor: 'bg-yellow-100 text-yellow-800 border-yellow-200'
  },
  {
    id: 'kids',
    slug: 'kids',
    name: 'Kids',
    shortName: 'Kids',
    icon: 'Baby',
    description: 'Fun family theatricals, science carnivals, puppet shows, and interactive storytelling.',
    badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-200'
  },
  {
    id: 'performances',
    slug: 'performances',
    name: 'Performances',
    shortName: 'Theatre & Stage',
    icon: 'Drama',
    description: 'Broadway musicals, classical dance recitals, dramatic theatrical adaptations.',
    badgeColor: 'bg-purple-100 text-purple-800 border-purple-200'
  },
  {
    id: 'meetups',
    slug: 'meetups',
    name: 'Meetups',
    shortName: 'Meetups',
    icon: 'Users',
    description: 'Tech hangouts, book club circles, startup founders mixers, and creator meetups.',
    badgeColor: 'bg-blue-100 text-blue-800 border-blue-200'
  },
  {
    id: 'conferences',
    slug: 'conferences',
    name: 'Conferences',
    shortName: 'Conferences',
    icon: 'Briefcase',
    description: 'Industry summits, AI symposiums, design conclaves, and business leadership summits.',
    badgeColor: 'bg-indigo-100 text-indigo-800 border-indigo-200'
  },
  {
    id: 'exhibitions',
    slug: 'exhibitions',
    name: 'Exhibitions',
    shortName: 'Exhibitions',
    icon: 'Palette',
    description: 'Contemporary art galleries, architectural showcases, photography expos, and craft fairs.',
    badgeColor: 'bg-teal-100 text-teal-800 border-teal-200'
  },
  {
    id: 'parties',
    slug: 'parties',
    name: 'Parties',
    shortName: 'Parties & Nightlife',
    icon: 'PartyPopper',
    description: 'Rooftop sundowners, club nights, Bollywood DJ bashes, and festival celebrations.',
    badgeColor: 'bg-fuchsia-100 text-fuchsia-800 border-fuchsia-200'
  },
  {
    id: 'screening',
    slug: 'screening',
    name: 'Screening',
    shortName: 'Screenings',
    icon: 'Film',
    description: 'Open-air cinema under the stars, anime film fests, and classic retro screenings.',
    badgeColor: 'bg-sky-100 text-sky-800 border-sky-200'
  },
  {
    id: 'spirituality',
    slug: 'spirituality',
    name: 'Spirituality',
    shortName: 'Spirituality',
    icon: 'Compass',
    description: 'Mindfulness retreats, yoga immersions, sound healing baths, and philosophical discourses.',
    badgeColor: 'bg-orange-100 text-orange-800 border-orange-200'
  },
  {
    id: 'talks',
    slug: 'talks',
    name: 'Talks',
    shortName: 'Talks',
    icon: 'Mic',
    description: 'Inspirational keynote addresses, author discussions, debates, and fireside talks.',
    badgeColor: 'bg-cyan-100 text-cyan-800 border-cyan-200'
  },
  {
    id: 'festivals',
    slug: 'festivals',
    name: 'Festivals',
    shortName: 'Festivals',
    icon: 'Flame',
    description: 'Multi-day music & cultural carnivals, street food festivals, and flea bazaars.',
    badgeColor: 'bg-pink-100 text-pink-800 border-pink-200'
  },
  {
    id: 'short-films',
    slug: 'short-films',
    name: 'Short Films',
    shortName: 'Short Films',
    icon: 'Film',
    description: 'Independent short film festivals, student cinema, director showcases, and indie screenings.',
    badgeColor: 'bg-violet-100 text-violet-800 border-violet-200'
  }
];

// Slugs of categories completely removed from visible discovery in "Experience in Hyderabad"
// (Meetings, Conferences, Screenings, Talks, Spirituality, Short Films, Meetups, Theatre & Stage)
export const REMOVED_CATEGORY_SLUGS = [
  'meetups',
  'conferences',
  'screening',
  'talks',
  'spirituality',
  'short-films',
  'performances'
];

// Active visible categories for Hyderabad discovery & filters
export const DISCOVERY_CATEGORIES = CATEGORIES.filter(
  (c) => !REMOVED_CATEGORY_SLUGS.includes(c.slug)
);
