package com.payment.gateway.service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.*;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.payment.gateway.entity.*;
import com.payment.gateway.repository.*;

@Component
public class NightlifeDataInitializer implements CommandLineRunner {

    private static final Logger logger = LoggerFactory.getLogger(NightlifeDataInitializer.class);

    private final NightlifeVenueRepository venueRepository;
    private final ArtistRepository artistRepository;
    private final ArtistAliasRepository artistAliasRepository;
    private final NightlifeEventRepository eventRepository;
    private final EventPerformanceRepository performanceRepository;
    private final NightlifeTicketTierRepository ticketTierRepository;
    private final NightlifeTableCategoryRepository tableCategoryRepository;
    private final NightlifeEngagementEventRepository engagementRepository;
    private final BookingOrderRepository bookingOrderRepository;
    private final PaymentRepository paymentRepository;
    private final PassCheckInLogRepository checkInLogRepository;
    private final NightlifeReviewRepository reviewRepository;
    private final NightlifeReviewService reviewService;
    private final VenueStaffAssignmentRepository staffAssignmentRepository;
    private final SponsoredListingRepository sponsoredListingRepository;
    private final ObjectMapper objectMapper;

    public NightlifeDataInitializer(
            NightlifeVenueRepository venueRepository,
            ArtistRepository artistRepository,
            ArtistAliasRepository artistAliasRepository,
            NightlifeEventRepository eventRepository,
            EventPerformanceRepository performanceRepository,
            NightlifeTicketTierRepository ticketTierRepository,
            NightlifeTableCategoryRepository tableCategoryRepository,
            NightlifeEngagementEventRepository engagementRepository,
            BookingOrderRepository bookingOrderRepository,
            PaymentRepository paymentRepository,
            PassCheckInLogRepository checkInLogRepository,
            NightlifeReviewRepository reviewRepository,
            NightlifeReviewService reviewService,
            VenueStaffAssignmentRepository staffAssignmentRepository,
            SponsoredListingRepository sponsoredListingRepository,
            ObjectMapper objectMapper) {
        this.venueRepository = venueRepository;
        this.artistRepository = artistRepository;
        this.artistAliasRepository = artistAliasRepository;
        this.eventRepository = eventRepository;
        this.performanceRepository = performanceRepository;
        this.ticketTierRepository = ticketTierRepository;
        this.tableCategoryRepository = tableCategoryRepository;
        this.engagementRepository = engagementRepository;
        this.bookingOrderRepository = bookingOrderRepository;
        this.paymentRepository = paymentRepository;
        this.checkInLogRepository = checkInLogRepository;
        this.reviewRepository = reviewRepository;
        this.reviewService = reviewService;
        this.staffAssignmentRepository = staffAssignmentRepository;
        this.sponsoredListingRepository = sponsoredListingRepository;
        this.objectMapper = objectMapper;
    }

    @Override
    @Transactional(transactionManager = "eventsTransactionManager")
    public void run(String... args) {
        if (venueRepository.count() > 0) {
            logger.info("Nightlife relational catalog already initialized ({} venues).", venueRepository.count());
            ensureOperationalDefaults();
            return;
        }

        try {
            seedNightlifeCatalog();
            ensureOperationalDefaults();
            logger.info("Successfully seeded Parties & Nightlife relational catalog.");
        } catch (Exception ex) {
            logger.error("Failed to seed Parties & Nightlife catalog: {}", ex.getMessage(), ex);
        }
    }

    private void ensureOperationalDefaults() {
        LocalDateTime now = LocalDateTime.now();
        for (NightlifeVenue v : venueRepository.findAll()) {
            boolean dirty = false;
            if (v.getOwnerMobile() == null || v.getOwnerMobile().isBlank()) {
                v.setOwnerMobile("8000000001");
                dirty = true;
            }
            if (v.getApprovalStatus() == null || v.getApprovalStatus().isBlank()) {
                v.setApprovalStatus("APPROVED");
                v.setLastApprovedAt(now);
                dirty = true;
            }
            if (dirty) {
                venueRepository.save(v);
            }
        }

        if (staffAssignmentRepository.findByStaffMobileAndActiveTrue("9000000001").isEmpty()) {
            for (String vId : List.of("nl-ven-skyline", "nl-ven-pulse", "nl-ven-velvet")) {
                if (venueRepository.existsById(vId)) {
                    VenueStaffAssignment assign = new VenueStaffAssignment();
                    assign.setVenueId(vId);
                    assign.setStaffMobile("9000000001");
                    assign.setStaffName("Rohan Gate Staff");
                    assign.setAssignedBy("8000000001");
                    assign.setActive(true);
                    staffAssignmentRepository.save(assign);
                }
            }
        }

        if (sponsoredListingRepository.count() == 0) {
            venueRepository.findById("nl-ven-skyline").ifPresent(sky -> {
                SponsoredListing s1 = new SponsoredListing();
                s1.setId("nl-spon-skyline");
                s1.setVenueId(sky.getId());
                s1.setEventId("nl-evt-sky-tonight");
                s1.setPlacement("RAIL_LEFT");
                s1.setHeadline("Skyline Rooftop • Live DJ Nova");
                s1.setSubtitle("Open-air cabanas & VIP sky deck passes starting INR 499");
                s1.setBadgeText("Sponsored • Verified Partner");
                s1.setCtaText("View Rooftop Venue");
                s1.setTargetUrl("/events/venues/" + sky.getSlug());
                s1.setImageUrl(sky.getCoverImageUrl());
                s1.setStartAt(now.minusDays(1));
                s1.setEndAt(now.plusDays(30));
                s1.setActive(true);
                s1.setPriority(20);
                s1.setCreatedBy("9999999999");
                sponsoredListingRepository.save(s1);
                sky.setSponsored(true);
                venueRepository.save(sky);
            });
            venueRepository.findById("nl-ven-pulse").ifPresent(pulse -> {
                SponsoredListing s2 = new SponsoredListing();
                s2.setId("nl-spon-pulse");
                s2.setVenueId(pulse.getId());
                s2.setEventId("nl-evt-pulse-tonight");
                s2.setPlacement("RAIL_LEFT");
                s2.setHeadline("Pulse Nightclub • Neon Beats");
                s2.setSubtitle("Jubilee Hills kinetic floor & VIP booths open tonight");
                s2.setBadgeText("Sponsored • Verified Club");
                s2.setCtaText("Book Club Passes");
                s2.setTargetUrl("/events/venues/" + pulse.getSlug());
                s2.setImageUrl(pulse.getCoverImageUrl());
                s2.setStartAt(now.minusDays(1));
                s2.setEndAt(now.plusDays(30));
                s2.setActive(true);
                s2.setPriority(15);
                s2.setCreatedBy("9999999999");
                sponsoredListingRepository.save(s2);
                pulse.setSponsored(true);
                venueRepository.save(pulse);
            });
        }
    }

    private void seedNightlifeCatalog() throws Exception {
        LocalDate today = LocalDate.now();

        // 1. Artists & Aliases
        createArtist("art-dj-nova", "DJ Nova", "DJ", List.of("Open-format DJ", "House", "Commercial"),
                "Hyderabad's resident open-format DJ blending progressive house, commercial hits, and Afro-house grooves.",
                "https://images.unsplash.com/photo-1516280440614-37939bbacd81?auto=format&fit=crop&w=400&q=80",
                "Hyderabad", true, List.of("Nova", "DJ Novaa", "Arjun Nova"));

        createArtist("art-kaira", "Kaira & The Neon Quartet", "BAND", List.of("Live Acoustic", "Indie Pop", "Jazz Fusion"),
                "Five-piece live acoustic and neo-soul band known for rooftop twilight sessions.",
                "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=400&q=80",
                "Hyderabad", true, List.of("Kaira", "Neon Quartet", "Kaira Band"));

        createArtist("art-rhea", "DJ Rhea Pulse", "DJ", List.of("Techno", "Melodic Techno", "Deep House"),
                "Underground melodic techno producer and high-energy nightclub headliner.",
                "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80",
                "Bengaluru", true, List.of("Rhea", "Rhea Pulse", "DJ Riya Pulse"));

        createArtist("art-kabir", "Kabir Mehra Live", "SINGER", List.of("Bollywood", "Sufi Fusion", "Acoustic"),
                "Soulful vocalist performing unplugged retro and contemporary Bollywood sets.",
                "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80",
                "Mumbai", true, List.of("Kabir", "Kabeer Mehra", "Kabir Live"));

        createArtist("art-zephyr", "DJ Zephyr", "DJ", List.of("EDM", "Hip-Hop", "Open-format DJ"),
                "Multi-genre festival and club DJ specializing in seamless hip-hop to electronic transitions.",
                "https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?auto=format&fit=crop&w=400&q=80",
                "Goa", true, List.of("Zephyr", "DJ Zeph", "Zefyr"));

        // 2. Venues
        NightlifeVenue skyline = createVenue(
                "nl-ven-skyline", "skyline-rooftop-lounge-banjara", "Skyline Rooftop Lounge",
                "PUB", "ROOFTOP",
                "Panoramic 12th-floor rooftop pub & sky deck in Banjara Hills featuring open-air cabanas, kinetic lighting, curated dining, and live DJ consoles.",
                "Hyderabad", "Banjara Hills", "Level 12, Road No. 12, Banjara Hills, Hyderabad 500034",
                17.4156, 78.4347, "17:30", "01:30", "PREMIUM", new BigDecimal("499"),
                "21+ Only", false, "Smart Casual • Closed footwear required for evening sessions",
                "Valid government photo ID required at entry gate for age verification. Management reserves right of admission.",
                "Table holds are maintained for 20 minutes past reserved slot. Minimum spend is settled at the venue against dining and hospitality.",
                "100% refund up to 24 hours before event start; 50% refund up to 6 hours before doors open. Non-refundable within 6 hours.",
                "+91-40-6612-8800", "concierge@skylinelounge.demo", "@skylinerootop.hyd",
                true, true, false,
                "https://images.unsplash.com/photo-1514933651103-005eec06c04b?auto=format&fit=crop&w=1000&q=80",
                "https://images.unsplash.com/photo-1566417713940-fe7c737a9ef2?auto=format&fit=crop&w=1600&q=80",
                List.of("Valet Parking", "Rooftop Seating", "VIP Cabanas", "Outdoor Terrace", "Live DJ Booth", "Security & CCTV"),
                List.of("Elevator to Rooftop", "Step-Free Entrance", "Accessible Restroom"),
                List.of("Rooftop", "Live DJ", "Open-Air", "Skyline View")
        );

        NightlifeVenue pulse = createVenue(
                "nl-ven-pulse", "pulse-nightclub-jubilee-hills", "Pulse Nightclub",
                "NIGHTCLUB", "INDOOR",
                "High-voltage indoor nightclub in Jubilee Hills engineered with L-Acoustics sound, kinetic LED ceiling rigs, and sunken VIP dancefloor booths.",
                "Hyderabad", "Jubilee Hills", "Plot 44, Road No. 36, Jubilee Hills, Hyderabad 500033",
                17.4319, 78.4073, "20:00", "02:30", "PREMIUM", new BigDecimal("699"),
                "21+ Only", false, "Club Chic • No shorts, flip-flops, or athletic wear",
                "21+ entry with original photo ID. Entry cutoff applies strictly after 11:30 PM on weekends.",
                "VIP booths require minimum guest arrival together before cutoff time.",
                "100% refund up to 24 hours before event start; 50% refund up to 6 hours before doors open.",
                "+91-40-6644-2200", "vip@pulsenightclub.demo", "@pulsenightclub.hyd",
                true, true, false,
                "https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?auto=format&fit=crop&w=1000&q=80",
                "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=1600&q=80",
                List.of("Valet Parking", "Dance Floor", "VIP Booths", "Coat Check", "Laser Production"),
                List.of("Step-Free Main Floor", "Accessible Restroom"),
                List.of("Nightclub", "Dance Floor", "VIP Area", "Techno & EDM")
        );

        NightlifeVenue velvet = createVenue(
                "nl-ven-velvet", "the-velvet-lounge-madhapur", "The Velvet Lounge",
                "LOUNGE", "INDOOR_OUTDOOR",
                "Warm mahogany & acoustic courtyard lounge in Madhapur offering live vocalists, jazz quartets, gourmet dining, and early-evening family-friendly seating.",
                "Hyderabad", "Madhapur", "Hitech City Main Rd, Madhapur, Hyderabad 500081",
                17.4486, 78.3908, "16:00", "00:30", "MID", new BigDecimal("599"),
                "All Ages before 8:30 PM; 21+ after 9:00 PM", true, "Smart Casual",
                "Family-friendly acoustic dining before 8:30 PM (venue-confirmed). Late-evening lounge sessions are 21+.",
                "Reserved tables held for 15 minutes; minimum spend applies toward food and hospitality.",
                "100% refund up to 24 hours before event start; 50% refund up to 6 hours before doors open.",
                "+91-40-6677-1122", "hello@velvetlounge.demo", "@thevelvetlounge.hyd",
                true, false, false,
                "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=1000&q=80",
                "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1600&q=80",
                List.of("Valet Parking", "Garden Courtyard", "Live Stage", "Private Dining", "Wi-Fi"),
                List.of("Step-Free Entrance", "Accessible Restroom", "Seated VIP Zones"),
                List.of("Lounge", "Live Music", "Fine Dining", "Acoustic")
        );

        NightlifeVenue forge = createVenue(
                "nl-ven-forge", "forge-brewery-terrace-gachibowli", "Forge Taproom & Terrace",
                "BREWERY", "TERRACE",
                "Industrial-chic terrace brewery & kitchen in Gachibowli with open-air wood-fired dining, karaoke nights, and weekend open-format DJ decks.",
                "Hyderabad", "Gachibowli", "Financial District Blvd, Gachibowli, Hyderabad 500032",
                17.4402, 78.3601, "17:00", "01:00", "MID", new BigDecimal("399"),
                "18+ Only (21+ for late night floor)", false, "Casual Chic",
                "Original ID required at reception. Group & birthday tables welcome with advance reservation.",
                "Terrace reservations transfer indoors automatically in case of rain.",
                "100% refund up to 24 hours before event start; 50% refund up to 6 hours before doors open.",
                "+91-40-6688-3344", "events@forgeterrace.demo", "@forgeterrace.hyd",
                true, false, false,
                "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1000&q=80",
                "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1600&q=80",
                List.of("Valet Parking", "Terrace Deck", "Karaoke Lounge", "Big Screens"),
                List.of("Elevator Access", "Accessible Restroom"),
                List.of("Brewery", "Terrace", "Karaoke", "Group Friendly")
        );

        NightlifeVenue pavilion = createVenue(
                "nl-ven-pavilion", "deccan-private-garden-pavilion", "Deccan Garden & Private Pavilion",
                "PRIVATE_EVENT_VENUE", "GARDEN",
                "Lush poolside & botanical garden event pavilion in Jubilee Hills tailored for themed celebrations, milestone birthdays, and corporate mixers.",
                "Hyderabad", "Jubilee Hills", "KBR Park Perimeter Rd, Jubilee Hills, Hyderabad 500033",
                17.4239, 78.4198, "18:00", "01:00", "LUXURY", new BigDecimal("999"),
                "21+ Only for public parties; All Ages for private buyouts", false, "Festive Smart Casual",
                "Guest list verification at main gate. Priority valet lane for VIP & Celebration pass holders.",
                "Private table & poolside cabana deposits apply toward total hospitality package.",
                "100% refund up to 24 hours before event start; 50% refund up to 6 hours before doors open.",
                "+91-40-6699-5500", "bookings@deccanpavilion.demo", "@deccanpavilion",
                true, true, false,
                "https://images.unsplash.com/photo-1519671482749-fd09be7ccebf?auto=format&fit=crop&w=1000&q=80",
                "https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?auto=format&fit=crop&w=1600&q=80",
                List.of("Poolside Cabanas", "Valet Parking", "Private Celebration Lawn", "Dedicated Host Team"),
                List.of("Step-Free Garden Path", "Accessible Restroom", "Seated VIP Zones"),
                List.of("Poolside", "Themed Party", "Celebrations", "Private Venue")
        );

        NightlifeVenue loft38 = createVenue(
                "nl-ven-loft38", "loft-indiranagar-live-club", "Loft 38 Live Lounge",
                "NIGHTCLUB", "INDOOR",
                "Iconic Indiranagar live music & electronic club with towering acoustic timber arches and multi-level VIP balconies.",
                "Bengaluru", "Indiranagar", "100 Feet Rd, Indiranagar, Bengaluru 560038",
                12.9719, 77.6412, "19:30", "01:00", "PREMIUM", new BigDecimal("799"),
                "21+ Only", false, "Smart Casual",
                "Valid photo ID mandatory. Couple & group passes admit together before cutoff.",
                "Balcony VIP tables include dedicated host service.",
                "100% refund up to 24 hours before event start.",
                "+91-80-4933-7555", "hello@loft38.demo", "@loft38blr",
                true, true, false,
                "https://images.unsplash.com/photo-1545128485-c400e7702796?auto=format&fit=crop&w=1000&q=80",
                "https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?auto=format&fit=crop&w=1600&q=80",
                List.of("Valet Parking", "VIP Balcony", "Live Stage", "Dance Floor"),
                List.of("Step-Free Ground Floor", "Accessible Restroom"),
                List.of("Nightclub", "Techno", "Live Music", "VIP Balcony")
        );

        NightlifeVenue bayfront = createVenue(
                "nl-ven-bayfront", "bayfront-waterfront-deck-bandra", "Bayfront Waterfront Deck",
                "LOUNGE", "WATERFRONT",
                "Sea-breeze waterfront lounge on Bandra Promenade with sunset open-format DJ sets and acoustic evenings.",
                "Mumbai", "Bandra West", "Carter Road Promenade, Bandra West, Mumbai 400050",
                19.0657, 72.8235, "17:00", "01:30", "LUXURY", new BigDecimal("999"),
                "21+ Only", false, "Coastal Chic",
                "Photo ID required at waterfront promenade entrance.",
                "Sea-deck tables require arrival within 20 minutes of reservation slot.",
                "100% refund up to 24 hours before event start.",
                "+91-22-6611-4400", "concierge@bayfront.demo", "@bayfrontmumbai",
                true, true, false,
                "https://images.unsplash.com/photo-1578736641330-3155e606cd40?auto=format&fit=crop&w=1000&q=80",
                "https://images.unsplash.com/photo-1514933651103-005eec06c04b?auto=format&fit=crop&w=1600&q=80",
                List.of("Waterfront Deck", "Valet Parking", "Open-Air Seating", "VIP Lounge"),
                List.of("Step-Free Promenade Access", "Accessible Restroom"),
                List.of("Waterfront", "Open-Air", "Sunset DJ", "Couples")
        );

        // 3. Events, Performances, Ticket Tiers, Table Categories
        // Event 1: Today at Skyline Rooftop Lounge (DJ Night, Open-format DJ + Rooftop)
        NightlifeEvent evSkyTonight = createEvent(
                "nl-evt-sky-tonight", "skyline-dj-night-nova-tonight", skyline.getId(),
                "DJ Night ft. DJ Nova — Rooftop Open-Format Session",
                "Experience Hyderabad's premier rooftop open-format DJ night under the stars with DJ Nova spinning house, commercial anthems, and progressive drops.",
                "DJ_NIGHT", "ROOFTOP",
                List.of("SOLO", "COUPLES", "FRIENDS", "BIRTHDAYS"),
                List.of("Open-format DJ", "House", "Commercial"),
                today, LocalTime.of(20, 0), LocalTime.of(23, 59), LocalTime.of(22, 30), "UPCOMING",
                "21+ Only", "Original photo ID mandatory. Entry closes at 10:30 PM for general passes.",
                skyline.getCoverImageUrl(), skyline.getBannerImageUrl(), true
        );
        createPerf(evSkyTonight.getId(), "art-dj-nova", "Skyline Main Deck", "Warm-up & Open-Format Build",
                LocalDateTime.of(today, LocalTime.of(20, 15)), LocalDateTime.of(today, LocalTime.of(22, 0)), false, 1);
        createPerf(evSkyTonight.getId(), "art-dj-nova", "Skyline Main Deck", "Headliner Open-Format Rooftop Set",
                LocalDateTime.of(today, LocalTime.of(22, 0)), LocalDateTime.of(today.plusDays(1), LocalTime.of(1, 0)), true, 2);

        createTier(evSkyTonight.getId(), "nl-tier-sky-single", "Single Entry Pass", "SINGLE_ENTRY",
                "Guaranteed single-person admission to Skyline Main Rooftop Deck.", new BigDecimal("499"), 1, 1, 6, 120, 88,
                List.of("Entry to Main Rooftop Deck", "Welcome refreshment coupon", "Access to Open-Air Photo Booth"),
                "Valid for 1 guest (21+). Entry before 10:30 PM.", "21+ Only", "Popular");
        createTier(evSkyTonight.getId(), "nl-tier-sky-couple", "Couple Pass (Admits 2)", "COUPLE_PASS",
                "Priority couple entry for 2 guests with access to the terrace lounge.", new BigDecimal("899"), 2, 1, 4, 80, 54,
                List.of("Entry for 2 guests", "Priority Fast-Track Lane", "1x Complimentary appetizer platter voucher"),
                "Both guests must arrive together before 10:30 PM.", "21+ Only", "Best Value");
        createTier(evSkyTonight.getId(), "nl-tier-sky-silver", "Silver Group Pass (4 Guests)", "SILVER_PACKAGE",
                "Curated 4-guest group admission with reserved standing high-top near the DJ deck.", new BigDecimal("2499"), 4, 1, 3, 25, 19,
                List.of("Entry for 4 guests", "Reserved standing cocktail table", "Priority entry lane"),
                "Group arrival recommended together.", "21+ Only", "Silver Tier");
        createTier(evSkyTonight.getId(), "nl-tier-sky-gold", "Gold VIP Experience (2 Guests)", "GOLD_PACKAGE",
                "Elevated VIP sky deck access with lounge seating credits and dedicated host.", new BigDecimal("3999"), 2, 1, 3, 20, 14,
                List.of("VIP Sky Deck access for 2", "Dedicated VIP host & valet voucher", "₹2,000 dining credit included"),
                "21+ Only. Priority seating guaranteed until 11:00 PM.", "21+ Only", "Gold VIP");

        createTable(evSkyTonight.getId(), skyline.getId(), "nl-tbl-sky-cabana", "Skyline Rooftop Cabana", "Rooftop Edge",
                4, 8, new BigDecimal("1500"), new BigDecimal("6000"), 4,
                List.of("Reserved open-air skyline cabana (up to 8 guests)", "Includes 4 priority entry passes", "Dedicated hospitality server"),
                "₹1,500 reservation fee paid online; ₹6,000 minimum spend payable at venue against dining & refreshments.", 8, 5);
        createTable(evSkyTonight.getId(), skyline.getId(), "nl-tbl-sky-vip", "VIP DJ Console Table", "Near DJ Booth",
                2, 5, new BigDecimal("1000"), new BigDecimal("4000"), 2,
                List.of("Reserved sofa booth next to DJ console", "Includes 2 VIP entry passes", "Fast-track entry lane"),
                "₹1,000 reservation fee online; ₹4,000 minimum spend payable at venue.", 10, 7);

        // Event 2: Tomorrow at Skyline Rooftop Lounge (Open-Air Sunset Acoustic)
        NightlifeEvent evSkyTomorrow = createEvent(
                "nl-evt-sky-tomorrow", "skyline-sunset-acoustic-tomorrow", skyline.getId(),
                "Sunset Acoustic & Indie Grooves ft. Kaira",
                "Open-air rooftop twilight concert with Kaira & The Neon Quartet followed by chill tropical house.",
                "LIVE_MUSIC", "ROOFTOP",
                List.of("SOLO", "COUPLES", "FRIENDS", "WORK_GATHERINGS"),
                List.of("Live Acoustic", "Indie Pop", "Chill House"),
                today.plusDays(1), LocalTime.of(18, 30), LocalTime.of(23, 30), LocalTime.of(21, 30), "UPCOMING",
                "21+ Only", "Doors open 6:30 PM. Live band performs 7:30 PM – 9:30 PM.",
                "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=1000&q=80",
                skyline.getBannerImageUrl(), false
        );
        createPerf(evSkyTomorrow.getId(), "art-kaira", "Skyline Sunset Deck", "Live Acoustic Quartet Set",
                LocalDateTime.of(today.plusDays(1), LocalTime.of(19, 30)), LocalDateTime.of(today.plusDays(1), LocalTime.of(21, 30)), true, 1);
        createTier(evSkyTomorrow.getId(), "nl-tier-sky2-ga", "General Entry", "GENERAL_ENTRY",
                "Standard rooftop entry for Sunset Acoustic.", new BigDecimal("599"), 1, 1, 6, 100, 82,
                List.of("Rooftop access", "Live band viewing area"), "Entry before 9:30 PM.", "21+ Only", null);
        createTable(evSkyTomorrow.getId(), skyline.getId(), "nl-tbl-sky2-terrace", "Terrace Lounge Table", "Sunset Deck",
                2, 6, new BigDecimal("999"), new BigDecimal("3500"), 2,
                List.of("Seated terrace table for 2–6", "Includes 2 entry passes"), "Minimum spend ₹3,500 payable at venue.", 8, 6);

        // Event 3: Tonight at Pulse Nightclub (Neon Beats Party)
        NightlifeEvent evPulseTonight = createEvent(
                "nl-evt-pulse-tonight", "pulse-neon-beats-party-tonight", pulse.getId(),
                "Neon Beats Party ft. DJ Rhea Pulse",
                "High-energy indoor melodic techno and commercial club takeover with kinetic light arrays and DJ Rhea Pulse.",
                "DJ_NIGHT", "INDOOR",
                List.of("FRIENDS", "COUPLES", "SOLO", "BIRTHDAYS"),
                List.of("Techno", "Melodic Techno", "EDM"),
                today, LocalTime.of(21, 0), LocalTime.of(23, 59), LocalTime.of(23, 30), "UPCOMING",
                "21+ Only", "Strict club dress code. No re-entry after midnight.",
                pulse.getCoverImageUrl(), pulse.getBannerImageUrl(), true
        );
        createPerf(evPulseTonight.getId(), "art-rhea", "Main Kinetic Floor", "Opening Bass & Tech House",
                LocalDateTime.of(today, LocalTime.of(21, 15)), LocalDateTime.of(today, LocalTime.of(22, 45)), false, 1);
        createPerf(evPulseTonight.getId(), "art-rhea", "Main Kinetic Floor", "DJ Rhea Pulse Headliner Set",
                LocalDateTime.of(today, LocalTime.of(22, 45)), LocalDateTime.of(today.plusDays(1), LocalTime.of(2, 0)), true, 2);

        createTier(evPulseTonight.getId(), "nl-tier-pulse-ga", "Club Floor Single Entry", "SINGLE_ENTRY",
                "General dancefloor entry at Pulse Nightclub.", new BigDecimal("699"), 1, 1, 6, 180, 124,
                List.of("Dancefloor access", "Coat check discount"), "21+ ID check required.", "21+ Only", "Filling Fast");
        createTier(evPulseTonight.getId(), "nl-tier-pulse-couple", "Couple VIP Pass", "COUPLE_PASS",
                "Couple fast-track admission with VIP mezzanine access.", new BigDecimal("1299"), 2, 1, 4, 60, 38,
                List.of("Admission for 2", "VIP Mezzanine viewing access", "Priority Entry Lane"), "21+ Only.", "21+ Only", "Couple Special");
        createTier(evPulseTonight.getId(), "nl-tier-pulse-celeb", "Birthday Celebration Pack (6 Guests)", "CELEBRATION_PACKAGE",
                "Group celebration entry for 6 with custom cake celebration setup and VIP zone.", new BigDecimal("4999"), 6, 1, 2, 12, 9,
                List.of("Admission for 6 guests", "Custom celebration cake & sparkler table presentation", "Dedicated party host"),
                "Inform celebration name in special requests.", "21+ Only", "Celebration");

        createTable(evPulseTonight.getId(), pulse.getId(), "nl-tbl-pulse-booth", "VIP Dancefloor Booth", "Sunken VIP Deck",
                4, 8, new BigDecimal("2000"), new BigDecimal("8000"), 4,
                List.of("Plush sunken leather booth", "Includes 4 VIP passes", "Dedicated bottle-free hospitality & dining butler"),
                "₹2,000 reservation fee online; ₹8,000 minimum spend payable at venue.", 6, 4);

        // Event 4: Weekend at The Velvet Lounge (Family-friendly early acoustic evening!)
        NightlifeEvent evVelvetWeekend = createEvent(
                "nl-evt-velvet-acoustic", "velvet-acoustic-evening-kabir", velvet.getId(),
                "Acoustic Evening ft. Kabir Mehra Live",
                "Soulful unplugged Bollywood & Sufi acoustic evening in our indoor-outdoor garden courtyard.",
                "LIVE_MUSIC", "INDOOR_OUTDOOR",
                List.of("COUPLES", "SOLO", "FRIENDS", "WORK_GATHERINGS", "FAMILY_FRIENDLY"),
                List.of("Bollywood", "Sufi Fusion", "Acoustic"),
                today.plusDays(2), LocalTime.of(19, 0), LocalTime.of(23, 0), LocalTime.of(21, 0), "UPCOMING",
                "All Ages before 8:30 PM; 21+ after 9:00 PM", "Family-friendly dining seating confirmed for the 7:00 PM acoustic set.",
                velvet.getCoverImageUrl(), velvet.getBannerImageUrl(), false
        );
        createPerf(evVelvetWeekend.getId(), "art-kabir", "Courtyard Stage", "Unplugged Bollywood & Sufi Set",
                LocalDateTime.of(today.plusDays(2), LocalTime.of(19, 30)), LocalDateTime.of(today.plusDays(2), LocalTime.of(22, 0)), true, 1);
        createTier(evVelvetWeekend.getId(), "nl-tier-vel-ga", "Acoustic Lounge Entry", "GENERAL_ENTRY",
                "Seated courtyard entry for Kabir Mehra Live.", new BigDecimal("599"), 1, 1, 6, 90, 62,
                List.of("Courtyard stage seating", "1x Signature mocktail or artisan coffee"), "Family-friendly seating until 8:30 PM.", "All Ages (Early)", "Popular");
        createTable(evVelvetWeekend.getId(), velvet.getId(), "nl-tbl-vel-dining", "Velvet Courtyard Dining Table", "Garden Courtyard",
                2, 6, new BigDecimal("799"), new BigDecimal("2500"), 2,
                List.of("Front-row stage table", "Includes 2 entry passes", "Table-side gourmet dining service"),
                "₹799 reservation fee online; ₹2,500 minimum spend at venue.", 10, 8);

        // Event 5: Forge Taproom & Terrace (Karaoke + Open-air DJ)
        NightlifeEvent evForge = createEvent(
                "nl-evt-forge-karaoke", "forge-terrace-karaoke-dj-bash", forge.getId(),
                "Terrace Karaoke & Open-Format DJ Bash",
                "Sing your heart out at Forge Karaoke Lounge before DJ Nova takes over the open-air terrace decks.",
                "KARAOKE", "TERRACE",
                List.of("FRIENDS", "WORK_GATHERINGS", "BIRTHDAYS"),
                List.of("Open-format DJ", "Pop", "Bollywood"),
                today.plusDays(1), LocalTime.of(19, 30), LocalTime.of(23, 59), LocalTime.of(22, 0), "UPCOMING",
                "18+ Only", "Karaoke signups close at 9:15 PM.",
                forge.getCoverImageUrl(), forge.getBannerImageUrl(), false
        );
        createPerf(evForge.getId(), "art-dj-nova", "Forge Open Terrace", "After-Karaoke Open-Format DJ Set",
                LocalDateTime.of(today.plusDays(1), LocalTime.of(21, 30)), LocalDateTime.of(today.plusDays(2), LocalTime.of(0, 30)), true, 1);
        createTier(evForge.getId(), "nl-tier-forge-ga", "Single Entry + Karaoke Access", "SINGLE_ENTRY",
                "Full access to karaoke mic signups and terrace DJ floor.", new BigDecimal("399"), 1, 1, 8, 120, 95,
                List.of("Terrace access", "Karaoke song queue access"), "18+ with valid ID.", "18+ Only", null);
        createTier(evForge.getId(), "nl-tier-forge-grp", "Squad Pass (4 Friends)", "GROUP_PASS",
                "Group pass for 4 friends with priority karaoke slot.", new BigDecimal("1399"), 4, 1, 3, 20, 15,
                List.of("Entry for 4 guests", "1x Priority Karaoke Slot", "₹500 snack platter credit"), "Arrive by 9:00 PM.", "18+ Only", "Squad Deal");
        createTable(evForge.getId(), forge.getId(), "nl-tbl-forge-terrace", "Open-Air Terrace High-Top", "Terrace Deck",
                4, 6, new BigDecimal("600"), new BigDecimal("2500"), 4,
                List.of("Reserved terrace table for 4–6", "Includes 4 entry passes"), "₹600 booking fee; ₹2,500 minimum spend at venue.", 8, 7);

        // Event 6: Deccan Garden Pavilion (Themed Masquerade Poolside Celebration)
        NightlifeEvent evDeccan = createEvent(
                "nl-evt-deccan-theme", "deccan-neon-masquerade-poolside", pavilion.getId(),
                "Midnight Neon Masquerade — Poolside Celebration",
                "An immersive poolside themed party with glow masks, percussionists, and DJ Zephyr under the palms.",
                "THEMED_PARTY", "POOLSIDE",
                List.of("COUPLES", "FRIENDS", "BIRTHDAYS"),
                List.of("EDM", "Hip-Hop", "Open-format DJ"),
                today.plusDays(3), LocalTime.of(19, 30), LocalTime.of(23, 59), LocalTime.of(22, 30), "UPCOMING",
                "21+ Only", "Complimentary neon masquerade mask provided at check-in.",
                pavilion.getCoverImageUrl(), pavilion.getBannerImageUrl(), true
        );
        createPerf(evDeccan.getId(), "art-zephyr", "Poolside Main Stage", "Neon Masquerade Headliner",
                LocalDateTime.of(today.plusDays(3), LocalTime.of(21, 0)), LocalDateTime.of(today.plusDays(4), LocalTime.of(0, 30)), true, 1);
        createTier(evDeccan.getId(), "nl-tier-dec-vip", "Poolside VIP Pass", "VIP_RESERVATION",
                "VIP poolside access with welcome mask and express check-in.", new BigDecimal("999"), 1, 1, 6, 100, 76,
                List.of("Poolside deck access", "Complimentary neon masquerade mask", "Express VIP entry"), "21+ Only.", "21+ Only", "Themed");
        createTable(evDeccan.getId(), pavilion.getId(), "nl-tbl-dec-cabana", "Poolside Private Cabana", "Poolside Edge",
                4, 10, new BigDecimal("2500"), new BigDecimal("10000"), 6,
                List.of("Private poolside cabana for up to 10", "Includes 6 VIP passes", "Dedicated celebration coordinator"),
                "₹2,500 reservation deposit online; ₹10,000 minimum spend payable at venue.", 5, 4);

        // Event 7: Bengaluru Loft 38 (Multi-city + Multi-venue artist showcase for DJ Rhea Pulse)
        NightlifeEvent evLoft = createEvent(
                "nl-evt-loft-rhea", "loft38-techno-blueprint-rhea", loft38.getId(),
                "Techno Blueprint ft. DJ Rhea Pulse",
                "Bengaluru's signature underground techno night starring DJ Rhea Pulse on the Loft 38 main rig.",
                "DJ_NIGHT", "INDOOR",
                List.of("SOLO", "FRIENDS", "COUPLES"),
                List.of("Techno", "Deep House"),
                today.plusDays(2), LocalTime.of(20, 30), LocalTime.of(23, 59), LocalTime.of(22, 30), "UPCOMING",
                "21+ Only", "Valid photo ID mandatory.",
                loft38.getCoverImageUrl(), loft38.getBannerImageUrl(), true
        );
        createPerf(evLoft.getId(), "art-rhea", "Loft 38 Main Rig", "Techno Blueprint Headliner",
                LocalDateTime.of(today.plusDays(2), LocalTime.of(22, 0)), LocalDateTime.of(today.plusDays(3), LocalTime.of(1, 0)), true, 1);
        createTier(evLoft.getId(), "nl-tier-loft-ga", "Main Floor Entry", "SINGLE_ENTRY",
                "General floor admission.", new BigDecimal("799"), 1, 1, 6, 150, 110,
                List.of("Main floor admission"), "21+ Only.", "21+ Only", null);

        // Event 8: Mumbai Bayfront Waterfront (Special Celebration)
        NightlifeEvent evBay = createEvent(
                "nl-evt-bayfront-sunset", "bayfront-waterfront-sunset-sessions", bayfront.getId(),
                "Waterfront Sundowner & Live Percussion",
                "Open-air waterfront evening on Carter Road with DJ Zephyr and live percussionists.",
                "SPECIAL_CELEBRATION", "WATERFRONT",
                List.of("COUPLES", "FRIENDS", "WORK_GATHERINGS"),
                List.of("House", "Open-format DJ"),
                today.plusDays(1), LocalTime.of(17, 30), LocalTime.of(23, 30), LocalTime.of(21, 30), "UPCOMING",
                "21+ Only", "Coastal smart casual dress code.",
                bayfront.getCoverImageUrl(), bayfront.getBannerImageUrl(), true
        );
        createPerf(evBay.getId(), "art-zephyr", "Sea-Breeze Deck", "Sunset Waterfront Open-Format Set",
                LocalDateTime.of(today.plusDays(1), LocalTime.of(18, 30)), LocalDateTime.of(today.plusDays(1), LocalTime.of(22, 30)), true, 1);
        createTier(evBay.getId(), "nl-tier-bay-ga", "Sundowner Entry Pass", "SINGLE_ENTRY",
                "Access to Bandra waterfront deck.", new BigDecimal("999"), 1, 1, 6, 100, 74,
                List.of("Waterfront deck admission"), "21+ Only.", "21+ Only", "Sundowner");

        // 4. PAST COMPLETED EVENT (So Post-Event Reviews, Verified Attendee Ratings & Rate Your Experience work immediately!)
        LocalDate pastDate = today.minusDays(2);
        NightlifeEvent evSkyPast = createEvent(
                "nl-evt-sky-past", "skyline-rooftop-friday-sessions-past", skyline.getId(),
                "Skyline Friday Rooftop Session ft. DJ Nova",
                "Sold-out rooftop session under the Banjara Hills skyline.",
                "DJ_NIGHT", "ROOFTOP",
                List.of("FRIENDS", "COUPLES", "SOLO"),
                List.of("Open-format DJ", "House"),
                pastDate, LocalTime.of(20, 0), LocalTime.of(23, 55), LocalTime.of(22, 30), "COMPLETED",
                "21+ Only", "Completed event.",
                skyline.getCoverImageUrl(), skyline.getBannerImageUrl(), false
        );
        createPerf(evSkyPast.getId(), "art-dj-nova", "Skyline Main Deck", "Friday Night Rooftop Headliner",
                LocalDateTime.of(pastDate, LocalTime.of(21, 0)), LocalDateTime.of(pastDate, LocalTime.of(23, 55)), true, 1);
        createTier(evSkyPast.getId(), "nl-tier-skypast-ga", "Single Entry Pass", "SINGLE_ENTRY",
                "Rooftop entry pass.", new BigDecimal("499"), 1, 1, 6, 100, 0,
                List.of("Rooftop access"), "Completed", "21+ Only", "Past");

        // Past completed event at Velvet Lounge too
        NightlifeEvent evVelPast = createEvent(
                "nl-evt-velvet-past", "velvet-jazz-soul-night-past", velvet.getId(),
                "Velvet Jazz & Soul Unplugged",
                "Intimate live quartet evening at The Velvet Lounge.",
                "LIVE_MUSIC", "INDOOR_OUTDOOR",
                List.of("COUPLES", "FAMILY_FRIENDLY"),
                List.of("Jazz Fusion", "Live Acoustic"),
                pastDate.minusDays(1), LocalTime.of(19, 0), LocalTime.of(22, 30), LocalTime.of(21, 0), "COMPLETED",
                "All Ages", "Completed event.",
                velvet.getCoverImageUrl(), velvet.getBannerImageUrl(), false
        );

        // Seed verified past booking for Customer Veera Reddy (9876543210) so "Rate your experience" shows up immediately in My Bookings!
        seedEligiblePastBookingForCustomer("ZW-NL-PAST01", evSkyPast, skyline, "Veera Reddy", "veera.reddy@ziniworld.demo", "9876543210", true);

        // Seed 4 verified attendee reviews on Skyline Lounge & 4 on The Velvet Lounge + 3 on Pulse Nightclub so Top Rated Bayesian rankings are genuinely DB-computed!
        seedVerifiedReview("ZW-NL-REV-S1", evSkyPast, skyline, "Aarav Mehta", "9111111001", 5,
                List.of("Music", "Atmosphere", "Venue Facilities"),
                "Unbelievable skyline view from Banjara Hills and DJ Nova kept the energy high all night without feeling cramped.");
        seedVerifiedReview("ZW-NL-REV-S2", evSkyPast, skyline, "Neha Kapoor", "9111111002", 5,
                List.of("Entry Experience", "Staff", "Atmosphere"),
                "QR check-in at the rooftop elevator took 10 seconds. Super courteous valet and host team.");
        seedVerifiedReview("ZW-NL-REV-S3", evSkyPast, skyline, "Siddharth Rao", "9111111003", 4,
                List.of("Music", "Atmosphere"),
                "Great open-format set and comfortable cabana seating. Would recommend arriving before 9:30 PM.");
        seedVerifiedReview("ZW-NL-REV-S4", evSkyPast, skyline, "Ananya Iyer", "9111111004", 5,
                List.of("Atmosphere", "Staff"),
                "Loved the warm lighting and acoustic balance on the open terrace.");

        seedVerifiedReview("ZW-NL-REV-V1", evVelPast, velvet, "Priya Sharma", "9111111005", 5,
                List.of("Music", "Atmosphere", "Staff"),
                "Cleanest acoustics in Madhapur. We brought family for the 7 PM dining set and stayed till 9.");
        seedVerifiedReview("ZW-NL-REV-V2", evVelPast, velvet, "Karan Verma", "9111111006", 5,
                List.of("Venue Facilities", "Entry Experience"),
                "Easy parking, wheelchair-accessible courtyard, and wonderfully attentive staff.");
        seedVerifiedReview("ZW-NL-REV-V3", evVelPast, velvet, "Divya Nair", "9111111007", 5,
                List.of("Music", "Atmosphere"),
                "Warm, relaxed vibe—definitely our go-to lounge for live acoustic evenings.");

        seedVerifiedReview("ZW-NL-REV-P1", evSkyPast, pulse, "Rishi Malhotra", "9111111008", 5,
                List.of("Music", "Atmosphere"),
                "Sound system at Pulse hits different. Laser production was festival-grade.");
        seedVerifiedReview("ZW-NL-REV-P2", evSkyPast, pulse, "Sanya Mirza", "9111111009", 4,
                List.of("Music", "Entry Experience"),
                "Fast QR scan at entry and great crowd.");
        seedVerifiedReview("ZW-NL-REV-P3", evSkyPast, pulse, "Vikram Joshi", "9111111010", 5,
                List.of("Staff", "Venue Facilities"),
                "VIP booth service was punctual and seamless.");

        // Recalculate authoritative ratings from reviews
        reviewService.recalculateRatings(skyline.getId(), evSkyPast.getId());
        reviewService.recalculateRatings(velvet.getId(), evVelPast.getId());
        reviewService.recalculateRatings(pulse.getId(), null);

        // Seed real recent engagement events for Trending Near You calculation
        for (int i = 0; i < 6; i++) engagementRepository.save(new NightlifeEngagementEvent(skyline.getId(), evSkyTonight.getId(), "BOOKING", "seed"));
        for (int i = 0; i < 5; i++) engagementRepository.save(new NightlifeEngagementEvent(pulse.getId(), evPulseTonight.getId(), "BOOKING", "seed"));
        for (int i = 0; i < 4; i++) engagementRepository.save(new NightlifeEngagementEvent(pavilion.getId(), evDeccan.getId(), "BOOKING", "seed"));
        for (int i = 0; i < 3; i++) engagementRepository.save(new NightlifeEngagementEvent(velvet.getId(), evVelvetWeekend.getId(), "SAVE", "seed"));
        for (int i = 0; i < 3; i++) engagementRepository.save(new NightlifeEngagementEvent(loft38.getId(), evLoft.getId(), "BOOKING", "seed"));
        for (int i = 0; i < 3; i++) engagementRepository.save(new NightlifeEngagementEvent(bayfront.getId(), evBay.getId(), "BOOKING", "seed"));
    }

    private void createArtist(String id, String name, String type, List<String> genres, String bio, String imageUrl, String city, boolean verified, List<String> aliases) throws Exception {
        Artist a = new Artist();
        a.setId(id);
        a.setCanonicalName(name);
        a.setNormalizedName(NightlifeService.normalizeText(name));
        a.setArtistType(type);
        a.setGenresJson(objectMapper.writeValueAsString(genres));
        a.setBio(bio);
        a.setImageUrl(imageUrl);
        a.setOriginCity(city);
        a.setVerified(verified);
        artistRepository.save(a);

        for (String al : aliases) {
            artistAliasRepository.save(new ArtistAlias(id, al, NightlifeService.normalizeText(al)));
        }
    }

    private NightlifeVenue createVenue(
            String id, String slug, String name, String venueType, String setting, String description,
            String city, String locality, String address, double lat, double lon,
            String openTime, String closeTime, String priceRangeTier, BigDecimal minEntryPrice,
            String ageEligibility, boolean familyFriendly, String dressCode, String entryPolicy,
            String reservationConditions, String cancellationPolicy,
            String phone, String email, String instagram,
            boolean verified, boolean featured, boolean sponsored,
            String coverUrl, String bannerUrl,
            List<String> facilities, List<String> accessibility, List<String> vibeTags) throws Exception {

        NightlifeVenue v = new NightlifeVenue();
        v.setId(id);
        v.setSlug(slug);
        v.setName(name);
        v.setVenueType(venueType);
        v.setSetting(setting);
        v.setDescription(description);
        v.setCity(city);
        v.setLocality(locality);
        v.setAddress(address);
        v.setLatitude(lat);
        v.setLongitude(lon);
        v.setOpenTime(openTime);
        v.setCloseTime(closeTime);
        v.setPriceRangeTier(priceRangeTier);
        v.setMinEntryPrice(minEntryPrice);
        v.setAgeEligibility(ageEligibility);
        v.setFamilyFriendlyConfirmed(familyFriendly);
        v.setDressCode(dressCode);
        v.setEntryPolicy(entryPolicy);
        v.setReservationConditions(reservationConditions);
        v.setCancellationPolicy(cancellationPolicy);
        v.setContactPhone(phone);
        v.setContactEmail(email);
        v.setInstagramHandle(instagram);
        v.setVerified(verified);
        v.setFeatured(featured);
        v.setSponsored(sponsored);
        v.setCoverImageUrl(coverUrl);
        v.setBannerImageUrl(bannerUrl);
        v.setFacilitiesJson(objectMapper.writeValueAsString(facilities));
        v.setAccessibilityFeaturesJson(objectMapper.writeValueAsString(accessibility));
        v.setVibeTagsJson(objectMapper.writeValueAsString(vibeTags));
        v.setOperatingHoursJson(objectMapper.writeValueAsString(Map.of(
                "Mon - Thu", openTime + " - " + closeTime,
                "Fri - Sun", openTime + " - " + closeTime
        )));
        v.setGalleryJson(objectMapper.writeValueAsString(List.of(
                Map.of("type", "IMAGE", "url", coverUrl, "caption", name + " — Main Floor"),
                Map.of("type", "IMAGE", "url", bannerUrl, "caption", name + " — Weekend Vibes"),
                Map.of("type", "IMAGE", "url", "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1000&q=80", "caption", "Previous Event Atmosphere")
        )));
        return venueRepository.save(v);
    }

    private NightlifeEvent createEvent(
            String id, String slug, String venueId, String title, String description,
            String eventType, String setting, List<String> audiences, List<String> genres,
            LocalDate date, LocalTime doorsOpen, LocalTime endTime, LocalTime entryCutoff,
            String status, String ageEligibility, String rules, String coverUrl, String bannerUrl, boolean featured) throws Exception {

        NightlifeEvent ev = new NightlifeEvent();
        ev.setId(id);
        ev.setSlug(slug);
        ev.setVenueId(venueId);
        ev.setTitle(title);
        ev.setDescription(description);
        ev.setEventType(eventType);
        ev.setSetting(setting);
        ev.setAudiencesJson(objectMapper.writeValueAsString(audiences));
        ev.setMusicGenresJson(objectMapper.writeValueAsString(genres));
        ev.setEventDate(date);
        ev.setDoorsOpenTime(doorsOpen);
        ev.setStartDateTime(LocalDateTime.of(date, doorsOpen));
        ev.setEndDateTime(endTime.isBefore(doorsOpen) ? LocalDateTime.of(date.plusDays(1), endTime) : LocalDateTime.of(date, endTime));
        ev.setEntryCutoffTime(entryCutoff);
        ev.setBookingCutoffDateTime(LocalDateTime.of(date, entryCutoff));
        ev.setTimezone("Asia/Kolkata");
        ev.setStatus(status);
        ev.setAgeEligibility(ageEligibility);
        ev.setRules(rules);
        ev.setCoverImageUrl(coverUrl);
        ev.setBannerImageUrl(bannerUrl);
        ev.setFeatured(featured);
        return eventRepository.save(ev);
    }

    private void createPerf(String eventId, String artistId, String stage, String title, LocalDateTime start, LocalDateTime end, boolean headliner, int order) {
        EventPerformance p = new EventPerformance();
        p.setEventId(eventId);
        p.setArtistId(artistId);
        p.setStageName(stage);
        p.setSetTitle(title);
        p.setSetStartTime(start);
        p.setSetEndTime(end);
        p.setHeadliner(headliner);
        p.setDisplayOrder(order);
        performanceRepository.save(p);
    }

    private void createTier(
            String eventId, String id, String name, String bookingType, String desc,
            BigDecimal price, int guestsPerUnit, int minQty, int maxPerOrder,
            int totalQty, int availQty, List<String> inclusions, String conditions, String ageReq, String badge) throws Exception {
        NightlifeTicketTier t = new NightlifeTicketTier();
        t.setId(id);
        t.setEventId(eventId);
        t.setName(name);
        t.setBookingType(bookingType);
        t.setDescription(desc);
        t.setPrice(price);
        t.setGuestsPerUnit(guestsPerUnit);
        t.setMinQuantity(minQty);
        t.setMaxPerOrder(maxPerOrder);
        t.setTotalQuantity(totalQty);
        t.setAvailableQuantity(availQty);
        t.setHeldQuantity(0);
        t.setInclusionsJson(objectMapper.writeValueAsString(inclusions));
        t.setConditions(conditions);
        t.setAgeRequirement(ageReq);
        t.setBadge(badge);
        ticketTierRepository.save(t);
    }

    private void createTable(
            String eventId, String venueId, String id, String name, String zone,
            int minGuests, int maxGuests, BigDecimal reservationFee, BigDecimal minSpend,
            int entryIncluded, List<String> inclusions, String conditions, int totalTables, int availTables) throws Exception {
        NightlifeTableCategory tbl = new NightlifeTableCategory();
        tbl.setId(id);
        tbl.setEventId(eventId);
        tbl.setVenueId(venueId);
        tbl.setName(name);
        tbl.setSettingZone(zone);
        tbl.setMinGuests(minGuests);
        tbl.setMaxGuests(maxGuests);
        tbl.setReservationFee(reservationFee);
        tbl.setMinimumSpend(minSpend);
        tbl.setEntryTicketsIncluded(entryIncluded);
        tbl.setInclusionsJson(objectMapper.writeValueAsString(inclusions));
        tbl.setConditions(conditions);
        tbl.setTotalTables(totalTables);
        tbl.setAvailableTables(availTables);
        tbl.setHeldTables(0);
        tableCategoryRepository.save(tbl);
    }

    private void seedEligiblePastBookingForCustomer(
            String bookingRef, NightlifeEvent ev, NightlifeVenue venue,
            String name, String email, String mobile, boolean checkedIn) {
        if (bookingOrderRepository.findByBookingReference(bookingRef).isPresent()) return;

        BookingOrder ord = new BookingOrder();
        ord.setBookingReference(bookingRef);
        ord.setBookingDomain("NIGHTLIFE");
        ord.setVenueId(venue.getId());
        ord.setEventId(ev.getId());
        ord.setEventTitle(ev.getTitle());
        ord.setEventDate(ev.getEventDate() + " • " + ev.getDoorsOpenTime());
        ord.setVenue(venue.getName() + ", " + venue.getLocality());
        ord.setTicketTierId("nl-tier-skypast-ga");
        ord.setTicketTierName("Single Entry Pass");
        ord.setUnitPrice(new BigDecimal("499"));
        ord.setQuantity(2);
        ord.setGuestCount(2);
        ord.setBookingType("SINGLE_ENTRY");
        ord.setSubtotal(new BigDecimal("998"));
        ord.setConvenienceFee(new BigDecimal("40"));
        ord.setGst(new BigDecimal("7"));
        ord.setGrandTotal(new BigDecimal("1045"));
        ord.setAttendeeName(name);
        ord.setAttendeeEmail(email);
        ord.setAttendeePhone(mobile);
        ord.setAttendeeCity(venue.getCity());
        ord.setUserMobile(mobile);
        ord.setBookingStatus("CONFIRMED");
        ord.setConfirmedAt(ev.getStartDateTime().minusDays(1));
        ord.setPaymentEnvironment("SANDBOX_TEST");
        bookingOrderRepository.save(ord);

        Payment p = new Payment();
        p.setCustomerId(1L);
        p.setAmount(new BigDecimal("1045"));
        p.setCurrency("INR");
        p.setPaymentMethod("UPI");
        p.setPaymentStatus("SUCCESS");
        p.setVerificationStatus("VERIFIED");
        p.setBookingReference(bookingRef);
        p.setPaymentMode("NIGHTLIFE");
        p.setPayerName(name);
        p.setProviderOrderId("ORD-PAST-" + bookingRef);
        p.setTransactionReference("TXN-PAST-" + bookingRef);
        paymentRepository.save(p);

        if (checkedIn) {
            PassCheckInLog log = new PassCheckInLog();
            log.setPassId("PASS-PAST-01");
            log.setBookingReference(bookingRef);
            log.setEventId(ev.getId());
            log.setVenueId(venue.getId());
            log.setGuestsAdmitted(2);
            log.setStaffIdentifier("9000000001");
            log.setStaffName("Rohan Gate Staff");
            log.setCheckInMethod("QR_SCAN");
            log.setCheckedInAt(ev.getStartDateTime().plusMinutes(30));
            checkInLogRepository.save(log);
        }
    }

    private void seedVerifiedReview(
            String bookingRef, NightlifeEvent ev, NightlifeVenue venue,
            String fullName, String mobile, int rating, List<String> tags, String text) throws Exception {
        if (reviewRepository.findByBookingReference(bookingRef).isPresent()) return;
        seedEligiblePastBookingForCustomer(bookingRef, ev, venue, fullName, mobile + "@ziniworld.demo", mobile, true);

        NightlifeReview rev = new NightlifeReview();
        rev.setBookingReference(bookingRef);
        rev.setEventId(ev.getId());
        rev.setVenueId(venue.getId());
        rev.setUserMobile(mobile);
        String[] parts = fullName.split("\\s+");
        rev.setReviewerDisplayName(parts[0] + " " + parts[parts.length - 1].charAt(0) + ".");
        rev.setRating(rating);
        rev.setTagsJson(objectMapper.writeValueAsString(tags));
        rev.setReviewText(text);
        rev.setPhotoUrlsJson("[]");
        rev.setVerifiedCheckIn(true);
        rev.setModerationStatus("APPROVED");
        reviewRepository.save(rev);
    }
}

