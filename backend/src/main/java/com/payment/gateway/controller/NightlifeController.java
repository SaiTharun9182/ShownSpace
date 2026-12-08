package com.payment.gateway.controller;

import java.util.*;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.payment.gateway.security.JwtTokenValidator;
import com.payment.gateway.security.JwtTokenValidator.AuthPrincipal;
import com.payment.gateway.service.*;

@RestController
@RequestMapping("/events-api/api/nightlife")
public class NightlifeController {

    private final NightlifeService nightlifeService;
    private final NightlifeBookingService bookingService;
    private final NightlifeReviewService reviewService;
    private final NightlifeManagementService managementService;
    private final TicketHoldService ticketHoldService;
    private final JwtTokenValidator jwtValidator;

    public NightlifeController(
            NightlifeService nightlifeService,
            NightlifeBookingService bookingService,
            NightlifeReviewService reviewService,
            NightlifeManagementService managementService,
            TicketHoldService ticketHoldService,
            JwtTokenValidator jwtValidator) {
        this.nightlifeService = nightlifeService;
        this.bookingService = bookingService;
        this.reviewService = reviewService;
        this.managementService = managementService;
        this.ticketHoldService = ticketHoldService;
        this.jwtValidator = jwtValidator;
    }

    private AuthPrincipal getPrincipal(String authHeader) {
        return jwtValidator.parseAndValidate(authHeader);
    }

    @GetMapping("/discover")
    public ResponseEntity<?> discover(@RequestParam Map<String, String> params) {
        return ResponseEntity.ok(nightlifeService.discover(params));
    }

    @GetMapping("/artists/search")
    public ResponseEntity<?> searchArtists(
            @RequestParam(required = false, defaultValue = "") String q,
            @RequestParam(required = false) String city) {
        return ResponseEntity.ok(nightlifeService.searchArtists(q, city));
    }

    @GetMapping("/suggestions")
    public ResponseEntity<?> searchSuggestions(
            @RequestParam(required = false, defaultValue = "") String q,
            @RequestParam(required = false) String city) {
        return ResponseEntity.ok(nightlifeService.getSearchSuggestions(q, city));
    }

    @GetMapping("/sponsored-listings")
    public ResponseEntity<?> getPublicSponsoredListings(
            @RequestParam(required = false) String placement,
            @RequestParam(required = false) String city) {
        return ResponseEntity.ok(managementService.getActivePublicSponsoredListings(placement, city));
    }

    @PostMapping("/sponsored-listings/{id}/click")
    public ResponseEntity<?> recordSponsoredClick(@PathVariable String id) {
        managementService.recordSponsoredClick(id);
        return ResponseEntity.ok(Map.of("recorded", true));
    }

    @GetMapping("/venues/{slugOrId}")
    public ResponseEntity<?> getVenueDetails(
            @PathVariable String slugOrId,
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        try {
            AuthPrincipal principal = getPrincipal(authHeader);
            String userId = principal != null ? principal.getMobileNumber() : "anon";
            return ResponseEntity.ok(nightlifeService.getVenueDetails(slugOrId, userId));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", ex.getMessage()));
        }
    }

    @PostMapping("/venues/{venueId}/save")
    public ResponseEntity<?> toggleVenueSave(
            @PathVariable String venueId,
            @RequestBody(required = false) Map<String, Object> body,
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        try {
            AuthPrincipal principal = getPrincipal(authHeader);
            String userId = principal != null ? principal.getMobileNumber() : "guest";
            boolean saved = body == null || !Boolean.FALSE.equals(body.get("saved"));
            return ResponseEntity.ok(nightlifeService.recordVenueSave(venueId, saved, userId));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", ex.getMessage()));
        }
    }

    @GetMapping("/events/{slugOrId}")
    public ResponseEntity<?> getEventDetails(
            @PathVariable String slugOrId,
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        try {
            AuthPrincipal principal = getPrincipal(authHeader);
            String userId = principal != null ? principal.getMobileNumber() : "anon";
            return ResponseEntity.ok(nightlifeService.getEventDetails(slugOrId, userId));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", ex.getMessage()));
        }
    }

    @PutMapping("/events/{eventId}")
    public ResponseEntity<?> updateEventScheduleOrDetails(
            @PathVariable String eventId,
            @RequestBody Map<String, Object> updates,
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        AuthPrincipal principal = getPrincipal(authHeader);
        if (principal == null || !principal.hasRole("ADMIN", "ORGANIZER")) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", "Organizer or Admin authentication required to update schedules or pricing."));
        }
        try {
            return ResponseEntity.ok(nightlifeService.updateEventAndNotify(
                    eventId, updates, principal.getMobileNumber(), principal.getRole()));
        } catch (SecurityException ex) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", ex.getMessage()));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", ex.getMessage()));
        }
    }

    @PostMapping("/quote")
    public ResponseEntity<?> calculateQuote(@RequestBody Map<String, Object> req) {
        try {
            String eventId = String.valueOf(req.get("eventId"));
            String ticketTierId = req.get("ticketTierId") != null ? String.valueOf(req.get("ticketTierId")) : null;
            int ticketQty = req.get("ticketQuantity") instanceof Number n ? n.intValue() : 0;
            String tableCategoryId = req.get("tableCategoryId") != null ? String.valueOf(req.get("tableCategoryId")) : null;
            int tableQty = req.get("tableQuantity") instanceof Number n ? n.intValue() : 0;
            int guestCount = req.get("guestCount") instanceof Number n ? n.intValue() : Math.max(1, ticketQty);
            String promoCode = req.get("promoCode") != null ? String.valueOf(req.get("promoCode")) : "";
            String giftCardCode = req.get("giftCardCode") != null ? String.valueOf(req.get("giftCardCode")) : "";
            String giftCardPin = req.get("giftCardPin") != null ? String.valueOf(req.get("giftCardPin")) : "";

            return ResponseEntity.ok(bookingService.calculateServerQuote(
                    eventId, ticketTierId, ticketQty, tableCategoryId, tableQty, guestCount,
                    promoCode, giftCardCode, giftCardPin));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(Map.of("message", ex.getMessage()));
        }
    }

    @PostMapping("/holds")
    public ResponseEntity<?> acquireHold(
            @RequestBody Map<String, Object> req,
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        try {
            AuthPrincipal principal = getPrincipal(authHeader);
            String eventId = String.valueOf(req.get("eventId"));
            String ticketTierId = req.get("ticketTierId") != null ? String.valueOf(req.get("ticketTierId")) : null;
            int ticketQty = req.get("ticketQuantity") instanceof Number n ? n.intValue() : 0;
            String tableCategoryId = req.get("tableCategoryId") != null ? String.valueOf(req.get("tableCategoryId")) : null;
            int tableQty = req.get("tableQuantity") instanceof Number n ? n.intValue() : 0;
            String sessionId = req.get("sessionId") != null ? String.valueOf(req.get("sessionId")) : null;
            String userMobile = principal != null ? principal.getMobileNumber() : null;

            return ResponseEntity.ok(ticketHoldService.acquireNightlifeHold(
                    eventId, ticketTierId, ticketQty, tableCategoryId, tableQty, sessionId, userMobile));
        } catch (IllegalStateException ex) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("message", ex.getMessage()));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(Map.of("message", ex.getMessage()));
        }
    }

    @PostMapping("/holds/release")
    public ResponseEntity<?> releaseHold(@RequestBody Map<String, String> req) {
        ticketHoldService.releaseHold(req.get("holdToken"));
        return ResponseEntity.ok(Map.of("released", true));
    }

    @PostMapping("/orders")
    public ResponseEntity<?> createOrder(
            @RequestBody Map<String, Object> req,
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        try {
            AuthPrincipal principal = getPrincipal(authHeader);
            String mobile = principal != null ? principal.getMobileNumber() : null;
            return ResponseEntity.status(HttpStatus.CREATED).body(bookingService.createNightlifeOrder(req, mobile));
        } catch (IllegalStateException ex) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("message", ex.getMessage()));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(Map.of("message", ex.getMessage()));
        }
    }

    @PostMapping("/payments/sandbox-authorize")
    public ResponseEntity<?> authorizeSandboxPayment(@RequestBody Map<String, String> req) {
        try {
            String orderId = req.get("razorpayOrderId");
            if (orderId == null || orderId.isBlank()) {
                return ResponseEntity.badRequest().body(Map.of("message", "razorpayOrderId is required"));
            }
            return ResponseEntity.ok(bookingService.createSandboxTestAuthorization(orderId));
        } catch (IllegalStateException ex) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", ex.getMessage()));
        }
    }

    @PostMapping("/payments/verify")
    public ResponseEntity<?> verifyPayment(@RequestBody Map<String, Object> req) {
        try {
            return ResponseEntity.ok(bookingService.verifyNightlifePayment(req));
        } catch (IllegalStateException ex) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("verified", false, "message", ex.getMessage()));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(Map.of("verified", false, "message", ex.getMessage()));
        }
    }

    @PostMapping("/payments/webhook")
    public ResponseEntity<?> handleNightlifeWebhook(
            @RequestBody String rawPayload,
            @RequestHeader(value = "X-Razorpay-Signature", required = false) String signature) {
        boolean processed = bookingService.processRazorpayWebhook(rawPayload, signature);
        if (processed) {
            return ResponseEntity.ok(Map.of("status", "ok"));
        }
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(Map.of("status", "error", "message", "Webhook signature verification failed"));
    }

    @GetMapping("/bookings/{bookingReference}")
    public ResponseEntity<?> getBookingDetails(@PathVariable String bookingReference) {
        try {
            return ResponseEntity.ok(bookingService.getBookingDetailsWithPasses(bookingReference));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", ex.getMessage()));
        }
    }

    @PatchMapping("/bookings/{bookingReference}/cancel")
    public ResponseEntity<?> cancelBooking(
            @PathVariable String bookingReference,
            @RequestBody(required = false) Map<String, String> body,
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        try {
            AuthPrincipal principal = getPrincipal(authHeader);
            String actorMobile = principal != null ? principal.getMobileNumber() : null;
            boolean isAdmin = principal != null && principal.hasRole("ADMIN", "STAFF");
            String reason = body != null ? body.get("reason") : null;
            return ResponseEntity.ok(bookingService.cancelNightlifeBooking(bookingReference, reason, actorMobile, isAdmin));
        } catch (IllegalStateException ex) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("message", ex.getMessage()));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", ex.getMessage()));
        }
    }

    // ==================== STAFF CHECK-IN ====================

    @GetMapping("/staff/venues")
    public ResponseEntity<?> getStaffAssignedVenues(
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        AuthPrincipal principal = getPrincipal(authHeader);
        if (principal == null || !principal.hasRole("STAFF", "ADMIN")) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", "Staff or Admin authentication required."));
        }
        return ResponseEntity.ok(managementService.getStaffAssignedVenues(
                principal.getMobileNumber(), principal.hasRole("ADMIN")));
    }

    @GetMapping("/staff/lookup")
    public ResponseEntity<?> staffLookup(
            @RequestParam String q,
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        AuthPrincipal principal = getPrincipal(authHeader);
        if (principal == null || !principal.hasRole("STAFF", "ADMIN")) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", "Staff or Admin authentication required for gate lookup."));
        }
        try {
            return ResponseEntity.ok(bookingService.lookupForCheckIn(
                    q, principal.getMobileNumber(), principal.hasRole("ADMIN")));
        } catch (SecurityException ex) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", ex.getMessage()));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", ex.getMessage()));
        }
    }

    @PostMapping("/staff/check-in")
    public ResponseEntity<?> staffCheckIn(
            @RequestBody Map<String, Object> req,
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        AuthPrincipal principal = getPrincipal(authHeader);
        if (principal == null || !principal.hasRole("STAFF", "ADMIN")) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", "Staff or Admin authentication required to check in guests."));
        }
        try {
            String tokenOrRef = String.valueOf(req.getOrDefault("qrToken", req.getOrDefault("bookingReference", ""))).trim();
            int guestsToAdmit = req.get("guestsToAdmit") instanceof Number n ? n.intValue() : 1;
            String expectedVenueId = req.get("venueId") != null ? String.valueOf(req.get("venueId")) : null;
            return ResponseEntity.ok(bookingService.checkInPass(
                    tokenOrRef, guestsToAdmit, principal.getMobileNumber(), principal.getFullName(),
                    expectedVenueId, principal.hasRole("ADMIN")));
        } catch (SecurityException ex) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("checkedIn", false, "message", ex.getMessage()));
        } catch (IllegalStateException ex) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("checkedIn", false, "message", ex.getMessage()));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(Map.of("checkedIn", false, "message", ex.getMessage()));
        }
    }

    // ==================== REVIEWS & RATINGS ====================

    @GetMapping("/venues/{venueId}/reviews")
    public ResponseEntity<?> getVenueReviews(@PathVariable String venueId) {
        try {
            return ResponseEntity.ok(reviewService.getPublicVenueReviews(venueId));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", ex.getMessage()));
        }
    }

    @GetMapping("/events/{eventId}/reviews")
    public ResponseEntity<?> getEventReviews(@PathVariable String eventId) {
        try {
            return ResponseEntity.ok(reviewService.getPublicEventReviews(eventId));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", ex.getMessage()));
        }
    }

    @GetMapping("/bookings/{bookingReference}/review-eligibility")
    public ResponseEntity<?> checkReviewEligibility(
            @PathVariable String bookingReference,
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        AuthPrincipal principal = getPrincipal(authHeader);
        if (principal == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Sign in to submit or view your review eligibility."));
        }
        try {
            return ResponseEntity.ok(reviewService.checkReviewEligibility(bookingReference, principal.getMobileNumber()));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", ex.getMessage()));
        }
    }

    @PostMapping("/bookings/{bookingReference}/review")
    @SuppressWarnings("unchecked")
    public ResponseEntity<?> submitReview(
            @PathVariable String bookingReference,
            @RequestBody Map<String, Object> req,
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        AuthPrincipal principal = getPrincipal(authHeader);
        if (principal == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Authentication required to submit a verified attendee review."));
        }
        try {
            int rating = req.get("rating") instanceof Number n ? n.intValue() : 0;
            List<String> tags = req.get("tags") instanceof List<?> l ? (List<String>) l : Collections.emptyList();
            String reviewText = req.get("reviewText") != null ? String.valueOf(req.get("reviewText")) : "";
            List<String> photos = req.get("photos") instanceof List<?> p ? (List<String>) p : Collections.emptyList();

            return ResponseEntity.ok(reviewService.submitOrUpdateReview(
                    bookingReference, principal.getMobileNumber(), principal.getFullName(),
                    rating, tags, reviewText, photos));
        } catch (IllegalStateException ex) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("message", ex.getMessage()));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(Map.of("message", ex.getMessage()));
        }
    }

    @PostMapping("/reviews/{reviewId}/report")
    public ResponseEntity<?> reportReview(
            @PathVariable Long reviewId,
            @RequestBody(required = false) Map<String, String> req,
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        AuthPrincipal principal = getPrincipal(authHeader);
        String reporter = principal != null ? principal.getMobileNumber() : "anonymous";
        String reason = req != null ? req.get("reason") : "Inappropriate content";
        try {
            return ResponseEntity.ok(reviewService.reportReview(reviewId, reason, reporter));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", ex.getMessage()));
        }
    }

    // ==================== ORGANIZER MANAGEMENT & ANALYTICS ====================

    @GetMapping("/organizer/venues")
    public ResponseEntity<?> getOrganizerVenues(@RequestHeader(value = "Authorization", required = false) String authHeader) {
        AuthPrincipal p = getPrincipal(authHeader);
        if (p == null || !p.hasRole("ORGANIZER", "ADMIN")) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", "Organizer or Admin access required."));
        }
        return ResponseEntity.ok(managementService.getOrganizerVenues(p.getMobileNumber(), p.getRole()));
    }

    @PostMapping("/organizer/venues")
    public ResponseEntity<?> createVenue(
            @RequestBody Map<String, Object> req,
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        AuthPrincipal p = getPrincipal(authHeader);
        if (p == null || !p.hasRole("ORGANIZER", "ADMIN")) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", "Organizer or Admin access required."));
        }
        try {
            return ResponseEntity.status(HttpStatus.CREATED).body(managementService.createVenue(req, p.getMobileNumber(), p.getRole()));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(Map.of("message", ex.getMessage()));
        }
    }

    @PutMapping("/organizer/venues/{venueId}")
    public ResponseEntity<?> updateVenue(
            @PathVariable String venueId,
            @RequestBody Map<String, Object> req,
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        AuthPrincipal p = getPrincipal(authHeader);
        if (p == null || !p.hasRole("ORGANIZER", "ADMIN")) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", "Organizer or Admin access required."));
        }
        try {
            return ResponseEntity.ok(managementService.updateVenue(venueId, req, p.getMobileNumber(), p.getRole()));
        } catch (SecurityException ex) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", ex.getMessage()));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", ex.getMessage()));
        }
    }

    @PostMapping("/organizer/venues/{venueId}/events")
    public ResponseEntity<?> createEvent(
            @PathVariable String venueId,
            @RequestBody Map<String, Object> req,
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        AuthPrincipal p = getPrincipal(authHeader);
        if (p == null || !p.hasRole("ORGANIZER", "ADMIN")) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", "Organizer or Admin access required."));
        }
        try {
            return ResponseEntity.status(HttpStatus.CREATED).body(managementService.createEvent(venueId, req, p.getMobileNumber(), p.getRole()));
        } catch (SecurityException ex) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", ex.getMessage()));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(Map.of("message", ex.getMessage()));
        }
    }

    @PostMapping("/organizer/events/{eventId}/cancel")
    public ResponseEntity<?> cancelEvent(
            @PathVariable String eventId,
            @RequestBody(required = false) Map<String, String> req,
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        AuthPrincipal p = getPrincipal(authHeader);
        if (p == null || !p.hasRole("ORGANIZER", "ADMIN")) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", "Organizer or Admin access required."));
        }
        try {
            String reason = req != null ? req.get("reason") : "";
            return ResponseEntity.ok(managementService.cancelEventByOrganizer(eventId, reason, p.getMobileNumber(), p.getRole()));
        } catch (SecurityException ex) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", ex.getMessage()));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", ex.getMessage()));
        }
    }

    @PostMapping("/organizer/events/{eventId}/tiers")
    public ResponseEntity<?> createTicketTier(
            @PathVariable String eventId,
            @RequestBody Map<String, Object> req,
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        AuthPrincipal p = getPrincipal(authHeader);
        if (p == null || !p.hasRole("ORGANIZER", "ADMIN")) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", "Organizer or Admin access required."));
        }
        try {
            return ResponseEntity.status(HttpStatus.CREATED).body(
                    managementService.upsertTicketTier(eventId, null, req, p.getMobileNumber(), p.getRole()));
        } catch (SecurityException ex) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", ex.getMessage()));
        } catch (IllegalStateException ex) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("message", ex.getMessage()));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(Map.of("message", ex.getMessage()));
        }
    }

    @PutMapping("/organizer/events/{eventId}/tiers/{tierId}")
    public ResponseEntity<?> updateTicketTier(
            @PathVariable String eventId,
            @PathVariable String tierId,
            @RequestBody Map<String, Object> req,
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        AuthPrincipal p = getPrincipal(authHeader);
        if (p == null || !p.hasRole("ORGANIZER", "ADMIN")) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", "Organizer or Admin access required."));
        }
        try {
            return ResponseEntity.ok(
                    managementService.upsertTicketTier(eventId, tierId, req, p.getMobileNumber(), p.getRole()));
        } catch (SecurityException ex) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", ex.getMessage()));
        } catch (IllegalStateException ex) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("message", ex.getMessage()));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(Map.of("message", ex.getMessage()));
        }
    }

    @DeleteMapping("/organizer/events/{eventId}/tiers/{tierId}")
    public ResponseEntity<?> deleteTicketTier(
            @PathVariable String eventId,
            @PathVariable String tierId,
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        AuthPrincipal p = getPrincipal(authHeader);
        if (p == null || !p.hasRole("ORGANIZER", "ADMIN")) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", "Organizer or Admin access required."));
        }
        try {
            managementService.deleteTicketTier(eventId, tierId, p.getMobileNumber(), p.getRole());
            return ResponseEntity.ok(Map.of("deleted", true));
        } catch (SecurityException ex) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", ex.getMessage()));
        } catch (IllegalStateException ex) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("message", ex.getMessage()));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", ex.getMessage()));
        }
    }

    @PostMapping("/organizer/events/{eventId}/tables")
    public ResponseEntity<?> createTableCategory(
            @PathVariable String eventId,
            @RequestBody Map<String, Object> req,
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        AuthPrincipal p = getPrincipal(authHeader);
        if (p == null || !p.hasRole("ORGANIZER", "ADMIN")) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", "Organizer or Admin access required."));
        }
        try {
            return ResponseEntity.status(HttpStatus.CREATED).body(
                    managementService.upsertTableCategory(eventId, null, req, p.getMobileNumber(), p.getRole()));
        } catch (SecurityException ex) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", ex.getMessage()));
        } catch (IllegalStateException ex) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("message", ex.getMessage()));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(Map.of("message", ex.getMessage()));
        }
    }

    @PutMapping("/organizer/events/{eventId}/tables/{tableId}")
    public ResponseEntity<?> updateTableCategory(
            @PathVariable String eventId,
            @PathVariable String tableId,
            @RequestBody Map<String, Object> req,
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        AuthPrincipal p = getPrincipal(authHeader);
        if (p == null || !p.hasRole("ORGANIZER", "ADMIN")) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", "Organizer or Admin access required."));
        }
        try {
            return ResponseEntity.ok(
                    managementService.upsertTableCategory(eventId, tableId, req, p.getMobileNumber(), p.getRole()));
        } catch (SecurityException ex) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", ex.getMessage()));
        } catch (IllegalStateException ex) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("message", ex.getMessage()));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(Map.of("message", ex.getMessage()));
        }
    }

    @DeleteMapping("/organizer/events/{eventId}/tables/{tableId}")
    public ResponseEntity<?> deleteTableCategory(
            @PathVariable String eventId,
            @PathVariable String tableId,
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        AuthPrincipal p = getPrincipal(authHeader);
        if (p == null || !p.hasRole("ORGANIZER", "ADMIN")) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", "Organizer or Admin access required."));
        }
        try {
            managementService.deleteTableCategory(eventId, tableId, p.getMobileNumber(), p.getRole());
            return ResponseEntity.ok(Map.of("deleted", true));
        } catch (SecurityException ex) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", ex.getMessage()));
        } catch (IllegalStateException ex) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("message", ex.getMessage()));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", ex.getMessage()));
        }
    }

    @GetMapping("/organizer/venues/{venueId}/staff")
    public ResponseEntity<?> listVenueStaff(
            @PathVariable String venueId,
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        AuthPrincipal p = getPrincipal(authHeader);
        if (p == null || !p.hasRole("ORGANIZER", "ADMIN")) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", "Organizer or Admin access required."));
        }
        try {
            return ResponseEntity.ok(managementService.listVenueStaff(venueId, p.getMobileNumber(), p.getRole()));
        } catch (SecurityException ex) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", ex.getMessage()));
        }
    }

    @PostMapping("/organizer/venues/{venueId}/staff")
    public ResponseEntity<?> assignVenueStaff(
            @PathVariable String venueId,
            @RequestBody Map<String, String> req,
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        AuthPrincipal p = getPrincipal(authHeader);
        if (p == null || !p.hasRole("ORGANIZER", "ADMIN")) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", "Organizer or Admin access required."));
        }
        try {
            return ResponseEntity.ok(managementService.assignStaff(
                    venueId, req.get("staffMobile"), req.get("staffName"), p.getMobileNumber(), p.getRole()));
        } catch (SecurityException ex) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", ex.getMessage()));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(Map.of("message", ex.getMessage()));
        }
    }

    @DeleteMapping("/organizer/venues/{venueId}/staff/{staffMobile}")
    public ResponseEntity<?> removeVenueStaff(
            @PathVariable String venueId,
            @PathVariable String staffMobile,
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        AuthPrincipal p = getPrincipal(authHeader);
        if (p == null || !p.hasRole("ORGANIZER", "ADMIN")) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", "Organizer or Admin access required."));
        }
        try {
            managementService.removeStaff(venueId, staffMobile, p.getMobileNumber(), p.getRole());
            return ResponseEntity.ok(Map.of("removed", true));
        } catch (SecurityException ex) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", ex.getMessage()));
        }
    }

    @GetMapping("/organizer/analytics")
    public ResponseEntity<?> getOrganizerAnalytics(@RequestHeader(value = "Authorization", required = false) String authHeader) {
        AuthPrincipal p = getPrincipal(authHeader);
        if (p == null || !p.hasRole("ORGANIZER", "ADMIN")) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", "Organizer or Admin access required."));
        }
        return ResponseEntity.ok(managementService.getOrganizerAnalytics(p.getMobileNumber(), p.getRole()));
    }

    // ==================== ADMIN OPERATIONS & MODERATION ====================

    @GetMapping("/admin/venues")
    public ResponseEntity<?> adminListVenues(
            @RequestParam(required = false) String status,
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        AuthPrincipal p = getPrincipal(authHeader);
        if (p == null || !p.hasRole("ADMIN")) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", "Admin role required."));
        }
        return ResponseEntity.ok(managementService.getAllVenuesForAdmin(status));
    }

    @PostMapping("/admin/venues/{venueId}/approve")
    public ResponseEntity<?> adminApproveVenue(
            @PathVariable String venueId,
            @RequestBody(required = false) Map<String, Object> req,
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        AuthPrincipal p = getPrincipal(authHeader);
        if (p == null || !p.hasRole("ADMIN")) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", "Admin role required."));
        }
        Boolean verified = req != null && req.get("verified") instanceof Boolean b ? b : Boolean.TRUE;
        Boolean featured = req != null && req.get("featured") instanceof Boolean b ? b : null;
        return ResponseEntity.ok(managementService.approveOrRejectVenue(
                venueId, true, null, verified, featured, p.getMobileNumber()));
    }

    @PostMapping("/admin/venues/{venueId}/reject")
    public ResponseEntity<?> adminRejectVenue(
            @PathVariable String venueId,
            @RequestBody(required = false) Map<String, Object> req,
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        AuthPrincipal p = getPrincipal(authHeader);
        if (p == null || !p.hasRole("ADMIN")) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", "Admin role required."));
        }
        String reason = req != null && req.get("reason") != null ? String.valueOf(req.get("reason")) : "Rejected by moderator";
        return ResponseEntity.ok(managementService.approveOrRejectVenue(
                venueId, false, reason, false, false, p.getMobileNumber()));
    }

    @GetMapping("/admin/reviews")
    public ResponseEntity<?> adminListReviews(
            @RequestParam(required = false, defaultValue = "QUEUE") String status,
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        AuthPrincipal p = getPrincipal(authHeader);
        if (p == null || !p.hasRole("ADMIN")) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", "Admin role required."));
        }
        return ResponseEntity.ok(reviewService.getReviewsForModeration(status));
    }

    @PostMapping("/admin/reviews/{reviewId}/moderate")
    public ResponseEntity<?> adminModerateReview(
            @PathVariable Long reviewId,
            @RequestBody Map<String, String> req,
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        AuthPrincipal p = getPrincipal(authHeader);
        if (p == null || !p.hasRole("ADMIN")) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", "Admin role required."));
        }
        try {
            return ResponseEntity.ok(reviewService.moderateReview(
                    reviewId, req.get("status"), req.get("reason"), p.getMobileNumber()));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(Map.of("message", ex.getMessage()));
        }
    }

    @GetMapping("/admin/sponsored-listings")
    public ResponseEntity<?> adminListSponsored(@RequestHeader(value = "Authorization", required = false) String authHeader) {
        AuthPrincipal p = getPrincipal(authHeader);
        if (p == null || !p.hasRole("ADMIN")) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", "Admin role required."));
        }
        return ResponseEntity.ok(managementService.getAllSponsoredListingsForAdmin());
    }

    @PostMapping("/admin/sponsored-listings")
    public ResponseEntity<?> adminCreateSponsored(
            @RequestBody Map<String, Object> req,
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        AuthPrincipal p = getPrincipal(authHeader);
        if (p == null || !p.hasRole("ADMIN")) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", "Admin role required."));
        }
        return ResponseEntity.status(HttpStatus.CREATED).body(managementService.saveSponsoredListing(null, req, p.getMobileNumber()));
    }

    @PutMapping("/admin/sponsored-listings/{id}")
    public ResponseEntity<?> adminUpdateSponsored(
            @PathVariable String id,
            @RequestBody Map<String, Object> req,
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        AuthPrincipal p = getPrincipal(authHeader);
        if (p == null || !p.hasRole("ADMIN")) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", "Admin role required."));
        }
        return ResponseEntity.ok(managementService.saveSponsoredListing(id, req, p.getMobileNumber()));
    }

    @DeleteMapping("/admin/sponsored-listings/{id}")
    public ResponseEntity<?> adminDeleteSponsored(
            @PathVariable String id,
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        AuthPrincipal p = getPrincipal(authHeader);
        if (p == null || !p.hasRole("ADMIN")) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", "Admin role required."));
        }
        managementService.deleteSponsoredListing(id, p.getMobileNumber());
        return ResponseEntity.ok(Map.of("deleted", true));
    }

    @GetMapping("/admin/refunds")
    public ResponseEntity<?> adminRefundQueue(@RequestHeader(value = "Authorization", required = false) String authHeader) {
        AuthPrincipal p = getPrincipal(authHeader);
        if (p == null || !p.hasRole("ADMIN")) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", "Admin role required."));
        }
        return ResponseEntity.ok(managementService.getAdminRefundQueue());
    }

    @PostMapping("/admin/refunds/{bookingReference}/confirm")
    public ResponseEntity<?> adminConfirmRefund(
            @PathVariable String bookingReference,
            @RequestBody(required = false) Map<String, String> req,
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        AuthPrincipal p = getPrincipal(authHeader);
        if (p == null || !p.hasRole("ADMIN")) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", "Admin role required."));
        }
        try {
            return ResponseEntity.ok(managementService.confirmRefundManually(
                    bookingReference, p.getMobileNumber(), req != null ? req.get("note") : ""));
        } catch (IllegalStateException ex) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("message", ex.getMessage()));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", ex.getMessage()));
        }
    }

    @GetMapping("/admin/audit-logs")
    public ResponseEntity<?> adminAuditLogs(@RequestHeader(value = "Authorization", required = false) String authHeader) {
        AuthPrincipal p = getPrincipal(authHeader);
        if (p == null || !p.hasRole("ADMIN")) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", "Admin role required."));
        }
        return ResponseEntity.ok(managementService.getRecentAuditLogs());
    }
}

