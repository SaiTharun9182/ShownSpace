package com.payment.gateway.service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.*;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.payment.gateway.entity.*;
import com.payment.gateway.repository.*;

@Service
public class NightlifeManagementService {

    private final NightlifeVenueRepository venueRepository;
    private final NightlifeEventRepository eventRepository;
    private final ArtistRepository artistRepository;
    private final ArtistAliasRepository artistAliasRepository;
    private final EventPerformanceRepository performanceRepository;
    private final NightlifeTicketTierRepository ticketTierRepository;
    private final NightlifeTableCategoryRepository tableCategoryRepository;
    private final BookingOrderRepository bookingOrderRepository;
    private final PaymentRepository paymentRepository;
    private final DigitalPassRepository digitalPassRepository;
    private final PassCheckInLogRepository checkInLogRepository;
    private final NightlifeReviewRepository reviewRepository;
    private final VenueStaffAssignmentRepository staffAssignmentRepository;
    private final SponsoredListingRepository sponsoredListingRepository;
    private final AuditLogRepository auditLogRepository;
    private final NotificationBridgeService notificationBridgeService;
    private final AuditService auditService;
    private final NightlifeReviewService reviewService;
    private final NightlifeService nightlifeService;
    private final ObjectMapper objectMapper;

    public NightlifeManagementService(
            NightlifeVenueRepository venueRepository,
            NightlifeEventRepository eventRepository,
            ArtistRepository artistRepository,
            ArtistAliasRepository artistAliasRepository,
            EventPerformanceRepository performanceRepository,
            NightlifeTicketTierRepository ticketTierRepository,
            NightlifeTableCategoryRepository tableCategoryRepository,
            BookingOrderRepository bookingOrderRepository,
            PaymentRepository paymentRepository,
            DigitalPassRepository digitalPassRepository,
            PassCheckInLogRepository checkInLogRepository,
            NightlifeReviewRepository reviewRepository,
            VenueStaffAssignmentRepository staffAssignmentRepository,
            SponsoredListingRepository sponsoredListingRepository,
            AuditLogRepository auditLogRepository,
            NotificationBridgeService notificationBridgeService,
            AuditService auditService,
            NightlifeReviewService reviewService,
            NightlifeService nightlifeService,
            ObjectMapper objectMapper) {
        this.venueRepository = venueRepository;
        this.eventRepository = eventRepository;
        this.artistRepository = artistRepository;
        this.artistAliasRepository = artistAliasRepository;
        this.performanceRepository = performanceRepository;
        this.ticketTierRepository = ticketTierRepository;
        this.tableCategoryRepository = tableCategoryRepository;
        this.bookingOrderRepository = bookingOrderRepository;
        this.paymentRepository = paymentRepository;
        this.digitalPassRepository = digitalPassRepository;
        this.checkInLogRepository = checkInLogRepository;
        this.reviewRepository = reviewRepository;
        this.staffAssignmentRepository = staffAssignmentRepository;
        this.sponsoredListingRepository = sponsoredListingRepository;
        this.auditLogRepository = auditLogRepository;
        this.notificationBridgeService = notificationBridgeService;
        this.auditService = auditService;
        this.reviewService = reviewService;
        this.nightlifeService = nightlifeService;
        this.objectMapper = objectMapper;
    }

    private void assertOrganizerOrAdminVenueAccess(NightlifeVenue venue, String actorMobile, String actorRole) {
        if ("ADMIN".equalsIgnoreCase(actorRole)) {
            return;
        }
        if (!"ORGANIZER".equalsIgnoreCase(actorRole)) {
            throw new SecurityException("Organizer or Admin role required.");
        }
        if (venue.getOwnerMobile() == null || !venue.getOwnerMobile().equals(actorMobile)) {
            throw new SecurityException("Access denied: you do not own venue " + venue.getName());
        }
    }

    public List<Map<String, Object>> getStaffAssignedVenues(String staffMobile, boolean isAdmin) {
        List<NightlifeVenue> venues;
        if (isAdmin) {
            venues = venueRepository.findByActiveTrue();
        } else {
            Set<String> allowedIds = staffAssignmentRepository.findByStaffMobileAndActiveTrue(staffMobile).stream()
                    .map(VenueStaffAssignment::getVenueId)
                    .collect(Collectors.toSet());
            venues = venueRepository.findAllById(allowedIds).stream().filter(NightlifeVenue::isActive).toList();
        }
        return venues.stream().map(v -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", v.getId());
            m.put("slug", v.getSlug());
            m.put("name", v.getName());
            m.put("city", v.getCity());
            m.put("locality", v.getLocality());
            return m;
        }).collect(Collectors.toList());
    }

    // ==================== ORGANIZER VENUES & EVENTS ====================

    public List<Map<String, Object>> getOrganizerVenues(String actorMobile, String actorRole) {
        List<NightlifeVenue> venues = "ADMIN".equalsIgnoreCase(actorRole)
                ? venueRepository.findAll()
                : venueRepository.findByOwnerMobileOrderByCreatedAtDesc(actorMobile);

        return venues.stream().map(v -> toManagedVenueDto(v, true)).collect(Collectors.toList());
    }

    @Transactional(transactionManager = "eventsTransactionManager")
    public Map<String, Object> createVenue(Map<String, Object> req, String actorMobile, String actorRole) {
        String name = str(req.get("name"));
        String venueType = str(req.get("venueType"));
        String setting = str(req.get("setting"));
        String city = str(req.get("city"));
        String locality = str(req.get("locality"));
        String address = str(req.get("address"));

        if (name.isBlank() || venueType.isBlank() || setting.isBlank() || city.isBlank() || locality.isBlank()) {
            throw new IllegalArgumentException("Venue name, venueType, setting, city, and locality are required.");
        }

        String id = "nl-ven-" + UUID.randomUUID().toString().replace("-", "").substring(0, 8);
        String slug = slugify(name + "-" + locality) + "-" + id.substring(7);

        NightlifeVenue v = new NightlifeVenue();
        v.setId(id);
        v.setSlug(slug);
        v.setName(name);
        v.setVenueType(venueType.toUpperCase(Locale.ROOT));
        v.setSetting(setting.toUpperCase(Locale.ROOT));
        v.setDescription(str(req.get("description")));
        v.setCity(city);
        v.setLocality(locality);
        v.setAddress(address.isBlank() ? locality + ", " + city : address);
        v.setLatitude(dbl(req.get("latitude")));
        v.setLongitude(dbl(req.get("longitude")));
        v.setTimezone(strOr(req.get("timezone"), "Asia/Kolkata"));
        v.setOpenTime(strOr(req.get("openTime"), "18:00"));
        v.setCloseTime(strOr(req.get("closeTime"), "01:00"));
        v.setPriceRangeTier(strOr(req.get("priceRangeTier"), "MID").toUpperCase(Locale.ROOT));
        v.setMinEntryPrice(req.get("minEntryPrice") instanceof Number n ? BigDecimal.valueOf(n.doubleValue()) : new BigDecimal("499"));
        v.setAgeEligibility(strOr(req.get("ageEligibility"), "21+ Only"));
        v.setFamilyFriendlyConfirmed(Boolean.TRUE.equals(req.get("familyFriendlyConfirmed")));
        v.setDressCode(strOr(req.get("dressCode"), "Smart Casual"));
        v.setEntryPolicy(strOr(req.get("entryPolicy"), "Original photo ID required for age verification."));
        v.setReservationConditions(strOr(req.get("reservationConditions"), "Tables held for 20 minutes."));
        v.setCancellationPolicy(strOr(req.get("cancellationPolicy"), "100% refund up to 24h before start; 50% up to 6h before doors open."));
        v.setContactPhone(str(req.get("contactPhone")));
        v.setContactEmail(str(req.get("contactEmail")));
        v.setInstagramHandle(str(req.get("instagramHandle")));
        v.setCoverImageUrl(strOr(req.get("coverImageUrl"), "https://images.unsplash.com/photo-1514933651103-005eec06c04b?auto=format&fit=crop&w=1000&q=80"));
        v.setBannerImageUrl(strOr(req.get("bannerImageUrl"), v.getCoverImageUrl()));
        v.setFacilitiesJson(toJson(listOrEmpty(req.get("facilities"))));
        v.setAccessibilityFeaturesJson(toJson(listOrEmpty(req.get("accessibilityFeatures"))));
        v.setVibeTagsJson(toJson(listOrEmpty(req.get("vibeTags"))));
        v.setVideoUrlsJson(toJson(listOrEmpty(req.get("videoUrls"))));
        v.setOwnerMobile(actorMobile);
        v.setActive(true);
        v.setVenueSuppliedInfo(true);
        v.setLastSubmittedAt(LocalDateTime.now());
        v.setLastUpdatedAt(LocalDateTime.now());

        if ("ADMIN".equalsIgnoreCase(actorRole)) {
            v.setApprovalStatus("APPROVED");
            v.setLastApprovedAt(LocalDateTime.now());
        } else {
            v.setApprovalStatus("PENDING_APPROVAL");
        }

        venueRepository.save(v);
        auditService.record("NIGHTLIFE_VENUE", v.getId(), "CREATED", actorMobile, actorRole,
                Map.of("name", v.getName(), "approvalStatus", v.getApprovalStatus()));

        return toManagedVenueDto(v, true);
    }

    @Transactional(transactionManager = "eventsTransactionManager")
    public Map<String, Object> updateVenue(String venueId, Map<String, Object> req, String actorMobile, String actorRole) {
        NightlifeVenue v = venueRepository.findById(venueId)
                .orElseThrow(() -> new IllegalArgumentException("Venue not found: " + venueId));
        assertOrganizerOrAdminVenueAccess(v, actorMobile, actorRole);

        boolean materialIdentityChanged = false;
        boolean policyOrAddressChanged = false;

        if (hasStr(req.get("name")) && !str(req.get("name")).equals(v.getName())) {
            v.setName(str(req.get("name")));
            materialIdentityChanged = true;
        }
        if (hasStr(req.get("venueType")) && !str(req.get("venueType")).equalsIgnoreCase(v.getVenueType())) {
            v.setVenueType(str(req.get("venueType")).toUpperCase(Locale.ROOT));
            materialIdentityChanged = true;
        }
        if (hasStr(req.get("setting")) && !str(req.get("setting")).equalsIgnoreCase(v.getSetting())) {
            v.setSetting(str(req.get("setting")).toUpperCase(Locale.ROOT));
            materialIdentityChanged = true;
        }
        if (hasStr(req.get("city")) && !str(req.get("city")).equalsIgnoreCase(v.getCity())) {
            v.setCity(str(req.get("city")));
            materialIdentityChanged = true;
        }
        if (hasStr(req.get("locality")) && !str(req.get("locality")).equalsIgnoreCase(v.getLocality())) {
            v.setLocality(str(req.get("locality")));
            materialIdentityChanged = true;
        }
        if (hasStr(req.get("address")) && !str(req.get("address")).equals(v.getAddress())) {
            v.setAddress(str(req.get("address")));
            materialIdentityChanged = true;
            policyOrAddressChanged = true;
        }
        if (hasStr(req.get("entryPolicy")) && !str(req.get("entryPolicy")).equals(v.getEntryPolicy())) {
            v.setEntryPolicy(str(req.get("entryPolicy")));
            materialIdentityChanged = true;
            policyOrAddressChanged = true;
        }
        if (hasStr(req.get("cancellationPolicy")) && !str(req.get("cancellationPolicy")).equals(v.getCancellationPolicy())) {
            v.setCancellationPolicy(str(req.get("cancellationPolicy")));
            materialIdentityChanged = true;
            policyOrAddressChanged = true;
        }
        if (req.containsKey("familyFriendlyConfirmed") && req.get("familyFriendlyConfirmed") instanceof Boolean b
                && b != v.isFamilyFriendlyConfirmed()) {
            v.setFamilyFriendlyConfirmed(b);
            materialIdentityChanged = true;
        }
        if (hasStr(req.get("ageEligibility"))) v.setAgeEligibility(str(req.get("ageEligibility")));
        if (hasStr(req.get("description"))) v.setDescription(str(req.get("description")));
        if (hasStr(req.get("openTime"))) v.setOpenTime(str(req.get("openTime")));
        if (hasStr(req.get("closeTime"))) v.setCloseTime(str(req.get("closeTime")));
        if (hasStr(req.get("dressCode"))) v.setDressCode(str(req.get("dressCode")));
        if (hasStr(req.get("reservationConditions"))) v.setReservationConditions(str(req.get("reservationConditions")));
        if (hasStr(req.get("contactPhone"))) v.setContactPhone(str(req.get("contactPhone")));
        if (hasStr(req.get("contactEmail"))) v.setContactEmail(str(req.get("contactEmail")));
        if (hasStr(req.get("coverImageUrl"))) v.setCoverImageUrl(str(req.get("coverImageUrl")));
        if (req.get("facilities") instanceof List<?>) v.setFacilitiesJson(toJson(req.get("facilities")));
        if (req.get("accessibilityFeatures") instanceof List<?>) v.setAccessibilityFeaturesJson(toJson(req.get("accessibilityFeatures")));
        if (req.get("vibeTags") instanceof List<?>) v.setVibeTagsJson(toJson(req.get("vibeTags")));
        if (req.get("videoUrls") instanceof List<?>) v.setVideoUrlsJson(toJson(req.get("videoUrls")));

        if (materialIdentityChanged && !"ADMIN".equalsIgnoreCase(actorRole)) {
            v.setApprovalStatus("PENDING_APPROVAL");
            v.setLastSubmittedAt(LocalDateTime.now());
        }
        v.setLastUpdatedAt(LocalDateTime.now());
        venueRepository.save(v);

        if (policyOrAddressChanged) {
            notifyVenueUpcomingConfirmedHolders(v.getId(), "Venue Update: " + v.getName(),
                    v.getName() + " updated venue address or entry/cancellation policy. Review updated details in My Bookings.");
        }

        auditService.record("NIGHTLIFE_VENUE", v.getId(), "UPDATED", actorMobile, actorRole,
                Map.of("materialChange", materialIdentityChanged, "approvalStatus", v.getApprovalStatus()));
        return toManagedVenueDto(v, true);
    }

    @Transactional(transactionManager = "eventsTransactionManager")
    public Map<String, Object> createEvent(String venueId, Map<String, Object> req, String actorMobile, String actorRole) {
        NightlifeVenue venue = venueRepository.findById(venueId)
                .orElseThrow(() -> new IllegalArgumentException("Venue not found: " + venueId));
        assertOrganizerOrAdminVenueAccess(venue, actorMobile, actorRole);

        String title = str(req.get("title"));
        String eventType = strOr(req.get("eventType"), "DJ_NIGHT").toUpperCase(Locale.ROOT);
        String setting = strOr(req.get("setting"), venue.getSetting()).toUpperCase(Locale.ROOT);
        String dateStr = str(req.get("eventDate"));
        String doorsStr = strOr(req.get("doorsOpenTime"), "20:00");
        String endStr = strOr(req.get("endTime"), "23:55");
        String cutoffStr = strOr(req.get("entryCutoffTime"), "22:30");

        if (title.isBlank() || dateStr.isBlank()) {
            throw new IllegalArgumentException("Event title and eventDate (YYYY-MM-DD) are required.");
        }

        LocalDate eventDate = LocalDate.parse(dateStr);
        LocalTime doors = LocalTime.parse(doorsStr);
        LocalTime end = LocalTime.parse(endStr);
        LocalTime cutoff = LocalTime.parse(cutoffStr);

        LocalDateTime startDt = LocalDateTime.of(eventDate, doors);
        LocalDateTime endDt = end.isBefore(doors) ? LocalDateTime.of(eventDate.plusDays(1), end) : LocalDateTime.of(eventDate, end);
        LocalDateTime cutoffDt = cutoff.isBefore(doors) ? LocalDateTime.of(eventDate.plusDays(1), cutoff) : LocalDateTime.of(eventDate, cutoff);

        String id = "nl-evt-" + UUID.randomUUID().toString().replace("-", "").substring(0, 8);
        String slug = slugify(title) + "-" + id.substring(7);

        NightlifeEvent ev = new NightlifeEvent();
        ev.setId(id);
        ev.setSlug(slug);
        ev.setVenueId(venueId);
        ev.setTitle(title);
        ev.setDescription(strOr(req.get("description"), venue.getDescription()));
        ev.setEventType(eventType);
        ev.setSetting(setting);
        ev.setAudiencesJson(toJson(listOrDefault(req.get("audiences"), List.of("FRIENDS", "COUPLES"))));
        ev.setMusicGenresJson(toJson(listOrDefault(req.get("musicGenres"), List.of("Open-format DJ"))));
        ev.setEventDate(eventDate);
        ev.setDoorsOpenTime(doors);
        ev.setStartDateTime(startDt);
        ev.setEndDateTime(endDt);
        ev.setEntryCutoffTime(cutoff);
        ev.setBookingCutoffDateTime(cutoffDt);
        ev.setTimezone(venue.getTimezone());
        ev.setStatus(strOr(req.get("status"), "UPCOMING").toUpperCase(Locale.ROOT));
        ev.setAgeEligibility(strOr(req.get("ageEligibility"), venue.getAgeEligibility()));
        ev.setRules(strOr(req.get("rules"), venue.getEntryPolicy()));
        ev.setCoverImageUrl(strOr(req.get("coverImageUrl"), venue.getCoverImageUrl()));
        ev.setBannerImageUrl(strOr(req.get("bannerImageUrl"), venue.getBannerImageUrl()));
        ev.setActive(true);
        ev.setLastUpdatedAt(LocalDateTime.now());
        eventRepository.save(ev);

        // Optional headliner artist creation / linking with aliases
        String artistName = str(req.get("artistName"));
        if (!artistName.isBlank()) {
            linkArtistToEvent(ev, artistName, strOr(req.get("artistType"), "DJ"),
                    listOrDefault(req.get("musicGenres"), List.of("Open-format DJ")),
                    listOrEmpty(req.get("artistAliases")),
                    strOr(req.get("stageName"), "Main Stage"),
                    strOr(req.get("setTitle"), title + " Set"),
                    startDt.plusMinutes(30), endDt, true);
        }

        auditService.record("NIGHTLIFE_EVENT", ev.getId(), "CREATED", actorMobile, actorRole, Map.of("venueId", venueId, "title", title));
        return nightlifeService.buildEventDetailDto(ev, venue);
    }

    private void linkArtistToEvent(NightlifeEvent ev, String artistName, String artistType, List<String> genres,
                                   List<String> aliases, String stageName, String setTitle,
                                   LocalDateTime startDt, LocalDateTime endDt, boolean headliner) {
        String norm = NightlifeService.normalizeText(artistName);
        Artist artist = artistRepository.findAll().stream()
                .filter(a -> a.getNormalizedName().equals(norm))
                .findFirst()
                .orElseGet(() -> {
                    Artist a = new Artist();
                    a.setId("art-" + UUID.randomUUID().toString().replace("-", "").substring(0, 8));
                    a.setCanonicalName(artistName);
                    a.setNormalizedName(norm);
                    a.setArtistType(artistType);
                    a.setGenresJson(toJson(genres));
                    a.setOriginCity("Hyderabad");
                    a.setVerified(false);
                    return artistRepository.save(a);
                });

        for (String al : aliases) {
            String nAl = NightlifeService.normalizeText(al);
            if (!nAl.isBlank()) {
                boolean exists = artistAliasRepository.findByArtistId(artist.getId()).stream()
                        .anyMatch(x -> x.getNormalizedAlias().equals(nAl));
                if (!exists) {
                    artistAliasRepository.save(new ArtistAlias(artist.getId(), al.trim(), nAl));
                }
            }
        }

        EventPerformance perf = new EventPerformance();
        perf.setEventId(ev.getId());
        perf.setArtistId(artist.getId());
        perf.setStageName(stageName);
        perf.setSetTitle(setTitle);
        perf.setSetStartTime(startDt);
        perf.setSetEndTime(endDt);
        perf.setHeadliner(headliner);
        perf.setDisplayOrder(1);
        performanceRepository.save(perf);
    }

    @Transactional(transactionManager = "eventsTransactionManager")
    public Map<String, Object> upsertTicketTier(String eventId, String tierId, Map<String, Object> req, String actorMobile, String actorRole) {
        NightlifeEvent ev = eventRepository.findById(eventId)
                .orElseThrow(() -> new IllegalArgumentException("Event not found: " + eventId));
        NightlifeVenue venue = venueRepository.findById(ev.getVenueId())
                .orElseThrow(() -> new IllegalArgumentException("Venue not found"));
        assertOrganizerOrAdminVenueAccess(venue, actorMobile, actorRole);

        NightlifeTicketTier tier;
        boolean isUpdate = tierId != null && !tierId.isBlank();
        int sold = 0;
        int held = 0;
        BigDecimal previousPrice = null;

        if (isUpdate) {
            tier = ticketTierRepository.findByIdForUpdate(tierId)
                    .filter(t -> t.getEventId().equals(eventId))
                    .orElseThrow(() -> new IllegalArgumentException("Ticket tier not found: " + tierId));
            sold = Math.max(0, tier.getTotalQuantity() - tier.getAvailableQuantity());
            held = Math.max(0, tier.getHeldQuantity());
            previousPrice = tier.getPrice();
        } else {
            tier = new NightlifeTicketTier();
            tier.setId("nl-tier-" + UUID.randomUUID().toString().replace("-", "").substring(0, 8));
            tier.setEventId(eventId);
            tier.setHeldQuantity(0);
        }

        int newTotal = req.get("totalQuantity") instanceof Number n ? n.intValue()
                : (tier.getTotalQuantity() != null ? tier.getTotalQuantity() : 50);

        // Safe-Edit validation: never shrink total capacity below sold + active holds!
        if (newTotal < (sold + held)) {
            throw new IllegalStateException("Safe-edit validation failed: Cannot reduce total quantity to " + newTotal
                    + " because " + sold + " pass(es) are sold and " + held + " pass(es) are actively held.");
        }

        if (hasStr(req.get("name"))) tier.setName(str(req.get("name")));
        if (tier.getName() == null || tier.getName().isBlank()) throw new IllegalArgumentException("Tier name is required.");

        if (hasStr(req.get("bookingType"))) tier.setBookingType(str(req.get("bookingType")).toUpperCase(Locale.ROOT));
        else if (tier.getBookingType() == null) tier.setBookingType("SINGLE_ENTRY");

        if (hasStr(req.get("description"))) tier.setDescription(str(req.get("description")));
        if (req.get("price") instanceof Number p) tier.setPrice(BigDecimal.valueOf(Math.max(0, p.doubleValue())));
        else if (tier.getPrice() == null) tier.setPrice(new BigDecimal("499"));

        if (req.get("guestsPerUnit") instanceof Number g) tier.setGuestsPerUnit(Math.max(1, g.intValue()));
        if (req.get("minQuantity") instanceof Number mq) tier.setMinQuantity(Math.max(1, mq.intValue()));
        if (req.get("maxPerOrder") instanceof Number mo) tier.setMaxPerOrder(Math.max(1, mo.intValue()));
        if (req.get("active") instanceof Boolean b) tier.setActive(b);
        if (req.get("inclusions") instanceof List<?>) tier.setInclusionsJson(toJson(req.get("inclusions")));
        if (hasStr(req.get("conditions"))) tier.setConditions(str(req.get("conditions")));
        if (hasStr(req.get("ageRequirement"))) tier.setAgeRequirement(str(req.get("ageRequirement")));
        if (hasStr(req.get("badge"))) tier.setBadge(str(req.get("badge")));

        tier.setTotalQuantity(newTotal);
        tier.setAvailableQuantity(newTotal - sold);
        ticketTierRepository.save(tier);

        if (isUpdate && previousPrice != null && previousPrice.compareTo(tier.getPrice()) != 0 && sold > 0) {
            notifyVenueUpcomingConfirmedHolders(venue.getId(), "Ticket Price Update: " + ev.getTitle(),
                    "Organizer updated pricing for " + tier.getName() + " to INR " + tier.getPrice().intValue() + ".");
        }

        auditService.record("NIGHTLIFE_TIER", tier.getId(), isUpdate ? "UPDATED" : "CREATED",
                actorMobile, actorRole, Map.of("eventId", eventId, "totalQuantity", newTotal, "sold", sold, "held", held));
        return nightlifeService.toTierDto(tier);
    }

    @Transactional(transactionManager = "eventsTransactionManager")
    public void deleteTicketTier(String eventId, String tierId, String actorMobile, String actorRole) {
        NightlifeEvent ev = eventRepository.findById(eventId)
                .orElseThrow(() -> new IllegalArgumentException("Event not found: " + eventId));
        NightlifeVenue venue = venueRepository.findById(ev.getVenueId())
                .orElseThrow(() -> new IllegalArgumentException("Venue not found"));
        assertOrganizerOrAdminVenueAccess(venue, actorMobile, actorRole);

        NightlifeTicketTier tier = ticketTierRepository.findByIdForUpdate(tierId)
                .filter(t -> t.getEventId().equals(eventId))
                .orElseThrow(() -> new IllegalArgumentException("Ticket tier not found: " + tierId));

        int sold = Math.max(0, tier.getTotalQuantity() - tier.getAvailableQuantity());
        int held = Math.max(0, tier.getHeldQuantity());
        if (sold > 0 || held > 0) {
            throw new IllegalStateException("Cannot delete tier with " + sold + " sold booking(s) or " + held
                    + " active hold(s). Disable tier sales instead.");
        }
        ticketTierRepository.delete(tier);
        auditService.record("NIGHTLIFE_TIER", tierId, "DELETED", actorMobile, actorRole, Map.of("eventId", eventId));
    }

    @Transactional(transactionManager = "eventsTransactionManager")
    public Map<String, Object> upsertTableCategory(String eventId, String tableId, Map<String, Object> req, String actorMobile, String actorRole) {
        NightlifeEvent ev = eventRepository.findById(eventId)
                .orElseThrow(() -> new IllegalArgumentException("Event not found: " + eventId));
        NightlifeVenue venue = venueRepository.findById(ev.getVenueId())
                .orElseThrow(() -> new IllegalArgumentException("Venue not found"));
        assertOrganizerOrAdminVenueAccess(venue, actorMobile, actorRole);

        NightlifeTableCategory tbl;
        boolean isUpdate = tableId != null && !tableId.isBlank();
        int sold = 0;
        int held = 0;

        if (isUpdate) {
            tbl = tableCategoryRepository.findByIdForUpdate(tableId)
                    .filter(t -> t.getEventId().equals(eventId))
                    .orElseThrow(() -> new IllegalArgumentException("Table category not found: " + tableId));
            sold = Math.max(0, tbl.getTotalTables() - tbl.getAvailableTables());
            held = Math.max(0, tbl.getHeldTables());
        } else {
            tbl = new NightlifeTableCategory();
            tbl.setId("nl-tbl-" + UUID.randomUUID().toString().replace("-", "").substring(0, 8));
            tbl.setEventId(eventId);
            tbl.setVenueId(venue.getId());
            tbl.setHeldTables(0);
        }

        int newTotal = req.get("totalTables") instanceof Number n ? n.intValue()
                : (tbl.getTotalTables() != null ? tbl.getTotalTables() : 6);
        if (newTotal < (sold + held)) {
            throw new IllegalStateException("Safe-edit validation failed: Cannot reduce total tables to " + newTotal
                    + " below sold (" + sold + ") + held (" + held + ").");
        }

        if (hasStr(req.get("name"))) tbl.setName(str(req.get("name")));
        if (tbl.getName() == null || tbl.getName().isBlank()) throw new IllegalArgumentException("Table category name is required.");

        if (hasStr(req.get("settingZone"))) tbl.setSettingZone(str(req.get("settingZone")));
        if (req.get("minGuests") instanceof Number minG) tbl.setMinGuests(Math.max(1, minG.intValue()));
        if (req.get("maxGuests") instanceof Number maxG) tbl.setMaxGuests(Math.max(tbl.getMinGuests(), maxG.intValue()));
        if (req.get("reservationFee") instanceof Number rf) tbl.setReservationFee(BigDecimal.valueOf(Math.max(0, rf.doubleValue())));
        else if (tbl.getReservationFee() == null) tbl.setReservationFee(new BigDecimal("1000"));
        if (req.get("minimumSpend") instanceof Number ms) tbl.setMinimumSpend(BigDecimal.valueOf(Math.max(0, ms.doubleValue())));
        if (req.get("entryTicketsIncluded") instanceof Number eti) tbl.setEntryTicketsIncluded(Math.max(0, eti.intValue()));
        if (req.get("active") instanceof Boolean b) tbl.setActive(b);
        if (req.get("inclusions") instanceof List<?>) tbl.setInclusionsJson(toJson(req.get("inclusions")));
        if (hasStr(req.get("conditions"))) tbl.setConditions(str(req.get("conditions")));

        tbl.setTotalTables(newTotal);
        tbl.setAvailableTables(newTotal - sold);
        tableCategoryRepository.save(tbl);

        auditService.record("NIGHTLIFE_TABLE", tbl.getId(), isUpdate ? "UPDATED" : "CREATED",
                actorMobile, actorRole, Map.of("eventId", eventId, "totalTables", newTotal, "sold", sold, "held", held));
        return nightlifeService.toTableDto(tbl);
    }

    @Transactional(transactionManager = "eventsTransactionManager")
    public void deleteTableCategory(String eventId, String tableId, String actorMobile, String actorRole) {
        NightlifeEvent ev = eventRepository.findById(eventId)
                .orElseThrow(() -> new IllegalArgumentException("Event not found: " + eventId));
        NightlifeVenue venue = venueRepository.findById(ev.getVenueId())
                .orElseThrow(() -> new IllegalArgumentException("Venue not found"));
        assertOrganizerOrAdminVenueAccess(venue, actorMobile, actorRole);

        NightlifeTableCategory tbl = tableCategoryRepository.findByIdForUpdate(tableId)
                .filter(t -> t.getEventId().equals(eventId))
                .orElseThrow(() -> new IllegalArgumentException("Table category not found: " + tableId));

        int sold = Math.max(0, tbl.getTotalTables() - tbl.getAvailableTables());
        int held = Math.max(0, tbl.getHeldTables());
        if (sold > 0 || held > 0) {
            throw new IllegalStateException("Cannot delete table category with " + sold + " reserved or " + held + " held table(s).");
        }
        tableCategoryRepository.delete(tbl);
        auditService.record("NIGHTLIFE_TABLE", tableId, "DELETED", actorMobile, actorRole, Map.of("eventId", eventId));
    }

    @Transactional(transactionManager = "eventsTransactionManager")
    public Map<String, Object> cancelEventByOrganizer(String eventId, String reason, String actorMobile, String actorRole) {
        NightlifeEvent ev = eventRepository.findById(eventId)
                .orElseThrow(() -> new IllegalArgumentException("Event not found: " + eventId));
        NightlifeVenue venue = venueRepository.findById(ev.getVenueId())
                .orElseThrow(() -> new IllegalArgumentException("Venue not found"));
        assertOrganizerOrAdminVenueAccess(venue, actorMobile, actorRole);

        ev.setStatus("CANCELLED");
        ev.setLastUpdatedAt(LocalDateTime.now());
        eventRepository.save(ev);

        List<BookingOrder> confirmedOrders = bookingOrderRepository.findByEventIdAndBookingStatus(eventId, "CONFIRMED");
        int refundedCount = 0;
        for (BookingOrder order : confirmedOrders) {
            order.setBookingStatus("CANCELLED");
            order.setRefundReference("RFND-EVT-" + UUID.randomUUID().toString().substring(0, 6).toUpperCase(Locale.ROOT));
            order.setRefundAmount(order.getGrandTotal());
            order.setRefundedAt(LocalDateTime.now());
            order.setRefundStatus("SANDBOX_TEST".equalsIgnoreCase(order.getPaymentEnvironment()) ? "CONFIRMED" : "REQUESTED");
            order.setCancellationReason("Event cancelled by organizer: " + (reason != null ? reason : ""));
            bookingOrderRepository.save(order);

            digitalPassRepository.findByBookingReference(order.getBookingReference()).forEach(p -> {
                p.setStatus("CANCELLED");
                digitalPassRepository.save(p);
            });
            notificationBridgeService.sendNotification(
                    order.getUserMobile(),
                    "Event Cancelled: " + ev.getTitle(),
                    venue.getName() + " cancelled " + ev.getTitle() + ". Full refund INR " + order.getGrandTotal() + " (" + order.getRefundStatus() + ").",
                    "EVENT_CANCELLED"
            );
            refundedCount++;
        }

        auditService.record("NIGHTLIFE_EVENT", eventId, "EVENT_CANCELLED_BY_ORGANIZER",
                actorMobile, actorRole, Map.of("affectedBookings", refundedCount, "reason", reason != null ? reason : ""));
        return Map.of("eventId", eventId, "status", "CANCELLED", "affectedBookingsRefunded", refundedCount);
    }

    // ==================== STAFF ASSIGNMENTS ====================

    public List<VenueStaffAssignment> listVenueStaff(String venueId, String actorMobile, String actorRole) {
        NightlifeVenue venue = venueRepository.findById(venueId)
                .orElseThrow(() -> new IllegalArgumentException("Venue not found"));
        assertOrganizerOrAdminVenueAccess(venue, actorMobile, actorRole);
        return staffAssignmentRepository.findByVenueIdAndActiveTrue(venueId);
    }

    @Transactional(transactionManager = "eventsTransactionManager")
    public VenueStaffAssignment assignStaff(String venueId, String staffMobile, String staffName, String actorMobile, String actorRole) {
        NightlifeVenue venue = venueRepository.findById(venueId)
                .orElseThrow(() -> new IllegalArgumentException("Venue not found"));
        assertOrganizerOrAdminVenueAccess(venue, actorMobile, actorRole);

        if (staffMobile == null || staffMobile.isBlank()) {
            throw new IllegalArgumentException("staffMobile is required.");
        }
        String normMobile = staffMobile.trim().replaceFirst("^\\+91", "");
        VenueStaffAssignment assign = staffAssignmentRepository.findByVenueIdAndStaffMobile(venueId, normMobile)
                .orElseGet(VenueStaffAssignment::new);
        assign.setVenueId(venueId);
        assign.setStaffMobile(normMobile);
        assign.setStaffName(staffName != null && !staffName.isBlank() ? staffName.trim() : "Gate Staff");
        assign.setAssignedBy(actorMobile);
        assign.setActive(true);
        assign = staffAssignmentRepository.save(assign);

        auditService.record("VENUE_STAFF", venueId, "STAFF_ASSIGNED", actorMobile, actorRole,
                Map.of("staffMobile", normMobile));
        return assign;
    }

    @Transactional(transactionManager = "eventsTransactionManager")
    public void removeStaff(String venueId, String staffMobile, String actorMobile, String actorRole) {
        NightlifeVenue venue = venueRepository.findById(venueId)
                .orElseThrow(() -> new IllegalArgumentException("Venue not found"));
        assertOrganizerOrAdminVenueAccess(venue, actorMobile, actorRole);

        staffAssignmentRepository.findByVenueIdAndStaffMobile(venueId, staffMobile.trim()).ifPresent(a -> {
            a.setActive(false);
            staffAssignmentRepository.save(a);
            auditService.record("VENUE_STAFF", venueId, "STAFF_REMOVED", actorMobile, actorRole,
                    Map.of("staffMobile", staffMobile));
        });
    }

    // ==================== ORGANIZER ANALYTICS ====================

    public Map<String, Object> getOrganizerAnalytics(String actorMobile, String actorRole) {
        List<NightlifeVenue> venues = "ADMIN".equalsIgnoreCase(actorRole)
                ? venueRepository.findAll()
                : venueRepository.findByOwnerMobileOrderByCreatedAtDesc(actorMobile);

        Set<String> venueIds = venues.stream().map(NightlifeVenue::getId).collect(Collectors.toSet());
        List<BookingOrder> orders = bookingOrderRepository.findAllByOrderByCreatedAtDesc().stream()
                .filter(o -> "NIGHTLIFE".equalsIgnoreCase(o.getBookingDomain()) && o.getVenueId() != null && venueIds.contains(o.getVenueId()))
                .toList();

        long confirmedCount = 0;
        long cancelledCount = 0;
        BigDecimal grossRevenue = BigDecimal.ZERO;
        BigDecimal refundedTotal = BigDecimal.ZERO;
        for (BookingOrder o : orders) {
            if ("CONFIRMED".equalsIgnoreCase(o.getBookingStatus())) {
                confirmedCount++;
                if (o.getGrandTotal() != null) grossRevenue = grossRevenue.add(o.getGrandTotal());
            } else if ("CANCELLED".equalsIgnoreCase(o.getBookingStatus())) {
                cancelledCount++;
                if (o.getRefundAmount() != null) refundedTotal = refundedTotal.add(o.getRefundAmount());
            }
        }

        List<PassCheckInLog> checkIns = checkInLogRepository.findAll().stream()
                .filter(c -> venueIds.contains(c.getVenueId()))
                .toList();
        int totalCheckedInGuests = checkIns.stream().mapToInt(PassCheckInLog::getGuestsAdmitted).sum();

        List<Map<String, Object>> perVenueStats = new ArrayList<>();
        for (NightlifeVenue v : venues) {
            List<NightlifeEvent> evs = eventRepository.findByVenueIdAndActiveTrueOrderByStartDateTimeAsc(v.getId());
            int remTickets = 0;
            int remTables = 0;
            for (NightlifeEvent ev : evs) {
                if (!"CANCELLED".equalsIgnoreCase(ev.getStatus()) && !"COMPLETED".equalsIgnoreCase(ev.getStatus())) {
                    remTickets += ticketTierRepository.findByEventIdAndActiveTrueOrderByPriceAsc(ev.getId()).stream()
                            .mapToInt(NightlifeTicketTier::getNetAvailable).sum();
                    remTables += tableCategoryRepository.findByEventIdAndActiveTrueOrderByReservationFeeAsc(ev.getId()).stream()
                            .mapToInt(NightlifeTableCategory::getNetAvailableTables).sum();
                }
            }
            long vBookings = orders.stream().filter(o -> v.getId().equals(o.getVenueId()) && "CONFIRMED".equalsIgnoreCase(o.getBookingStatus())).count();
            BigDecimal vRev = orders.stream().filter(o -> v.getId().equals(o.getVenueId()) && "CONFIRMED".equalsIgnoreCase(o.getBookingStatus()) && o.getGrandTotal() != null)
                    .map(BookingOrder::getGrandTotal).reduce(BigDecimal.ZERO, BigDecimal::add);

            Map<String, Object> vm = new LinkedHashMap<>();
            vm.put("venueId", v.getId());
            vm.put("venueName", v.getName());
            vm.put("approvalStatus", v.getApprovalStatus());
            vm.put("confirmedBookings", vBookings);
            vm.put("confirmedRevenue", vRev);
            vm.put("remainingTickets", remTickets);
            vm.put("remainingTables", remTables);
            vm.put("averageRating", v.getAverageRating());
            vm.put("reviewCount", v.getReviewCount());
            perVenueStats.add(vm);
        }

        Map<String, Object> summary = new LinkedHashMap<>();
        summary.put("venueCount", venues.size());
        summary.put("confirmedBookings", confirmedCount);
        summary.put("cancelledBookings", cancelledCount);
        summary.put("grossRevenue", grossRevenue);
        summary.put("refundedTotal", refundedTotal);
        summary.put("totalCheckedInGuests", totalCheckedInGuests);
        summary.put("venues", perVenueStats);
        summary.put("recentBookings", orders.stream().limit(25).toList());
        return summary;
    }

    // ==================== ADMIN APPROVALS, SPONSORED LISTINGS & REFUNDS ====================

    public List<Map<String, Object>> getAllVenuesForAdmin(String statusFilter) {
        List<NightlifeVenue> venues = (statusFilter != null && !statusFilter.isBlank() && !"ALL".equalsIgnoreCase(statusFilter))
                ? venueRepository.findByApprovalStatusOrderByLastSubmittedAtDesc(statusFilter.trim().toUpperCase(Locale.ROOT))
                : venueRepository.findAll();
        return venues.stream().map(v -> toManagedVenueDto(v, false)).collect(Collectors.toList());
    }

    @Transactional(transactionManager = "eventsTransactionManager")
    public Map<String, Object> approveOrRejectVenue(String venueId, boolean approve, String reason,
                                                     Boolean verified, Boolean featured, String adminMobile) {
        NightlifeVenue v = venueRepository.findById(venueId)
                .orElseThrow(() -> new IllegalArgumentException("Venue not found: " + venueId));

        if (approve) {
            v.setApprovalStatus("APPROVED");
            v.setRejectionReason(null);
            v.setLastApprovedAt(LocalDateTime.now());
        } else {
            v.setApprovalStatus("REJECTED");
            v.setRejectionReason(reason != null && !reason.isBlank() ? reason.trim() : "Requires venue verification details.");
        }
        if (verified != null) v.setVerified(verified);
        if (featured != null) v.setFeatured(featured);
        v.setLastUpdatedAt(LocalDateTime.now());
        venueRepository.save(v);

        if (v.getOwnerMobile() != null) {
            notificationBridgeService.sendNotification(
                    v.getOwnerMobile(),
                    "Venue " + v.getApprovalStatus() + ": " + v.getName(),
                    approve ? (v.getName() + " has been approved and is now live on Tendy & Trendy Tickets Parties & Nightlife.")
                            : (v.getName() + " needs updates: " + v.getRejectionReason()),
                    "VENUE_MODERATION"
            );
        }

        auditService.record("NIGHTLIFE_VENUE", venueId, approve ? "ADMIN_APPROVED" : "ADMIN_REJECTED",
                adminMobile, "ADMIN", Map.of("reason", reason != null ? reason : ""));
        return toManagedVenueDto(v, false);
    }

    public List<Map<String, Object>> getActivePublicSponsoredListings(String placement, String city) {
        LocalDateTime now = LocalDateTime.now();
        Map<String, NightlifeVenue> venueMap = venueRepository.findByActiveTrueAndApprovalStatusOrderByCreatedAtDesc("APPROVED")
                .stream().collect(Collectors.toMap(NightlifeVenue::getId, v -> v));

        return sponsoredListingRepository.findByActiveTrueOrderByPriorityDescCreatedAtDesc().stream()
                .filter(s -> s.getStartAt() != null && s.getEndAt() != null && !now.isBefore(s.getStartAt()) && !now.isAfter(s.getEndAt()))
                .filter(s -> placement == null || placement.isBlank() || placement.equalsIgnoreCase(s.getPlacement()))
                .filter(s -> {
                    NightlifeVenue v = venueMap.get(s.getVenueId());
                    if (v == null) return false;
                    return city == null || city.isBlank() || "all".equalsIgnoreCase(city) || v.getCity().equalsIgnoreCase(city.trim());
                })
                .map(s -> toSponsoredDto(s, venueMap.get(s.getVenueId())))
                .collect(Collectors.toList());
    }

    @Transactional(transactionManager = "eventsTransactionManager")
    public void recordSponsoredClick(String id) {
        sponsoredListingRepository.findById(id).ifPresent(s -> {
            s.setClickCount((s.getClickCount() != null ? s.getClickCount() : 0L) + 1);
            sponsoredListingRepository.save(s);
        });
    }

    public List<Map<String, Object>> getAllSponsoredListingsForAdmin() {
        Map<String, NightlifeVenue> venueMap = venueRepository.findAll().stream()
                .collect(Collectors.toMap(NightlifeVenue::getId, v -> v));
        return sponsoredListingRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(s -> toSponsoredDto(s, venueMap.get(s.getVenueId())))
                .collect(Collectors.toList());
    }

    @Transactional(transactionManager = "eventsTransactionManager")
    public Map<String, Object> saveSponsoredListing(String id, Map<String, Object> req, String adminMobile) {
        String venueId = str(req.get("venueId"));
        NightlifeVenue venue = venueRepository.findById(venueId)
                .orElseThrow(() -> new IllegalArgumentException("Venue not found: " + venueId));

        SponsoredListing s = (id != null && !id.isBlank())
                ? sponsoredListingRepository.findById(id).orElse(new SponsoredListing())
                : new SponsoredListing();

        if (s.getId() == null) {
            s.setId("nl-spon-" + UUID.randomUUID().toString().replace("-", "").substring(0, 8));
        }
        s.setVenueId(venueId);
        s.setEventId(hasStr(req.get("eventId")) ? str(req.get("eventId")) : null);
        s.setPlacement(strOr(req.get("placement"), "RAIL_LEFT").toUpperCase(Locale.ROOT));
        s.setHeadline(strOr(req.get("headline"), venue.getName()));
        s.setSubtitle(strOr(req.get("subtitle"), venue.getLocality() + ", " + venue.getCity()));
        s.setBadgeText(strOr(req.get("badgeText"), "Sponsored"));
        s.setCtaText(strOr(req.get("ctaText"), "View Venue"));
        s.setTargetUrl(strOr(req.get("targetUrl"), "/events/venues/" + venue.getSlug()));
        s.setImageUrl(strOr(req.get("imageUrl"), venue.getCoverImageUrl()));
        s.setStartAt(hasStr(req.get("startAt")) ? LocalDateTime.parse(str(req.get("startAt"))) : LocalDateTime.now().minusMinutes(5));
        s.setEndAt(hasStr(req.get("endAt")) ? LocalDateTime.parse(str(req.get("endAt"))) : LocalDateTime.now().plusDays(30));
        s.setActive(!Boolean.FALSE.equals(req.get("active")));
        s.setPriority(req.get("priority") instanceof Number n ? n.intValue() : 10);
        s.setCreatedBy(adminMobile);
        sponsoredListingRepository.save(s);

        syncVenueSponsoredFlag(venueId);
        auditService.record("SPONSORED_LISTING", s.getId(), "SAVED", adminMobile, "ADMIN",
                Map.of("venueId", venueId, "active", s.isActive()));
        return toSponsoredDto(s, venue);
    }

    @Transactional(transactionManager = "eventsTransactionManager")
    public void deleteSponsoredListing(String id, String adminMobile) {
        sponsoredListingRepository.findById(id).ifPresent(s -> {
            String venueId = s.getVenueId();
            sponsoredListingRepository.delete(s);
            syncVenueSponsoredFlag(venueId);
            auditService.record("SPONSORED_LISTING", id, "DELETED", adminMobile, "ADMIN", Map.of("venueId", venueId));
        });
    }

    private void syncVenueSponsoredFlag(String venueId) {
        LocalDateTime now = LocalDateTime.now();
        boolean hasActive = sponsoredListingRepository.findByVenueIdAndActiveTrue(venueId).stream()
                .anyMatch(s -> s.getStartAt() != null && s.getEndAt() != null && !now.isBefore(s.getStartAt()) && !now.isAfter(s.getEndAt()));
        venueRepository.findById(venueId).ifPresent(v -> {
            v.setSponsored(hasActive);
            venueRepository.save(v);
        });
    }

    @Transactional(transactionManager = "eventsTransactionManager")
    public Map<String, Object> confirmRefundManually(String bookingReference, String adminMobile, String note) {
        BookingOrder order = bookingOrderRepository.findByBookingReference(bookingReference)
                .orElseThrow(() -> new IllegalArgumentException("Booking not found: " + bookingReference));
        if (!"CANCELLED".equalsIgnoreCase(order.getBookingStatus())) {
            throw new IllegalStateException("Only cancelled bookings can have refunds confirmed.");
        }
        order.setRefundStatus("CONFIRMED");
        order.setRefundedAt(LocalDateTime.now());
        bookingOrderRepository.save(order);

        for (Payment p : paymentRepository.findByBookingReference(bookingReference)) {
            p.setPaymentStatus("REFUNDED");
            paymentRepository.save(p);
        }

        notificationBridgeService.sendNotification(
                order.getUserMobile(),
                "Refund Confirmed: " + order.getBookingReference(),
                "Refund of INR " + order.getRefundAmount() + " has been settled to your original payment method.",
                "REFUND_CONFIRMED"
        );
        auditService.record("NIGHTLIFE_REFUND", bookingReference, "ADMIN_CONFIRMED_REFUND",
                adminMobile, "ADMIN", Map.of("note", note != null ? note : ""));
        return Map.of("bookingReference", bookingReference, "refundStatus", "CONFIRMED");
    }

    public List<BookingOrder> getAdminRefundQueue() {
        return bookingOrderRepository.findAllByOrderByCreatedAtDesc().stream()
                .filter(o -> "NIGHTLIFE".equalsIgnoreCase(o.getBookingDomain()) && "CANCELLED".equalsIgnoreCase(o.getBookingStatus()))
                .limit(50)
                .toList();
    }

    public List<AuditLog> getRecentAuditLogs() {
        return auditLogRepository.findTop100ByOrderByCreatedAtDesc();
    }

    // ==================== DTO & UTILITY HELPERS ====================

    private Map<String, Object> toManagedVenueDto(NightlifeVenue v, boolean includeDetails) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", v.getId());
        m.put("slug", v.getSlug());
        m.put("name", v.getName());
        m.put("venueType", v.getVenueType());
        m.put("setting", v.getSetting());
        m.put("city", v.getCity());
        m.put("locality", v.getLocality());
        m.put("address", v.getAddress());
        m.put("openTime", v.getOpenTime());
        m.put("closeTime", v.getCloseTime());
        m.put("ageEligibility", v.getAgeEligibility());
        m.put("familyFriendlyConfirmed", v.isFamilyFriendlyConfirmed());
        m.put("entryPolicy", v.getEntryPolicy());
        m.put("cancellationPolicy", v.getCancellationPolicy());
        m.put("coverImageUrl", v.getCoverImageUrl());
        m.put("verified", v.isVerified());
        m.put("featured", v.isFeatured());
        m.put("sponsored", v.isSponsored());
        m.put("approvalStatus", v.getApprovalStatus());
        m.put("rejectionReason", v.getRejectionReason());
        m.put("ownerMobile", v.getOwnerMobile());
        m.put("averageRating", v.getAverageRating());
        m.put("reviewCount", v.getReviewCount());
        if (includeDetails) {
            List<NightlifeEvent> evs = eventRepository.findByVenueIdAndActiveTrueOrderByStartDateTimeAsc(v.getId());
            m.put("events", evs.stream().map(e -> nightlifeService.buildEventDetailDto(e, v)).toList());
            m.put("staffAssignments", staffAssignmentRepository.findByVenueIdAndActiveTrue(v.getId()));
        }
        return m;
    }

    private Map<String, Object> toSponsoredDto(SponsoredListing s, NightlifeVenue v) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", s.getId());
        m.put("venueId", s.getVenueId());
        m.put("venueName", v != null ? v.getName() : s.getHeadline());
        m.put("venueSlug", v != null ? v.getSlug() : "");
        m.put("locality", v != null ? v.getLocality() : "");
        m.put("city", v != null ? v.getCity() : "");
        m.put("rating", v != null ? v.getAverageRating() : 0.0);
        m.put("reviewCount", v != null ? v.getReviewCount() : 0);
        m.put("eventId", s.getEventId());
        m.put("placement", s.getPlacement());
        m.put("headline", s.getHeadline());
        m.put("subtitle", s.getSubtitle());
        m.put("badgeText", s.getBadgeText());
        m.put("ctaText", s.getCtaText());
        m.put("targetUrl", s.getTargetUrl());
        m.put("imageUrl", s.getImageUrl());
        m.put("startAt", s.getStartAt() != null ? s.getStartAt().toString() : null);
        m.put("endAt", s.getEndAt() != null ? s.getEndAt().toString() : null);
        m.put("active", s.isActive());
        m.put("priority", s.getPriority());
        m.put("impressionCount", s.getImpressionCount());
        m.put("clickCount", s.getClickCount());
        m.put("sponsored", true);
        return m;
    }

    private void notifyVenueUpcomingConfirmedHolders(String venueId, String title, String msg) {
        Set<String> mobiles = new HashSet<>();
        for (BookingOrder o : bookingOrderRepository.findByVenueIdAndBookingStatus(venueId, "CONFIRMED")) {
            String mob = o.getUserMobile() != null && !o.getUserMobile().isBlank() ? o.getUserMobile() : o.getAttendeePhone();
            if (mob != null && !mob.isBlank() && mobiles.add(mob)) {
                notificationBridgeService.sendNotification(mob, title, msg, "NIGHTLIFE_VENUE_UPDATE");
            }
        }
    }

    private String str(Object o) { return o != null ? String.valueOf(o).trim() : ""; }
    private boolean hasStr(Object o) { return o != null && !String.valueOf(o).trim().isEmpty(); }
    private String strOr(Object o, String def) { String s = str(o); return s.isEmpty() ? def : s; }
    private Double dbl(Object o) { return o instanceof Number n ? n.doubleValue() : null; }

    @SuppressWarnings("unchecked")
    private List<String> listOrEmpty(Object o) {
        if (o instanceof List<?> l) return l.stream().map(String::valueOf).toList();
        return Collections.emptyList();
    }

    private List<String> listOrDefault(Object o, List<String> def) {
        List<String> l = listOrEmpty(o);
        return l.isEmpty() ? def : l;
    }

    private String toJson(Object obj) {
        try { return objectMapper.writeValueAsString(obj); } catch (Exception e) { return "[]"; }
    }

    private String slugify(String raw) {
        return raw.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]+", "-").replaceAll("(^-|-$)", "");
    }
}

