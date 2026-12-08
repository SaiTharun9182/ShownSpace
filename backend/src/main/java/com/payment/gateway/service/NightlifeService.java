package com.payment.gateway.service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.*;
import java.util.stream.Collectors;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.payment.gateway.entity.*;
import com.payment.gateway.repository.*;

@Service
public class NightlifeService {

    private static final Logger logger = LoggerFactory.getLogger(NightlifeService.class);

    @Value("${nightlife.trending.window.days:7}")
    private int trendingWindowDays = 7;

    @Value("${nightlife.toprated.min-reviews:3}")
    private int minTopRatedReviews = 3;

    private static final Map<String, double[]> CITY_CENTERS = Map.of(
            "hyderabad", new double[]{17.4239, 78.4483},
            "bengaluru", new double[]{12.9716, 77.5946},
            "mumbai", new double[]{19.0760, 72.8777},
            "delhi", new double[]{28.6139, 77.2090},
            "chennai", new double[]{13.0827, 80.2707},
            "pune", new double[]{18.5204, 73.8567},
            "goa", new double[]{15.4909, 73.8278}
    );

    private final NightlifeVenueRepository venueRepository;
    private final NightlifeEventRepository eventRepository;
    private final ArtistRepository artistRepository;
    private final ArtistAliasRepository artistAliasRepository;
    private final EventPerformanceRepository performanceRepository;
    private final NightlifeTicketTierRepository ticketTierRepository;
    private final NightlifeTableCategoryRepository tableCategoryRepository;
    private final NightlifeEngagementEventRepository engagementRepository;
    private final SponsoredListingRepository sponsoredListingRepository;
    private final BookingOrderRepository bookingOrderRepository;
    private final NotificationBridgeService notificationBridgeService;
    private final AuditService auditService;
    private final ObjectMapper objectMapper;

    public NightlifeService(
            NightlifeVenueRepository venueRepository,
            NightlifeEventRepository eventRepository,
            ArtistRepository artistRepository,
            ArtistAliasRepository artistAliasRepository,
            EventPerformanceRepository performanceRepository,
            NightlifeTicketTierRepository ticketTierRepository,
            NightlifeTableCategoryRepository tableCategoryRepository,
            NightlifeEngagementEventRepository engagementRepository,
            SponsoredListingRepository sponsoredListingRepository,
            BookingOrderRepository bookingOrderRepository,
            NotificationBridgeService notificationBridgeService,
            AuditService auditService,
            ObjectMapper objectMapper) {
        this.venueRepository = venueRepository;
        this.eventRepository = eventRepository;
        this.artistRepository = artistRepository;
        this.artistAliasRepository = artistAliasRepository;
        this.performanceRepository = performanceRepository;
        this.ticketTierRepository = ticketTierRepository;
        this.tableCategoryRepository = tableCategoryRepository;
        this.engagementRepository = engagementRepository;
        this.sponsoredListingRepository = sponsoredListingRepository;
        this.bookingOrderRepository = bookingOrderRepository;
        this.notificationBridgeService = notificationBridgeService;
        this.auditService = auditService;
        this.objectMapper = objectMapper;
    }

    public static String normalizeText(String raw) {
        if (raw == null) return "";
        return raw.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9\\s]", " ").replaceAll("\\s+", " ").trim();
    }

    public static double haversineKm(double lat1, double lon1, double lat2, double lon2) {
        double r = 6371.0;
        double dLat = Math.toRadians(lat2 - lat1);
        double dLon = Math.toRadians(lon2 - lon1);
        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                * Math.sin(dLon / 2) * Math.sin(dLon / 2);
        return Math.round(r * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 10.0) / 10.0;
    }

    private Map<String, Double> computeTrendingScoresByVenue() {
        LocalDateTime since = LocalDateTime.now().minusDays(Math.max(1, trendingWindowDays));
        List<NightlifeEngagementEvent> events = engagementRepository.findByCreatedAtAfter(since);
        Map<String, Double> scores = new HashMap<>();
        for (NightlifeEngagementEvent ev : events) {
            double weight = switch (ev.getEngagementType()) {
                case "BOOKING" -> 10.0;
                case "SAVE" -> 3.0;
                case "VIEW" -> 1.0;
                default -> 1.0;
            };
            scores.merge(ev.getVenueId(), weight, Double::sum);
        }
        return scores;
    }

    private double computeBayesianRating(double avgRating, int reviewCount, double globalMean) {
        double m = Math.max(1, minTopRatedReviews);
        if (reviewCount <= 0) return 0.0;
        return ((double) reviewCount / (reviewCount + m)) * avgRating + (m / (reviewCount + m)) * globalMean;
    }

    public Map<String, Object> discover(Map<String, String> params) {
        String city = params.get("city");
        String locality = params.get("locality");
        String search = params.get("search");
        String venueType = params.get("venueType");
        String eventType = params.get("eventType");
        String setting = params.get("setting");
        String genre = params.get("genre");
        String audience = params.get("audience");
        String occasion = params.get("occasion");
        String ageEligibility = params.get("ageEligibility");
        String facilities = params.get("facilities");
        String accessibility = params.get("accessibility");
        String dateFilter = params.get("date");
        String dateFrom = params.get("dateFrom");
        String dateTo = params.get("dateTo");
        String priceRange = params.get("priceRange");
        String minRatingStr = params.get("minRating");
        String ticketAvailableStr = params.get("ticketAvailable");
        String tableAvailableStr = params.get("tableAvailable");
        String maxDistanceStr = params.get("maxDistanceKm");
        String userLatStr = params.get("userLat");
        String userLonStr = params.get("userLon");
        String chip = params.get("chip");
        String sort = params.getOrDefault("sort", "relevance");
        String rankingMode = params.getOrDefault("rankingMode", "all"); // all | trending | top-rated
        int page = parseIntOrDefault(params.get("page"), 0);
        int size = Math.min(50, Math.max(1, parseIntOrDefault(params.get("size"), 24)));

        Double userLat = parseDoubleOrNull(userLatStr);
        Double userLon = parseDoubleOrNull(userLonStr);
        Double maxDistanceKm = parseDoubleOrNull(maxDistanceStr);
        Double minRating = parseDoubleOrNull(minRatingStr);
        boolean requireTickets = "true".equalsIgnoreCase(ticketAvailableStr);
        boolean requireTables = "true".equalsIgnoreCase(tableAvailableStr);

        List<NightlifeVenue> allVenues = venueRepository.findByActiveTrueAndApprovalStatusOrderByCreatedAtDesc("APPROVED");
        List<NightlifeEvent> allEvents = eventRepository.findByActiveTrueOrderByStartDateTimeAsc();
        LocalDateTime nowDt = LocalDateTime.now();
        Set<String> activeSponsoredVenueIds = sponsoredListingRepository.findByActiveTrueOrderByPriorityDescCreatedAtDesc().stream()
                .filter(s -> s.getStartAt() != null && s.getEndAt() != null && !nowDt.isBefore(s.getStartAt()) && !nowDt.isAfter(s.getEndAt()))
                .map(SponsoredListing::getVenueId)
                .collect(Collectors.toSet());
        Map<String, NightlifeVenue> venueMap = allVenues.stream().collect(Collectors.toMap(NightlifeVenue::getId, v -> v));

        // Preload performances, artists, tiers, tables
        List<EventPerformance> allPerfs = performanceRepository.findAll();
        Map<String, Artist> artistMap = artistRepository.findAll().stream().collect(Collectors.toMap(Artist::getId, a -> a));
        Map<String, List<ArtistAlias>> aliasByArtist = artistAliasRepository.findAll().stream()
                .collect(Collectors.groupingBy(ArtistAlias::getArtistId));

        Map<String, List<EventPerformance>> perfsByEvent = allPerfs.stream()
                .collect(Collectors.groupingBy(EventPerformance::getEventId));
        Map<String, List<NightlifeTicketTier>> tiersByEvent = ticketTierRepository.findAll().stream()
                .filter(NightlifeTicketTier::isActive)
                .collect(Collectors.groupingBy(NightlifeTicketTier::getEventId));
        Map<String, List<NightlifeTableCategory>> tablesByEvent = tableCategoryRepository.findAll().stream()
                .filter(NightlifeTableCategory::isActive)
                .collect(Collectors.groupingBy(NightlifeTableCategory::getEventId));

        Map<String, Double> trendingScores = computeTrendingScoresByVenue();
        double globalMeanRating = allVenues.stream()
                .filter(v -> v.getReviewCount() > 0)
                .mapToDouble(NightlifeVenue::getAverageRating)
                .average()
                .orElse(4.2);

        // Determine top trending venues dynamically (score >= 10)
        List<String> sortedTrendingVenueIds = trendingScores.entrySet().stream()
                .filter(e -> e.getValue() >= 10.0)
                .sorted(Map.Entry.<String, Double>comparingByValue().reversed())
                .limit(8)
                .map(Map.Entry::getKey)
                .collect(Collectors.toList());

        // Group upcoming/live events by venue
        LocalDate today = LocalDate.now(ZoneId.of("Asia/Kolkata"));
        Map<String, List<NightlifeEvent>> upcomingByVenue = allEvents.stream()
                .filter(e -> !"CANCELLED".equalsIgnoreCase(e.getStatus()) && !"COMPLETED".equalsIgnoreCase(e.getStatus()))
                .filter(e -> !e.getEventDate().isBefore(today))
                .collect(Collectors.groupingBy(NightlifeEvent::getVenueId));

        // Normalized search query & matching artist IDs (supports aliases/spelling variations)
        String normSearch = normalizeText(search);
        Set<String> matchedArtistIds = new HashSet<>();
        if (!normSearch.isEmpty()) {
            for (Artist a : artistMap.values()) {
                if (a.getNormalizedName().contains(normSearch) || levenshteinClose(a.getNormalizedName(), normSearch)) {
                    matchedArtistIds.add(a.getId());
                }
            }
            for (List<ArtistAlias> aliases : aliasByArtist.values()) {
                for (ArtistAlias al : aliases) {
                    if (al.getNormalizedAlias().contains(normSearch) || levenshteinClose(al.getNormalizedAlias(), normSearch)) {
                        matchedArtistIds.add(al.getArtistId());
                    }
                }
            }
        }

        // Build enriched event-level + venue-level discovery items
        List<Map<String, Object>> venueCards = new ArrayList<>();
        for (NightlifeVenue venue : allVenues) {
            if (city != null && !city.isBlank() && !"all".equalsIgnoreCase(city)
                    && !venue.getCity().equalsIgnoreCase(city.trim())) {
                continue;
            }
            if (locality != null && !locality.isBlank() && !"all".equalsIgnoreCase(locality)
                    && !venue.getLocality().toLowerCase(Locale.ROOT).contains(locality.trim().toLowerCase(Locale.ROOT))) {
                continue;
            }

            Double distanceKm = null;
            String distanceOriginLabel = null;
            if (venue.getLatitude() != null && venue.getLongitude() != null) {
                if (userLat != null && userLon != null) {
                    distanceKm = haversineKm(userLat, userLon, venue.getLatitude(), venue.getLongitude());
                    distanceOriginLabel = "from your location";
                } else {
                    double[] center = CITY_CENTERS.get(venue.getCity().toLowerCase(Locale.ROOT));
                    if (center != null) {
                        distanceKm = haversineKm(center[0], center[1], venue.getLatitude(), venue.getLongitude());
                        distanceOriginLabel = "from " + venue.getCity() + " center";
                    }
                }
                if (maxDistanceKm != null && distanceKm != null && distanceKm > maxDistanceKm) {
                    continue;
                }
            }

            // Venue type & setting filters
            if (venueType != null && !venueType.isBlank() && !"all".equalsIgnoreCase(venueType)
                    && !venue.getVenueType().equalsIgnoreCase(venueType.trim())) {
                continue;
            }
            if (setting != null && !setting.isBlank() && !"all".equalsIgnoreCase(setting)) {
                String qSet = setting.trim().toUpperCase(Locale.ROOT);
                boolean settingMatch = venue.getSetting().equalsIgnoreCase(qSet)
                        || ("OUTDOOR".equals(qSet) && List.of("OPEN_AIR", "ROOFTOP", "TERRACE", "GARDEN", "POOLSIDE", "WATERFRONT", "INDOOR_OUTDOOR").contains(venue.getSetting()))
                        || ("OPEN_AIR".equals(qSet) && List.of("OUTDOOR", "OPEN_AIR", "ROOFTOP", "TERRACE", "GARDEN", "POOLSIDE").contains(venue.getSetting()));
                if (!settingMatch) continue;
            }

            // Category chip filter
            if (chip != null && !chip.isBlank() && !"all".equalsIgnoreCase(chip)) {
                if (!matchesChip(chip, venue, upcomingByVenue.getOrDefault(venue.getId(), Collections.emptyList()))) {
                    continue;
                }
            }

            // Min rating filter
            if (minRating != null && venue.getAverageRating() < minRating) {
                continue;
            }

            // Facilities & accessibility
            List<String> venueFacilities = parseStringList(venue.getFacilitiesJson());
            List<String> venueAccess = parseStringList(venue.getAccessibilityFeaturesJson());
            if (facilities != null && !facilities.isBlank()) {
                List<String> reqFac = Arrays.stream(facilities.split(",")).map(String::trim).filter(s -> !s.isEmpty()).toList();
                boolean allPresent = reqFac.stream().allMatch(rf ->
                        venueFacilities.stream().anyMatch(vf -> vf.toLowerCase(Locale.ROOT).contains(rf.toLowerCase(Locale.ROOT))));
                if (!allPresent) continue;
            }
            if (accessibility != null && !accessibility.isBlank()) {
                List<String> reqAcc = Arrays.stream(accessibility.split(",")).map(String::trim).filter(s -> !s.isEmpty()).toList();
                boolean allPresent = reqAcc.stream().allMatch(ra ->
                        venueAccess.stream().anyMatch(va -> va.toLowerCase(Locale.ROOT).contains(ra.toLowerCase(Locale.ROOT))));
                if (!allPresent) continue;
            }

            // Age eligibility
            if (ageEligibility != null && !ageEligibility.isBlank() && !"all".equalsIgnoreCase(ageEligibility)) {
                if ("FAMILY_FRIENDLY".equalsIgnoreCase(ageEligibility) && !venue.isFamilyFriendlyConfirmed()) {
                    continue;
                } else if (!"FAMILY_FRIENDLY".equalsIgnoreCase(ageEligibility)) {
                    String venueAge = venue.getAgeEligibility() != null ? venue.getAgeEligibility() : "";
                    if (!venueAge.toLowerCase(Locale.ROOT).contains(ageEligibility.toLowerCase(Locale.ROOT))) {
                        continue;
                    }
                }
            }

            // Evaluate matching events at this venue
            List<NightlifeEvent> venueEvents = upcomingByVenue.getOrDefault(venue.getId(), Collections.emptyList());
            List<NightlifeEvent> matchingEvents = venueEvents.stream().filter(ev -> {
                if (eventType != null && !eventType.isBlank() && !"all".equalsIgnoreCase(eventType)
                        && !ev.getEventType().equalsIgnoreCase(eventType.trim())) {
                    return false;
                }
                if (genre != null && !genre.isBlank() && !"all".equalsIgnoreCase(genre)) {
                    List<String> evGenres = parseStringList(ev.getMusicGenresJson());
                    if (evGenres.stream().noneMatch(g -> g.toLowerCase(Locale.ROOT).contains(genre.trim().toLowerCase(Locale.ROOT)))) {
                        return false;
                    }
                }
                if (audience != null && !audience.isBlank() && !"all".equalsIgnoreCase(audience)) {
                    if ("FAMILY_FRIENDLY".equalsIgnoreCase(audience) && !venue.isFamilyFriendlyConfirmed()) {
                        return false;
                    }
                    List<String> evAud = parseStringList(ev.getAudiencesJson());
                    if (evAud.stream().noneMatch(a -> a.equalsIgnoreCase(audience.trim()))) {
                        return false;
                    }
                }
                if (occasion != null && !occasion.isBlank() && !"all".equalsIgnoreCase(occasion)) {
                    List<String> evAud = parseStringList(ev.getAudiencesJson());
                    if (evAud.stream().noneMatch(a -> a.equalsIgnoreCase(occasion.trim()))) {
                        return false;
                    }
                }
                if (!matchesDateFilter(ev.getEventDate(), dateFilter, dateFrom, dateTo, today)) {
                    return false;
                }
                return true;
            }).collect(Collectors.toList());

            boolean eventFilterActive = hasNonEmpty(eventType) || hasNonEmpty(genre) || hasNonEmpty(audience)
                    || hasNonEmpty(occasion) || hasNonEmpty(dateFilter) || hasNonEmpty(dateFrom) || hasNonEmpty(dateTo);
            if (eventFilterActive && matchingEvents.isEmpty()) {
                continue;
            }

            NightlifeEvent nextEvent = !matchingEvents.isEmpty() ? matchingEvents.get(0) : (!venueEvents.isEmpty() ? venueEvents.get(0) : null);

            // Search query check (venue name, locality, event title, genres, or matched artists)
            if (!normSearch.isEmpty()) {
                boolean venueMatch = normalizeText(venue.getName()).contains(normSearch)
                        || normalizeText(venue.getLocality()).contains(normSearch)
                        || normalizeText(venue.getVenueType()).contains(normSearch)
                        || parseStringList(venue.getVibeTagsJson()).stream().anyMatch(t -> normalizeText(t).contains(normSearch));

                boolean eventMatch = matchingEvents.stream().anyMatch(ev ->
                        normalizeText(ev.getTitle()).contains(normSearch)
                                || parseStringList(ev.getMusicGenresJson()).stream().anyMatch(g -> normalizeText(g).contains(normSearch))
                                || perfsByEvent.getOrDefault(ev.getId(), Collections.emptyList()).stream()
                                        .anyMatch(p -> matchedArtistIds.contains(p.getArtistId())));

                if (!venueMatch && !eventMatch) {
                    continue;
                }
            }

            // Ticket & table availability checks
            List<NightlifeTicketTier> nextTiers = nextEvent != null ? tiersByEvent.getOrDefault(nextEvent.getId(), Collections.emptyList()) : Collections.emptyList();
            List<NightlifeTableCategory> nextTables = nextEvent != null ? tablesByEvent.getOrDefault(nextEvent.getId(), Collections.emptyList()) : Collections.emptyList();

            int availableTickets = nextTiers.stream().mapToInt(NightlifeTicketTier::getNetAvailable).sum();
            int availableTables = nextTables.stream().mapToInt(NightlifeTableCategory::getNetAvailableTables).sum();

            if (requireTickets && availableTickets <= 0) continue;
            if (requireTables && availableTables <= 0) continue;

            BigDecimal minTicketPrice = nextTiers.stream()
                    .map(NightlifeTicketTier::getPrice)
                    .min(BigDecimal::compareTo)
                    .orElse(venue.getMinEntryPrice() != null ? venue.getMinEntryPrice() : BigDecimal.ZERO);

            BigDecimal minTableFee = nextTables.stream()
                    .map(NightlifeTableCategory::getReservationFee)
                    .min(BigDecimal::compareTo)
                    .orElse(null);

            // Price range filter
            if (priceRange != null && !priceRange.isBlank() && !"all".equalsIgnoreCase(priceRange)) {
                double p = minTicketPrice.doubleValue();
                if ("free".equalsIgnoreCase(priceRange) && p > 0) continue;
                if ("under-1000".equalsIgnoreCase(priceRange) && (p <= 0 || p >= 1000)) continue;
                if ("1000-2500".equalsIgnoreCase(priceRange) && (p < 1000 || p > 2500)) continue;
                if ("above-2500".equalsIgnoreCase(priceRange) && p <= 2500) continue;
            }

            double trendScore = trendingScores.getOrDefault(venue.getId(), 0.0);
            boolean trendingQualified = sortedTrendingVenueIds.contains(venue.getId()) && trendScore >= 10.0;
            double bayesianScore = computeBayesianRating(venue.getAverageRating(), venue.getReviewCount(), globalMeanRating);
            boolean topRatedQualified = venue.getReviewCount() >= minTopRatedReviews && bayesianScore >= 4.1;

            if ("trending".equalsIgnoreCase(rankingMode) && !trendingQualified) continue;
            if ("top-rated".equalsIgnoreCase(rankingMode) && !topRatedQualified) continue;

            Map<String, Object> card = buildVenueCardDto(
                    venue, nextEvent, nextTiers, nextTables,
                    perfsByEvent, artistMap, distanceKm, distanceOriginLabel,
                    activeSponsoredVenueIds.contains(venue.getId()),
                    minTicketPrice, minTableFee, availableTickets, availableTables,
                    trendScore, trendingQualified, bayesianScore, topRatedQualified, matchingEvents.size());
            venueCards.add(card);
        }

        // Sorting
        Comparator<Map<String, Object>> comparator = switch (sort.toLowerCase(Locale.ROOT)) {
            case "popularity" -> Comparator.comparingDouble((Map<String, Object> m) -> ((Number) m.get("trendingScore")).doubleValue()).reversed();
            case "highest-rated", "rating" -> Comparator.comparingDouble((Map<String, Object> m) -> ((Number) m.get("bayesianScore")).doubleValue()).reversed();
            case "price-low" -> Comparator.comparingDouble((Map<String, Object> m) -> ((Number) m.get("startingPrice")).doubleValue());
            case "price-high" -> Comparator.comparingDouble((Map<String, Object> m) -> ((Number) m.get("startingPrice")).doubleValue()).reversed();
            case "upcoming" -> Comparator.comparing(m -> String.valueOf(m.getOrDefault("nextEventStartTime", "9999-12-31")));
            default -> Comparator.comparing((Map<String, Object> m) -> Boolean.TRUE.equals(m.get("featured"))).reversed()
                    .thenComparingDouble(m -> ((Number) m.get("trendingScore")).doubleValue()).reversed();
        };
        venueCards.sort(comparator);

        // Compute top sections from the filtered result set so filters apply to them too!
        List<Map<String, Object>> trendingSection = venueCards.stream()
                .filter(c -> Boolean.TRUE.equals(c.get("trendingQualified")))
                .sorted(Comparator.comparingDouble((Map<String, Object> m) -> ((Number) m.get("trendingScore")).doubleValue()).reversed())
                .limit(6)
                .collect(Collectors.toList());

        List<Map<String, Object>> topRatedSection = venueCards.stream()
                .filter(c -> Boolean.TRUE.equals(c.get("topRatedQualified")))
                .sorted(Comparator.comparingDouble((Map<String, Object> m) -> ((Number) m.get("bayesianScore")).doubleValue()).reversed())
                .limit(6)
                .collect(Collectors.toList());

        List<Map<String, Object>> upcomingSection = venueCards.stream()
                .filter(c -> c.get("nextEvent") != null)
                .sorted(Comparator.comparing(m -> String.valueOf(m.getOrDefault("nextEventStartTime", "9999-12-31"))))
                .limit(6)
                .collect(Collectors.toList());

        // Pagination
        int totalElements = venueCards.size();
        int fromIdx = Math.min(page * size, totalElements);
        int toIdx = Math.min(fromIdx + size, totalElements);
        List<Map<String, Object>> pagedItems = venueCards.subList(fromIdx, toIdx);

        // Distinct filter metadata from DB
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("items", pagedItems);
        result.put("totalCount", totalElements);
        result.put("page", page);
        result.put("size", size);
        result.put("totalPages", (int) Math.ceil((double) totalElements / size));
        result.put("trendingNearYou", trendingSection);
        result.put("topRated", topRatedSection);
        result.put("upcomingNearYou", upcomingSection);
        result.put("trendingWindowDays", trendingWindowDays);
        result.put("minTopRatedReviews", minTopRatedReviews);
        return result;
    }

    public Map<String, Object> getSearchSuggestions(String q, String city) {
        String norm = normalizeText(q);
        if (norm.isEmpty()) {
            return Map.of("venues", Collections.emptyList(), "artists", Collections.emptyList(),
                    "events", Collections.emptyList(), "genres", Collections.emptyList());
        }
        List<NightlifeVenue> venues = venueRepository.findByActiveTrueAndApprovalStatusOrderByCreatedAtDesc("APPROVED").stream()
                .filter(v -> !hasNonEmpty(city) || v.getCity().equalsIgnoreCase(city.trim()))
                .toList();
        Set<String> allowedVenueIds = venues.stream().map(NightlifeVenue::getId).collect(Collectors.toSet());

        List<Map<String, Object>> venueMatches = venues.stream()
                .filter(v -> normalizeText(v.getName()).contains(norm) || normalizeText(v.getLocality()).contains(norm))
                .limit(5)
                .map(v -> Map.<String, Object>of("id", v.getId(), "slug", v.getSlug(), "name", v.getName(),
                        "subtitle", v.getLocality() + ", " + v.getCity(), "type", v.getVenueType()))
                .toList();

        List<ArtistAlias> aliases = artistAliasRepository.findAll();
        Map<String, List<ArtistAlias>> aliasMap = aliases.stream().collect(Collectors.groupingBy(ArtistAlias::getArtistId));
        List<Map<String, Object>> artistMatches = artistRepository.findAll().stream()
                .filter(a -> normalizeText(a.getCanonicalName()).contains(norm)
                        || aliasMap.getOrDefault(a.getId(), Collections.emptyList()).stream().anyMatch(al -> al.getNormalizedAlias().contains(norm)))
                .limit(5)
                .map(a -> Map.<String, Object>of("id", a.getId(), "name", a.getCanonicalName(),
                        "subtitle", a.getArtistType() + " • " + String.join(", ", parseStringList(a.getGenresJson())),
                        "artistType", a.getArtistType()))
                .toList();

        List<NightlifeEvent> activeEvents = eventRepository.findByActiveTrueOrderByStartDateTimeAsc().stream()
                .filter(e -> allowedVenueIds.contains(e.getVenueId()) && !"CANCELLED".equalsIgnoreCase(e.getStatus()))
                .toList();

        List<Map<String, Object>> eventMatches = activeEvents.stream()
                .filter(e -> normalizeText(e.getTitle()).contains(norm))
                .limit(5)
                .map(e -> Map.<String, Object>of("id", e.getId(), "slug", e.getSlug(), "title", e.getTitle(),
                        "subtitle", e.getEventDate().toString() + " • " + e.getEventType().replace('_', ' ')))
                .toList();

        Set<String> allGenres = new LinkedHashSet<>();
        for (NightlifeEvent e : activeEvents) {
            for (String g : parseStringList(e.getMusicGenresJson())) {
                if (normalizeText(g).contains(norm)) allGenres.add(g);
            }
        }
        return Map.of("venues", venueMatches, "artists", artistMatches,
                "events", eventMatches, "genres", allGenres.stream().limit(5).toList());
    }

    public Map<String, Object> searchArtists(String query, String city) {
        String normQuery = normalizeText(query);
        if (normQuery.isEmpty()) {
            List<Artist> allArtists = artistRepository.findAll();
            return Map.of("artists", allArtists.stream().map(this::toArtistDto).collect(Collectors.toList()), "performances", Collections.emptyList());
        }

        List<Artist> allArtists = artistRepository.findAll();
        List<ArtistAlias> allAliases = artistAliasRepository.findAll();
        Map<String, List<ArtistAlias>> aliasMap = allAliases.stream().collect(Collectors.groupingBy(ArtistAlias::getArtistId));

        List<Artist> matchedArtists = new ArrayList<>();
        for (Artist a : allArtists) {
            boolean matchesName = a.getNormalizedName().contains(normQuery) || levenshteinClose(a.getNormalizedName(), normQuery);
            boolean matchesAlias = aliasMap.getOrDefault(a.getId(), Collections.emptyList()).stream()
                    .anyMatch(al -> al.getNormalizedAlias().contains(normQuery) || levenshteinClose(al.getNormalizedAlias(), normQuery));
            if (matchesName || matchesAlias) {
                matchedArtists.add(a);
            }
        }

        if (matchedArtists.isEmpty()) {
            return Map.of("artists", Collections.emptyList(), "performances", Collections.emptyList());
        }

        List<String> artistIds = matchedArtists.stream().map(Artist::getId).collect(Collectors.toList());
        List<EventPerformance> perfs = performanceRepository.findByArtistIdIn(artistIds);
        Map<String, NightlifeEvent> eventMap = eventRepository.findAll().stream()
                .collect(Collectors.toMap(NightlifeEvent::getId, e -> e));
        Map<String, NightlifeVenue> venueMap = venueRepository.findAll().stream()
                .collect(Collectors.toMap(NightlifeVenue::getId, v -> v));
        Map<String, Artist> artistById = matchedArtists.stream().collect(Collectors.toMap(Artist::getId, a -> a));

        List<Map<String, Object>> performanceDtos = new ArrayList<>();
        for (EventPerformance perf : perfs) {
            NightlifeEvent ev = eventMap.get(perf.getEventId());
            if (ev == null || !ev.isActive()) continue;
            NightlifeVenue venue = venueMap.get(ev.getVenueId());
            if (venue == null || !venue.isActive()) continue;
            if (city != null && !city.isBlank() && !"all".equalsIgnoreCase(city) && !venue.getCity().equalsIgnoreCase(city.trim())) {
                continue;
            }
            Artist artist = artistById.get(perf.getArtistId());
            List<NightlifeTicketTier> tiers = ticketTierRepository.findByEventIdAndActiveTrueOrderByPriceAsc(ev.getId());

            Map<String, Object> dto = new LinkedHashMap<>();
            dto.put("performanceId", perf.getId());
            dto.put("artistId", artist.getId());
            dto.put("artistName", artist.getCanonicalName());
            dto.put("artistType", artist.getArtistType());
            dto.put("artistImage", artist.getImageUrl());
            dto.put("aliases", aliasMap.getOrDefault(artist.getId(), Collections.emptyList()).stream().map(ArtistAlias::getAliasName).toList());
            dto.put("genres", parseStringList(artist.getGenresJson()));
            dto.put("venueId", venue.getId());
            dto.put("venueSlug", venue.getSlug());
            dto.put("venueName", venue.getName());
            dto.put("locality", venue.getLocality());
            dto.put("city", venue.getCity());
            dto.put("eventId", ev.getId());
            dto.put("eventSlug", ev.getSlug());
            dto.put("eventTitle", ev.getTitle());
            dto.put("eventDate", ev.getEventDate().toString());
            dto.put("eventStatus", ev.getStatus());
            dto.put("doorsOpenTime", ev.getDoorsOpenTime().toString());
            dto.put("setStartTime", perf.getSetStartTime().toString());
            dto.put("setEndTime", perf.getSetEndTime().toString());
            dto.put("stageName", perf.getStageName());
            dto.put("setTitle", perf.getSetTitle());
            dto.put("timezone", ev.getTimezone());
            dto.put("lastUpdatedAt", ev.getLastUpdatedAt() != null ? ev.getLastUpdatedAt().toString() : null);
            dto.put("ticketOptions", tiers.stream().map(this::toTierDto).collect(Collectors.toList()));
            dto.put("availableTickets", tiers.stream().mapToInt(NightlifeTicketTier::getNetAvailable).sum());
            dto.put("bookingOpen", "UPCOMING".equalsIgnoreCase(ev.getStatus()) || "LIVE_NOW".equalsIgnoreCase(ev.getStatus()));
            performanceDtos.add(dto);
        }

        performanceDtos.sort(Comparator.comparing(m -> String.valueOf(m.get("setStartTime"))));

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("query", query);
        res.put("artists", matchedArtists.stream().map(this::toArtistDto).collect(Collectors.toList()));
        res.put("performances", performanceDtos);
        return res;
    }

    @Transactional(transactionManager = "eventsTransactionManager")
    public Map<String, Object> getVenueDetails(String slugOrId, String userIdentifier) {
        NightlifeVenue venue = venueRepository.findBySlug(slugOrId)
                .or(() -> venueRepository.findById(slugOrId))
                .filter(v -> v.isActive() && "APPROVED".equalsIgnoreCase(v.getApprovalStatus()))
                .orElseThrow(() -> new IllegalArgumentException("Venue not found or awaiting approval: " + slugOrId));

        // Record real view engagement
        venue.setViewCount((venue.getViewCount() != null ? venue.getViewCount() : 0L) + 1);
        venueRepository.save(venue);
        engagementRepository.save(new NightlifeEngagementEvent(venue.getId(), null, "VIEW", userIdentifier));

        List<NightlifeEvent> allEvents = eventRepository.findByVenueIdAndActiveTrueOrderByStartDateTimeAsc(venue.getId());
        ZoneId zone = ZoneId.of(venue.getTimezone() != null ? venue.getTimezone() : "Asia/Kolkata");
        LocalDateTime now = LocalDateTime.now(zone);
        LocalDate today = now.toLocalDate();

        List<Map<String, Object>> currentEvents = new ArrayList<>();
        List<Map<String, Object>> upcomingEvents = new ArrayList<>();
        List<Map<String, Object>> futureEvents = new ArrayList<>();
        List<Map<String, Object>> pastEvents = new ArrayList<>();

        for (NightlifeEvent ev : allEvents) {
            Map<String, Object> evDto = buildEventDetailDto(ev, venue);
            if ("COMPLETED".equalsIgnoreCase(ev.getStatus()) || ev.getEndDateTime().isBefore(now)) {
                pastEvents.add(evDto);
            } else if (ev.getEventDate().equals(today) || "LIVE_NOW".equalsIgnoreCase(ev.getStatus())) {
                currentEvents.add(evDto);
            } else if (!ev.getEventDate().isAfter(today.plusDays(7))) {
                upcomingEvents.add(evDto);
            } else {
                futureEvents.add(evDto);
            }
        }

        // Calculate open/closed status from operating hours in venue timezone
        boolean isOpenNow = isVenueOpenNow(venue, now.toLocalTime());

        Map<String, Object> dto = toVenueDetailMap(venue);
        dto.put("isOpenNow", isOpenNow);
        dto.put("timeline", Map.of(
                "current", currentEvents,
                "upcoming", upcomingEvents,
                "future", futureEvents,
                "past", pastEvents
        ));
        dto.put("events", allEvents.stream().map(e -> buildEventDetailDto(e, venue)).collect(Collectors.toList()));
        return dto;
    }

    @Transactional(transactionManager = "eventsTransactionManager")
    public Map<String, Object> getEventDetails(String slugOrId, String userIdentifier) {
        NightlifeEvent ev = eventRepository.findBySlug(slugOrId)
                .or(() -> eventRepository.findById(slugOrId))
                .filter(NightlifeEvent::isActive)
                .orElseThrow(() -> new IllegalArgumentException("Nightlife event not found: " + slugOrId));

        NightlifeVenue venue = venueRepository.findById(ev.getVenueId())
                .orElseThrow(() -> new IllegalArgumentException("Venue not found for event"));

        ev.setViewCount((ev.getViewCount() != null ? ev.getViewCount() : 0L) + 1);
        eventRepository.save(ev);
        engagementRepository.save(new NightlifeEngagementEvent(venue.getId(), ev.getId(), "VIEW", userIdentifier));

        Map<String, Object> dto = buildEventDetailDto(ev, venue);
        dto.put("venueDetails", toVenueDetailMap(venue));
        return dto;
    }

    @Transactional(transactionManager = "eventsTransactionManager")
    public Map<String, Object> recordVenueSave(String venueId, boolean saved, String userIdentifier) {
        NightlifeVenue venue = venueRepository.findById(venueId)
                .orElseThrow(() -> new IllegalArgumentException("Venue not found: " + venueId));
        long current = venue.getSaveCount() != null ? venue.getSaveCount() : 0L;
        venue.setSaveCount(saved ? current + 1 : Math.max(0L, current - 1));
        venueRepository.save(venue);
        if (saved) {
            engagementRepository.save(new NightlifeEngagementEvent(venueId, null, "SAVE", userIdentifier));
        }
        return Map.of("venueId", venueId, "saveCount", venue.getSaveCount());
    }

    @Transactional(transactionManager = "eventsTransactionManager")
    public Map<String, Object> updateEventAndNotify(String eventId, Map<String, Object> updates, String actorId, String actorRole) {
        NightlifeEvent ev = eventRepository.findById(eventId)
                .orElseThrow(() -> new IllegalArgumentException("Nightlife event not found: " + eventId));
        NightlifeVenue venue = venueRepository.findById(ev.getVenueId()).orElse(null);

        if (!"ADMIN".equalsIgnoreCase(actorRole)) {
            if (!"ORGANIZER".equalsIgnoreCase(actorRole)) {
                throw new SecurityException("Only venue organizers or admins can modify event schedules or pricing.");
            }
            if (venue == null || venue.getOwnerMobile() == null || !venue.getOwnerMobile().equals(actorId)) {
                throw new SecurityException("You do not own this venue and cannot edit its events.");
            }
        }

        List<String> changes = new ArrayList<>();
        if (updates.get("title") instanceof String s && !s.isBlank()) {
            ev.setTitle(s.trim());
            changes.add("Event title updated to " + s.trim());
        }
        if (updates.get("status") instanceof String s && !s.isBlank()) {
            String newStatus = s.trim().toUpperCase(Locale.ROOT);
            if (!newStatus.equals(ev.getStatus())) {
                ev.setStatus(newStatus);
                changes.add("Event status changed to " + newStatus);
            }
        }
        if (updates.get("doorsOpenTime") instanceof String s && !s.isBlank()) {
            ev.setDoorsOpenTime(LocalTime.parse(s.trim()));
            changes.add("Doors open time updated to " + s.trim());
        }
        if (updates.get("entryCutoffTime") instanceof String s && !s.isBlank()) {
            ev.setEntryCutoffTime(LocalTime.parse(s.trim()));
            changes.add("Entry cutoff updated to " + s.trim());
        }
        if (updates.get("rules") instanceof String s) {
            ev.setRules(s);
            changes.add("Venue entry rules updated");
        }
        if (updates.get("tierPriceUpdates") instanceof List<?> tierUpdates) {
            for (Object item : tierUpdates) {
                if (item instanceof Map<?, ?> tm) {
                    String tierId = String.valueOf(tm.get("tierId"));
                    Object priceObj = tm.get("price");
                    if (priceObj instanceof Number num) {
                        ticketTierRepository.findById(tierId).ifPresent(t -> {
                            t.setPrice(BigDecimal.valueOf(num.doubleValue()));
                            ticketTierRepository.save(t);
                            changes.add("Price updated for " + t.getName() + " to INR " + num.intValue());
                        });
                    }
                }
            }
        }

        ev.setLastUpdatedAt(LocalDateTime.now());
        eventRepository.save(ev);

        auditService.record("NIGHTLIFE_EVENT", ev.getId(), "SCHEDULE_OR_DETAILS_UPDATED", actorId, actorRole, Map.of("changes", changes));

        // Notify ONLY affected booking holders for this specific event
        int notifiedCount = 0;
        if (!changes.isEmpty()) {
            List<BookingOrder> affected = bookingOrderRepository.findByEventIdAndBookingStatus(ev.getId(), "CONFIRMED");
            Set<String> notifiedMobiles = new HashSet<>();
            String summaryMsg = String.join("; ", changes);
            String venueName = venue != null ? venue.getName() : "Nightlife Venue";

            for (BookingOrder order : affected) {
                String mobile = order.getUserMobile() != null && !order.getUserMobile().isBlank()
                        ? order.getUserMobile()
                        : order.getAttendeePhone();
                if (mobile != null && !mobile.isBlank() && notifiedMobiles.add(mobile)) {
                    notificationBridgeService.sendNotification(
                            mobile,
                            "Schedule Update: " + ev.getTitle(),
                            venueName + " updated your event (" + order.getBookingReference() + "): " + summaryMsg,
                            "NIGHTLIFE_SCHEDULE_CHANGE"
                    );
                    notifiedCount++;
                }
            }
        }

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("event", buildEventDetailDto(ev, venue));
        res.put("changes", changes);
        res.put("affectedHoldersNotified", notifiedCount);
        res.put("lastUpdatedAt", ev.getLastUpdatedAt().toString());
        return res;
    }

    // ==================== Helper Builders ====================

    private Map<String, Object> buildVenueCardDto(
            NightlifeVenue venue,
            NightlifeEvent nextEvent,
            List<NightlifeTicketTier> nextTiers,
            List<NightlifeTableCategory> nextTables,
            Map<String, List<EventPerformance>> perfsByEvent,
            Map<String, Artist> artistMap,
            Double distanceKm,
            String distanceOriginLabel,
            boolean hasActiveSponsoredListing,
            BigDecimal minTicketPrice,
            BigDecimal minTableFee,
            int availableTickets,
            int availableTables,
            double trendScore,
            boolean trendingQualified,
            double bayesianScore,
            boolean topRatedQualified,
            int matchingEventCount) {

        Map<String, Object> card = new LinkedHashMap<>();
        card.put("id", venue.getId());
        card.put("slug", venue.getSlug());
        card.put("name", venue.getName());
        card.put("venueType", venue.getVenueType());
        card.put("setting", venue.getSetting());
        card.put("city", venue.getCity());
        card.put("locality", venue.getLocality());
        card.put("address", venue.getAddress());
        card.put("latitude", venue.getLatitude());
        card.put("longitude", venue.getLongitude());
        card.put("distanceKm", distanceKm);
        card.put("distanceOriginLabel", distanceOriginLabel);
        card.put("timezone", venue.getTimezone());
        card.put("coverImageUrl", venue.getCoverImageUrl());
        card.put("bannerImageUrl", venue.getBannerImageUrl());
        card.put("verified", venue.isVerified());
        card.put("featured", venue.isFeatured());
        card.put("sponsored", hasActiveSponsoredListing);
        card.put("averageRating", round1(venue.getAverageRating()));
        card.put("reviewCount", venue.getReviewCount());
        card.put("bayesianScore", Math.round(bayesianScore * 100.0) / 100.0);
        card.put("topRatedQualified", topRatedQualified);
        card.put("trendingScore", Math.round(trendScore * 10.0) / 10.0);
        card.put("trendingQualified", trendingQualified);
        card.put("startingPrice", minTicketPrice.intValue());
        card.put("minTableReservationFee", minTableFee != null ? minTableFee.intValue() : null);
        card.put("availableTickets", availableTickets);
        card.put("availableTables", availableTables);
        card.put("facilities", parseStringList(venue.getFacilitiesJson()));
        card.put("accessibilityFeatures", parseStringList(venue.getAccessibilityFeaturesJson()));
        card.put("vibeTags", parseStringList(venue.getVibeTagsJson()));
        card.put("ageEligibility", venue.getAgeEligibility());
        card.put("familyFriendlyConfirmed", venue.isFamilyFriendlyConfirmed());
        card.put("openTime", venue.getOpenTime());
        card.put("closeTime", venue.getCloseTime());
        card.put("matchingEventCount", matchingEventCount);
        card.put("lastUpdatedAt", venue.getLastUpdatedAt() != null ? venue.getLastUpdatedAt().toString() : null);

        if (nextEvent != null) {
            List<EventPerformance> perfs = perfsByEvent.getOrDefault(nextEvent.getId(), Collections.emptyList());
            List<Map<String, Object>> perfSummaries = perfs.stream().map(p -> {
                Artist a = artistMap.get(p.getArtistId());
                Map<String, Object> pm = new LinkedHashMap<>();
                pm.put("artistId", p.getArtistId());
                pm.put("artistName", a != null ? a.getCanonicalName() : "Resident Artist");
                pm.put("artistType", a != null ? a.getArtistType() : "DJ");
                pm.put("setTitle", p.getSetTitle());
                pm.put("setStartTime", p.getSetStartTime().toString());
                pm.put("setEndTime", p.getSetEndTime().toString());
                pm.put("headliner", p.isHeadliner());
                return pm;
            }).collect(Collectors.toList());

            Map<String, Object> nextEvMap = new LinkedHashMap<>();
            nextEvMap.put("id", nextEvent.getId());
            nextEvMap.put("slug", nextEvent.getSlug());
            nextEvMap.put("title", nextEvent.getTitle());
            nextEvMap.put("eventType", nextEvent.getEventType());
            nextEvMap.put("setting", nextEvent.getSetting());
            nextEvMap.put("eventDate", nextEvent.getEventDate().toString());
            nextEvMap.put("doorsOpenTime", nextEvent.getDoorsOpenTime().toString());
            nextEvMap.put("startDateTime", nextEvent.getStartDateTime().toString());
            nextEvMap.put("endDateTime", nextEvent.getEndDateTime().toString());
            nextEvMap.put("entryCutoffTime", nextEvent.getEntryCutoffTime() != null ? nextEvent.getEntryCutoffTime().toString() : null);
            nextEvMap.put("status", nextEvent.getStatus());
            nextEvMap.put("musicGenres", parseStringList(nextEvent.getMusicGenresJson()));
            nextEvMap.put("audiences", parseStringList(nextEvent.getAudiencesJson()));
            nextEvMap.put("averageRating", round1(nextEvent.getAverageRating()));
            nextEvMap.put("reviewCount", nextEvent.getReviewCount());
            nextEvMap.put("performances", perfSummaries);
            card.put("nextEvent", nextEvMap);
            card.put("nextEventStartTime", nextEvent.getStartDateTime().toString());
        } else {
            card.put("nextEvent", null);
            card.put("nextEventStartTime", "9999-12-31");
        }
        return card;
    }

    public Map<String, Object> buildEventDetailDto(NightlifeEvent ev, NightlifeVenue venue) {
        List<EventPerformance> perfs = performanceRepository.findByEventIdOrderByDisplayOrderAsc(ev.getId());
        Map<String, Artist> artistMap = artistRepository.findAll().stream().collect(Collectors.toMap(Artist::getId, a -> a));
        List<NightlifeTicketTier> tiers = ticketTierRepository.findByEventIdAndActiveTrueOrderByPriceAsc(ev.getId());
        List<NightlifeTableCategory> tables = tableCategoryRepository.findByEventIdAndActiveTrueOrderByReservationFeeAsc(ev.getId());

        Map<String, Object> dto = new LinkedHashMap<>();
        dto.put("id", ev.getId());
        dto.put("slug", ev.getSlug());
        dto.put("venueId", ev.getVenueId());
        dto.put("venueName", venue != null ? venue.getName() : "");
        dto.put("venueSlug", venue != null ? venue.getSlug() : "");
        dto.put("city", venue != null ? venue.getCity() : "");
        dto.put("locality", venue != null ? venue.getLocality() : "");
        dto.put("title", ev.getTitle());
        dto.put("description", ev.getDescription());
        dto.put("eventType", ev.getEventType());
        dto.put("setting", ev.getSetting());
        dto.put("audiences", parseStringList(ev.getAudiencesJson()));
        dto.put("musicGenres", parseStringList(ev.getMusicGenresJson()));
        dto.put("eventDate", ev.getEventDate().toString());
        dto.put("doorsOpenTime", ev.getDoorsOpenTime().toString());
        dto.put("startDateTime", ev.getStartDateTime().toString());
        dto.put("endDateTime", ev.getEndDateTime().toString());
        dto.put("entryCutoffTime", ev.getEntryCutoffTime() != null ? ev.getEntryCutoffTime().toString() : null);
        dto.put("bookingCutoffDateTime", ev.getBookingCutoffDateTime() != null ? ev.getBookingCutoffDateTime().toString() : null);
        dto.put("timezone", ev.getTimezone());
        dto.put("status", ev.getStatus());
        dto.put("ageEligibility", ev.getAgeEligibility());
        dto.put("rules", ev.getRules());
        dto.put("coverImageUrl", ev.getCoverImageUrl());
        dto.put("bannerImageUrl", ev.getBannerImageUrl());
        dto.put("featured", ev.isFeatured());
        dto.put("averageRating", round1(ev.getAverageRating()));
        dto.put("reviewCount", ev.getReviewCount());
        dto.put("lastUpdatedAt", ev.getLastUpdatedAt() != null ? ev.getLastUpdatedAt().toString() : null);

        List<Map<String, Object>> perfDtos = perfs.stream().map(p -> {
            Artist a = artistMap.get(p.getArtistId());
            Map<String, Object> pm = new LinkedHashMap<>();
            pm.put("id", p.getId());
            pm.put("artistId", p.getArtistId());
            pm.put("artistName", a != null ? a.getCanonicalName() : "Artist");
            pm.put("artistType", a != null ? a.getArtistType() : "DJ");
            pm.put("artistImage", a != null ? a.getImageUrl() : null);
            pm.put("genres", a != null ? parseStringList(a.getGenresJson()) : Collections.emptyList());
            pm.put("stageName", p.getStageName());
            pm.put("setTitle", p.getSetTitle());
            pm.put("setStartTime", p.getSetStartTime().toString());
            pm.put("setEndTime", p.getSetEndTime().toString());
            pm.put("headliner", p.isHeadliner());
            return pm;
        }).collect(Collectors.toList());

        dto.put("performances", perfDtos);
        dto.put("ticketTiers", tiers.stream().map(this::toTierDto).collect(Collectors.toList()));
        dto.put("tableCategories", tables.stream().map(this::toTableDto).collect(Collectors.toList()));
        dto.put("availableTickets", tiers.stream().mapToInt(NightlifeTicketTier::getNetAvailable).sum());
        dto.put("availableTables", tables.stream().mapToInt(NightlifeTableCategory::getNetAvailableTables).sum());
        return dto;
    }

    private Map<String, Object> toVenueDetailMap(NightlifeVenue v) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", v.getId());
        m.put("slug", v.getSlug());
        m.put("name", v.getName());
        m.put("venueType", v.getVenueType());
        m.put("setting", v.getSetting());
        m.put("description", v.getDescription());
        m.put("city", v.getCity());
        m.put("locality", v.getLocality());
        m.put("address", v.getAddress());
        m.put("latitude", v.getLatitude());
        m.put("longitude", v.getLongitude());
        m.put("timezone", v.getTimezone());
        m.put("coverImageUrl", v.getCoverImageUrl());
        m.put("bannerImageUrl", v.getBannerImageUrl());
        m.put("gallery", parseJsonList(v.getGalleryJson()));
        m.put("facilities", parseStringList(v.getFacilitiesJson()));
        m.put("accessibilityFeatures", parseStringList(v.getAccessibilityFeaturesJson()));
        m.put("vibeTags", parseStringList(v.getVibeTagsJson()));
        m.put("operatingHours", parseJsonObject(v.getOperatingHoursJson()));
        m.put("openTime", v.getOpenTime());
        m.put("closeTime", v.getCloseTime());
        m.put("priceRangeTier", v.getPriceRangeTier());
        m.put("minEntryPrice", v.getMinEntryPrice());
        m.put("ageEligibility", v.getAgeEligibility());
        m.put("familyFriendlyConfirmed", v.isFamilyFriendlyConfirmed());
        m.put("dressCode", v.getDressCode());
        m.put("entryPolicy", v.getEntryPolicy());
        m.put("reservationConditions", v.getReservationConditions());
        m.put("cancellationPolicy", v.getCancellationPolicy());
        m.put("contactPhone", v.getContactPhone());
        m.put("contactEmail", v.getContactEmail());
        m.put("websiteUrl", v.getWebsiteUrl());
        m.put("instagramHandle", v.getInstagramHandle());
        m.put("verified", v.isVerified());
        m.put("featured", v.isFeatured());
        m.put("sponsored", v.isSponsored());
        m.put("approvalStatus", v.getApprovalStatus());
        m.put("videoUrls", parseStringList(v.getVideoUrlsJson()));
        m.put("averageRating", round1(v.getAverageRating()));
        m.put("reviewCount", v.getReviewCount());
        m.put("venueSuppliedInfo", v.isVenueSuppliedInfo());
        m.put("lastUpdatedAt", v.getLastUpdatedAt() != null ? v.getLastUpdatedAt().toString() : null);
        return m;
    }

    private Map<String, Object> toArtistDto(Artist a) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", a.getId());
        m.put("canonicalName", a.getCanonicalName());
        m.put("artistType", a.getArtistType());
        m.put("genres", parseStringList(a.getGenresJson()));
        m.put("bio", a.getBio());
        m.put("imageUrl", a.getImageUrl());
        m.put("originCity", a.getOriginCity());
        m.put("verified", a.isVerified());
        return m;
    }

    public Map<String, Object> toTierDto(NightlifeTicketTier t) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", t.getId());
        m.put("eventId", t.getEventId());
        m.put("name", t.getName());
        m.put("bookingType", t.getBookingType());
        m.put("description", t.getDescription());
        m.put("price", t.getPrice());
        m.put("guestsPerUnit", t.getGuestsPerUnit());
        m.put("minQuantity", t.getMinQuantity());
        m.put("maxPerOrder", t.getMaxPerOrder());
        m.put("totalQuantity", t.getTotalQuantity());
        m.put("availableQuantity", t.getNetAvailable());
        m.put("inclusions", parseStringList(t.getInclusionsJson()));
        m.put("conditions", t.getConditions());
        m.put("ageRequirement", t.getAgeRequirement());
        m.put("badge", t.getBadge());
        return m;
    }

    public Map<String, Object> toTableDto(NightlifeTableCategory tbl) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", tbl.getId());
        m.put("eventId", tbl.getEventId());
        m.put("venueId", tbl.getVenueId());
        m.put("name", tbl.getName());
        m.put("settingZone", tbl.getSettingZone());
        m.put("minGuests", tbl.getMinGuests());
        m.put("maxGuests", tbl.getMaxGuests());
        m.put("reservationFee", tbl.getReservationFee());
        m.put("minimumSpend", tbl.getMinimumSpend());
        m.put("entryTicketsIncluded", tbl.getEntryTicketsIncluded());
        m.put("inclusions", parseStringList(tbl.getInclusionsJson()));
        m.put("conditions", tbl.getConditions());
        m.put("totalTables", tbl.getTotalTables());
        m.put("availableTables", tbl.getNetAvailableTables());
        return m;
    }

    private boolean matchesChip(String chip, NightlifeVenue venue, List<NightlifeEvent> events) {
        return switch (chip.toLowerCase(Locale.ROOT)) {
            case "pubs" -> "PUB".equalsIgnoreCase(venue.getVenueType()) || "BREWERY".equalsIgnoreCase(venue.getVenueType());
            case "lounges" -> "LOUNGE".equalsIgnoreCase(venue.getVenueType());
            case "nightclubs" -> "NIGHTCLUB".equalsIgnoreCase(venue.getVenueType());
            case "rooftop-venues", "rooftop" -> "ROOFTOP".equalsIgnoreCase(venue.getSetting()) || "TERRACE".equalsIgnoreCase(venue.getSetting());
            case "live-music" -> events.stream().anyMatch(e -> "LIVE_MUSIC".equalsIgnoreCase(e.getEventType()));
            case "dj-nights" -> events.stream().anyMatch(e -> "DJ_NIGHT".equalsIgnoreCase(e.getEventType()));
            case "themed-parties" -> events.stream().anyMatch(e -> "THEMED_PARTY".equalsIgnoreCase(e.getEventType()));
            case "special-celebrations" -> events.stream().anyMatch(e -> "SPECIAL_CELEBRATION".equalsIgnoreCase(e.getEventType()));
            case "private-event-venues" -> "PRIVATE_EVENT_VENUE".equalsIgnoreCase(venue.getVenueType());
            default -> true;
        };
    }

    private boolean matchesDateFilter(LocalDate eventDate, String dateFilter, String dateFrom, String dateTo, LocalDate today) {
        if (dateFrom != null && !dateFrom.isBlank()) {
            try {
                if (eventDate.isBefore(LocalDate.parse(dateFrom))) return false;
            } catch (Exception ignored) {}
        }
        if (dateTo != null && !dateTo.isBlank()) {
            try {
                if (eventDate.isAfter(LocalDate.parse(dateTo))) return false;
            } catch (Exception ignored) {}
        }
        if (dateFilter == null || dateFilter.isBlank() || "all".equalsIgnoreCase(dateFilter)) {
            return true;
        }
        return switch (dateFilter.toLowerCase(Locale.ROOT)) {
            case "today" -> eventDate.equals(today);
            case "tomorrow" -> eventDate.equals(today.plusDays(1));
            case "this-weekend" -> !eventDate.isBefore(today) && !eventDate.isAfter(today.plusDays(3));
            case "next-week" -> !eventDate.isBefore(today) && !eventDate.isAfter(today.plusDays(7));
            default -> true;
        };
    }

    private boolean isVenueOpenNow(NightlifeVenue venue, LocalTime nowTime) {
        try {
            if (venue.getOpenTime() == null || venue.getCloseTime() == null) return true;
            LocalTime open = LocalTime.parse(venue.getOpenTime());
            LocalTime close = LocalTime.parse(venue.getCloseTime());
            if (close.isBefore(open)) {
                return !nowTime.isBefore(open) || !nowTime.isAfter(close);
            }
            return !nowTime.isBefore(open) && !nowTime.isAfter(close);
        } catch (Exception ex) {
            return true;
        }
    }

    private boolean levenshteinClose(String a, String b) {
        if (a == null || b == null || b.length() < 4) return false;
        String[] tokens = a.split("\\s+");
        for (String tok : tokens) {
            if (Math.abs(tok.length() - b.length()) <= 1 && levenshteinDistance(tok, b) <= 1) {
                return true;
            }
        }
        return false;
    }

    private int levenshteinDistance(String s1, String s2) {
        int[][] dp = new int[s1.length() + 1][s2.length() + 1];
        for (int i = 0; i <= s1.length(); i++) dp[i][0] = i;
        for (int j = 0; j <= s2.length(); j++) dp[0][j] = j;
        for (int i = 1; i <= s1.length(); i++) {
            for (int j = 1; j <= s2.length(); j++) {
                int cost = s1.charAt(i - 1) == s2.charAt(j - 1) ? 0 : 1;
                dp[i][j] = Math.min(Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1), dp[i - 1][j - 1] + cost);
            }
        }
        return dp[s1.length()][s2.length()];
    }

    private List<String> parseStringList(String json) {
        if (json == null || json.isBlank()) return Collections.emptyList();
        try {
            return objectMapper.readValue(json, new TypeReference<List<String>>() {});
        } catch (Exception ex) {
            return Collections.emptyList();
        }
    }

    private List<?> parseJsonList(String json) {
        if (json == null || json.isBlank()) return Collections.emptyList();
        try {
            return objectMapper.readValue(json, new TypeReference<List<Object>>() {});
        } catch (Exception ex) {
            return Collections.emptyList();
        }
    }

    private Map<?, ?> parseJsonObject(String json) {
        if (json == null || json.isBlank()) return Collections.emptyMap();
        try {
            return objectMapper.readValue(json, new TypeReference<Map<String, Object>>() {});
        } catch (Exception ex) {
            return Collections.emptyMap();
        }
    }

    private boolean hasNonEmpty(String s) {
        return s != null && !s.isBlank() && !"all".equalsIgnoreCase(s);
    }

    private Double parseDoubleOrNull(String s) {
        if (s == null || s.isBlank()) return null;
        try { return Double.parseDouble(s.trim()); } catch (Exception e) { return null; }
    }

    private int parseIntOrDefault(String s, int def) {
        if (s == null || s.isBlank()) return def;
        try { return Integer.parseInt(s.trim()); } catch (Exception e) { return def; }
    }

    private double round1(Double d) {
        if (d == null) return 0.0;
        return Math.round(d * 10.0) / 10.0;
    }
}

