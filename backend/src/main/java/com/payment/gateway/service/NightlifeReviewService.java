package com.payment.gateway.service;

import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.*;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.payment.gateway.entity.*;
import com.payment.gateway.repository.*;

@Service
public class NightlifeReviewService {

    private final NightlifeReviewRepository reviewRepository;
    private final BookingOrderRepository bookingOrderRepository;
    private final NightlifeEventRepository eventRepository;
    private final NightlifeVenueRepository venueRepository;
    private final PaymentRepository paymentRepository;
    private final PassCheckInLogRepository checkInLogRepository;
    private final AuditService auditService;
    private final ObjectMapper objectMapper;

    public NightlifeReviewService(
            NightlifeReviewRepository reviewRepository,
            BookingOrderRepository bookingOrderRepository,
            NightlifeEventRepository eventRepository,
            NightlifeVenueRepository venueRepository,
            PaymentRepository paymentRepository,
            PassCheckInLogRepository checkInLogRepository,
            AuditService auditService,
            ObjectMapper objectMapper) {
        this.reviewRepository = reviewRepository;
        this.bookingOrderRepository = bookingOrderRepository;
        this.eventRepository = eventRepository;
        this.venueRepository = venueRepository;
        this.paymentRepository = paymentRepository;
        this.checkInLogRepository = checkInLogRepository;
        this.auditService = auditService;
        this.objectMapper = objectMapper;
    }

    public Map<String, Object> checkReviewEligibility(String bookingReference, String userMobile) {
        BookingOrder order = bookingOrderRepository.findByBookingReference(bookingReference)
                .orElseThrow(() -> new IllegalArgumentException("Booking not found: " + bookingReference));

        Optional<NightlifeReview> existingReview = reviewRepository.findByBookingReference(bookingReference);

        boolean ownedByUser = userMobile == null
                || userMobile.equals(order.getUserMobile())
                || userMobile.equals(order.getAttendeePhone());

        boolean confirmedAndNotCancelled = "CONFIRMED".equalsIgnoreCase(order.getBookingStatus())
                && !"CONFIRMED".equalsIgnoreCase(order.getRefundStatus());

        boolean paid = paymentRepository.findByBookingReference(bookingReference).stream()
                .anyMatch(p -> "SUCCESS".equalsIgnoreCase(p.getPaymentStatus()));

        NightlifeEvent ev = eventRepository.findById(order.getEventId()).orElse(null);
        boolean eventEnded = false;
        if (ev != null) {
            ZoneId zone = ZoneId.of(ev.getTimezone() != null ? ev.getTimezone() : "Asia/Kolkata");
            eventEnded = LocalDateTime.now(zone).isAfter(ev.getEndDateTime()) || "COMPLETED".equalsIgnoreCase(ev.getStatus());
        }

        boolean checkedIn = checkInLogRepository.existsByBookingReference(bookingReference);

        boolean eligible = ownedByUser && confirmedAndNotCancelled && paid && eventEnded;

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("bookingReference", bookingReference);
        res.put("eligible", eligible);
        res.put("eventEnded", eventEnded);
        res.put("verifiedCheckIn", checkedIn);
        res.put("alreadyReviewed", existingReview.isPresent());
        res.put("existingReview", existingReview.map(this::toPrivateOwnerDto).orElse(null));
        return res;
    }

    @Transactional(transactionManager = "eventsTransactionManager")
    public Map<String, Object> submitOrUpdateReview(
            String bookingReference,
            String userMobile,
            String userFullName,
            int rating,
            List<String> tags,
            String reviewText,
            List<String> photoDataUrls) {

        if (rating < 1 || rating > 5) {
            throw new IllegalArgumentException("Rating must be between 1 and 5 stars.");
        }

        BookingOrder order = bookingOrderRepository.findByBookingReference(bookingReference)
                .orElseThrow(() -> new IllegalArgumentException("Booking not found"));

        if (userMobile != null && order.getUserMobile() != null && !order.getUserMobile().equals(userMobile)
                && !userMobile.equals(order.getAttendeePhone())) {
            throw new IllegalStateException("Only the authenticated booking owner can review this experience.");
        }

        if (!"CONFIRMED".equalsIgnoreCase(order.getBookingStatus()) || "CONFIRMED".equalsIgnoreCase(order.getRefundStatus())) {
            throw new IllegalStateException("Only paid, non-cancelled, non-refunded bookings can be reviewed.");
        }

        boolean paid = paymentRepository.findByBookingReference(bookingReference).stream()
                .anyMatch(p -> "SUCCESS".equalsIgnoreCase(p.getPaymentStatus()));
        if (!paid) {
            throw new IllegalStateException("Only settled paid bookings are eligible to submit a review.");
        }

        NightlifeEvent ev = eventRepository.findById(order.getEventId())
                .orElseThrow(() -> new IllegalStateException("Event not found for booking"));
        ZoneId zone = ZoneId.of(ev.getTimezone() != null ? ev.getTimezone() : "Asia/Kolkata");
        boolean eventEnded = LocalDateTime.now(zone).isAfter(ev.getEndDateTime()) || "COMPLETED".equalsIgnoreCase(ev.getStatus());
        if (!eventEnded) {
            throw new IllegalStateException("Reviews can be submitted only after the event end time has passed in the venue's local timezone.");
        }

        // Validate optional photos (allow up to 3 validated image data URLs or https image URLs, max 1.5MB each)
        List<String> validatedPhotos = new ArrayList<>();
        if (photoDataUrls != null) {
            if (photoDataUrls.size() > 3) {
                throw new IllegalArgumentException("Maximum 3 photos allowed per review.");
            }
            for (String p : photoDataUrls) {
                if (p == null || p.isBlank()) continue;
                String trimmed = p.trim();
                boolean isValidImageData = trimmed.startsWith("data:image/jpeg;base64,")
                        || trimmed.startsWith("data:image/png;base64,")
                        || trimmed.startsWith("data:image/webp;base64,")
                        || trimmed.startsWith("https://");
                if (!isValidImageData) {
                    throw new IllegalArgumentException("Unsupported photo format. Upload JPEG, PNG, or WebP images.");
                }
                if (trimmed.length() > 2_000_000) {
                    throw new IllegalArgumentException("Photo exceeds maximum allowed size.");
                }
                validatedPhotos.add(trimmed);
            }
        }

        Optional<NightlifeReview> existingOpt = reviewRepository.findByBookingReference(bookingReference);
        boolean isEdit = existingOpt.isPresent();
        NightlifeReview review = existingOpt.orElseGet(NightlifeReview::new);

        review.setBookingReference(bookingReference);
        review.setEventId(order.getEventId());
        review.setVenueId(order.getVenueId());
        review.setUserMobile(userMobile != null ? userMobile : order.getUserMobile());
        review.setReviewerDisplayName(maskDisplayName(userFullName != null ? userFullName : order.getAttendeeName()));
        review.setRating(rating);
        review.setReviewText(reviewText != null ? reviewText.trim() : "");
        review.setVerifiedCheckIn(checkInLogRepository.existsByBookingReference(bookingReference));
        // Photo uploads go to admin moderation queue (PENDING); text-only verified reviews publish immediately unless flagged later.
        review.setModerationStatus(validatedPhotos.isEmpty() ? "APPROVED" : "PENDING");

        try {
            review.setTagsJson(objectMapper.writeValueAsString(tags != null ? tags : Collections.emptyList()));
            review.setPhotoUrlsJson(objectMapper.writeValueAsString(validatedPhotos));
        } catch (Exception ex) {
            throw new IllegalStateException("Failed to serialize review metadata");
        }

        NightlifeReview saved = reviewRepository.save(review);

        recalculateRatings(order.getVenueId(), order.getEventId());

        auditService.record("NIGHTLIFE_REVIEW", String.valueOf(saved.getId()),
                isEdit ? "REVIEW_EDITED" : "REVIEW_CREATED",
                review.getUserMobile(), "CUSTOMER",
                Map.of("rating", rating, "venueId", order.getVenueId(), "eventId", order.getEventId()));

        return toPrivateOwnerDto(saved);
    }

    @Transactional(transactionManager = "eventsTransactionManager")
    public void recalculateRatings(String venueId, String eventId) {
        if (venueId != null) {
            List<NightlifeReview> venueReviews = reviewRepository.findByVenueIdAndModerationStatusOrderByCreatedAtDesc(venueId, "APPROVED");
            venueRepository.findById(venueId).ifPresent(venue -> {
                venue.setReviewCount(venueReviews.size());
                double avg = venueReviews.stream().mapToInt(NightlifeReview::getRating).average().orElse(0.0);
                venue.setAverageRating(Math.round(avg * 100.0) / 100.0);
                venueRepository.save(venue);
            });
        }
        if (eventId != null) {
            List<NightlifeReview> eventReviews = reviewRepository.findByEventIdAndModerationStatusOrderByCreatedAtDesc(eventId, "APPROVED");
            eventRepository.findById(eventId).ifPresent(ev -> {
                ev.setReviewCount(eventReviews.size());
                double avg = eventReviews.stream().mapToInt(NightlifeReview::getRating).average().orElse(0.0);
                ev.setAverageRating(Math.round(avg * 100.0) / 100.0);
                eventRepository.save(ev);
            });
        }
    }

    public Map<String, Object> getPublicVenueReviews(String venueId) {
        NightlifeVenue venue = venueRepository.findById(venueId)
                .orElseThrow(() -> new IllegalArgumentException("Venue not found"));
        List<NightlifeReview> reviews = reviewRepository.findByVenueIdAndModerationStatusOrderByCreatedAtDesc(venueId, "APPROVED");
        Map<String, NightlifeEvent> evMap = eventRepository.findByVenueIdAndActiveTrueOrderByStartDateTimeAsc(venueId)
                .stream().collect(Collectors.toMap(NightlifeEvent::getId, e -> e));

        List<Map<String, Object>> publicList = reviews.stream()
                .map(r -> toPublicReviewDto(r, evMap.get(r.getEventId())))
                .collect(Collectors.toList());

        Map<String, Integer> breakdown = computeRatingBreakdown(reviews);
        Map<String, Object> res = new LinkedHashMap<>();
        res.put("venueId", venueId);
        res.put("averageRating", Math.round(venue.getAverageRating() * 10.0) / 10.0);
        res.put("reviewCount", venue.getReviewCount());
        res.put("ratingBreakdown", breakdown);
        res.put("reviews", publicList);
        return res;
    }

    public Map<String, Object> getPublicEventReviews(String eventId) {
        NightlifeEvent ev = eventRepository.findById(eventId)
                .orElseThrow(() -> new IllegalArgumentException("Event not found"));
        List<NightlifeReview> reviews = reviewRepository.findByEventIdAndModerationStatusOrderByCreatedAtDesc(eventId, "APPROVED");
        List<Map<String, Object>> publicList = reviews.stream()
                .map(r -> toPublicReviewDto(r, ev))
                .collect(Collectors.toList());

        Map<String, Integer> breakdown = computeRatingBreakdown(reviews);
        Map<String, Object> res = new LinkedHashMap<>();
        res.put("eventId", eventId);
        res.put("averageRating", Math.round(ev.getAverageRating() * 10.0) / 10.0);
        res.put("reviewCount", ev.getReviewCount());
        res.put("ratingBreakdown", breakdown);
        res.put("reviews", publicList);
        return res;
    }

    private Map<String, Integer> computeRatingBreakdown(List<NightlifeReview> reviews) {
        Map<String, Integer> breakdown = new LinkedHashMap<>();
        for (int star = 5; star >= 1; star--) {
            breakdown.put(String.valueOf(star), 0);
        }
        for (NightlifeReview r : reviews) {
            if (r.getRating() != null && r.getRating() >= 1 && r.getRating() <= 5) {
                String k = String.valueOf(r.getRating());
                breakdown.put(k, breakdown.get(k) + 1);
            }
        }
        return breakdown;
    }

    public List<Map<String, Object>> getReviewsForModeration(String statusFilter) {
        List<NightlifeReview> list;
        if (statusFilter != null && !statusFilter.isBlank() && !"ALL".equalsIgnoreCase(statusFilter)) {
            if ("QUEUE".equalsIgnoreCase(statusFilter)) {
                list = reviewRepository.findByModerationStatusInOrderByCreatedAtDesc(List.of("PENDING", "FLAGGED"));
            } else {
                list = reviewRepository.findByModerationStatusInOrderByCreatedAtDesc(List.of(statusFilter.trim().toUpperCase(Locale.ROOT)));
            }
        } else {
            list = reviewRepository.findAllByOrderByCreatedAtDesc();
        }
        Map<String, NightlifeVenue> venues = venueRepository.findAll().stream()
                .collect(Collectors.toMap(NightlifeVenue::getId, v -> v));
        Map<String, NightlifeEvent> events = eventRepository.findAll().stream()
                .collect(Collectors.toMap(NightlifeEvent::getId, e -> e));

        return list.stream().map(r -> {
            NightlifeVenue v = venues.get(r.getVenueId());
            NightlifeEvent e = events.get(r.getEventId());
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", r.getId());
            m.put("venueId", r.getVenueId());
            m.put("venueName", v != null ? v.getName() : r.getVenueId());
            m.put("eventId", r.getEventId());
            m.put("eventTitle", e != null ? e.getTitle() : r.getEventId());
            m.put("reviewerDisplayName", r.getReviewerDisplayName());
            m.put("rating", r.getRating());
            m.put("tags", parseStringList(r.getTagsJson()));
            m.put("reviewText", r.getReviewText());
            m.put("photos", parseStringList(r.getPhotoUrlsJson()));
            m.put("verifiedCheckIn", r.isVerifiedCheckIn());
            m.put("moderationStatus", r.getModerationStatus());
            m.put("reportCount", r.getReportCount());
            m.put("lastReportReason", r.getLastReportReason());
            m.put("createdAt", r.getCreatedAt() != null ? r.getCreatedAt().toString() : null);
            return m;
        }).collect(Collectors.toList());
    }

    @Transactional(transactionManager = "eventsTransactionManager")
    public Map<String, Object> moderateReview(Long reviewId, String targetStatus, String reason, String adminMobile) {
        NightlifeReview review = reviewRepository.findById(reviewId)
                .orElseThrow(() -> new IllegalArgumentException("Review not found: " + reviewId));
        String norm = targetStatus != null ? targetStatus.trim().toUpperCase(Locale.ROOT) : "";
        if (!List.of("APPROVED", "REJECTED", "FLAGGED", "PENDING").contains(norm)) {
            throw new IllegalArgumentException("Invalid moderation status: " + targetStatus);
        }
        review.setModerationStatus(norm);
        if (reason != null && !reason.isBlank()) {
            review.setLastReportReason(reason.trim());
        }
        reviewRepository.save(review);
        recalculateRatings(review.getVenueId(), review.getEventId());

        auditService.record("NIGHTLIFE_REVIEW", String.valueOf(reviewId), "ADMIN_MODERATED_" + norm,
                adminMobile != null ? adminMobile : "ADMIN", "ADMIN",
                Map.of("status", norm, "note", reason != null ? reason : ""));

        return Map.of(
                "reviewId", reviewId,
                "moderationStatus", norm,
                "venueId", review.getVenueId(),
                "eventId", review.getEventId()
        );
    }

    @Transactional(transactionManager = "eventsTransactionManager")
    public Map<String, Object> reportReview(Long reviewId, String reason, String reporterId) {
        NightlifeReview review = reviewRepository.findById(reviewId)
                .orElseThrow(() -> new IllegalArgumentException("Review not found"));
        review.setReportCount(review.getReportCount() + 1);
        review.setLastReportReason(reason != null ? reason.trim() : "Inappropriate content");
        if (review.getReportCount() >= 3) {
            review.setModerationStatus("FLAGGED");
            reviewRepository.save(review);
            recalculateRatings(review.getVenueId(), review.getEventId());
        } else {
            reviewRepository.save(review);
        }
        auditService.record("NIGHTLIFE_REVIEW", String.valueOf(reviewId), "REVIEW_REPORTED",
                reporterId != null ? reporterId : "USER", "CUSTOMER", Map.of("reason", review.getLastReportReason()));
        return Map.of("reported", true, "reviewId", reviewId, "moderationStatus", review.getModerationStatus());
    }

    private Map<String, Object> toPublicReviewDto(NightlifeReview r, NightlifeEvent ev) {
        // Strictly omit bookingReference, userMobile, email, QR tokens or personal info!
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", r.getId());
        m.put("reviewerDisplayName", r.getReviewerDisplayName());
        m.put("rating", r.getRating());
        m.put("tags", parseStringList(r.getTagsJson()));
        m.put("reviewText", r.getReviewText());
        m.put("photos", parseStringList(r.getPhotoUrlsJson()));
        m.put("verifiedAttendee", true);
        m.put("verifiedCheckIn", r.isVerifiedCheckIn());
        m.put("eventTitle", ev != null ? ev.getTitle() : "Nightlife Event");
        m.put("eventDate", ev != null ? ev.getEventDate().toString() : null);
        m.put("reviewDate", r.getCreatedAt() != null ? r.getCreatedAt().toLocalDate().toString() : null);
        m.put("edited", r.getUpdatedAt() != null && r.getCreatedAt() != null && r.getUpdatedAt().isAfter(r.getCreatedAt().plusSeconds(2)));
        return m;
    }

    private Map<String, Object> toPrivateOwnerDto(NightlifeReview r) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", r.getId());
        m.put("bookingReference", r.getBookingReference());
        m.put("rating", r.getRating());
        m.put("tags", parseStringList(r.getTagsJson()));
        m.put("reviewText", r.getReviewText());
        m.put("photos", parseStringList(r.getPhotoUrlsJson()));
        m.put("moderationStatus", r.getModerationStatus());
        m.put("createdAt", r.getCreatedAt());
        m.put("updatedAt", r.getUpdatedAt());
        return m;
    }

    private String maskDisplayName(String fullName) {
        if (fullName == null || fullName.isBlank()) return "Verified Guest";
        String[] parts = fullName.trim().split("\\s+");
        if (parts.length == 1) return parts[0];
        return parts[0] + " " + parts[parts.length - 1].substring(0, 1).toUpperCase(Locale.ROOT) + ".";
    }

    private List<String> parseStringList(String json) {
        if (json == null || json.isBlank()) return Collections.emptyList();
        try {
            return objectMapper.readValue(json, new TypeReference<List<String>>() {});
        } catch (Exception ex) {
            return Collections.emptyList();
        }
    }
}

