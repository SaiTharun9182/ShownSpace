package com.payment.gateway.controller;

import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import com.payment.gateway.entity.BookingOrder;
import com.payment.gateway.entity.DigitalPass;
import com.payment.gateway.entity.NightlifeEvent;
import com.payment.gateway.entity.NightlifeReview;
import com.payment.gateway.entity.Payment;
import com.payment.gateway.entity.PaymentReceipt;
import com.payment.gateway.repository.BookingOrderRepository;
import com.payment.gateway.repository.DigitalPassRepository;
import com.payment.gateway.repository.NightlifeEventRepository;
import com.payment.gateway.repository.NightlifeReviewRepository;
import com.payment.gateway.repository.PaymentReceiptRepository;
import com.payment.gateway.repository.PaymentRepository;
import com.payment.gateway.service.EventService;

@RestController
@RequestMapping("/events-api/api/bookings")
public class BookingController {


    private final BookingOrderRepository bookingOrderRepository;
    private final PaymentRepository paymentRepository;
    private final PaymentReceiptRepository paymentReceiptRepository;
    private final EventService eventService;
    private final com.payment.gateway.service.GiftCardService giftCardService;
    private final DigitalPassRepository digitalPassRepository;
    private final NightlifeEventRepository nightlifeEventRepository;
    private final NightlifeReviewRepository nightlifeReviewRepository;

    public BookingController(
            BookingOrderRepository bookingOrderRepository,
            PaymentRepository paymentRepository,
            PaymentReceiptRepository paymentReceiptRepository,
            EventService eventService,
            com.payment.gateway.service.GiftCardService giftCardService,
            DigitalPassRepository digitalPassRepository,
            NightlifeEventRepository nightlifeEventRepository,
            NightlifeReviewRepository nightlifeReviewRepository) {
        this.bookingOrderRepository = bookingOrderRepository;
        this.paymentRepository = paymentRepository;
        this.paymentReceiptRepository = paymentReceiptRepository;
        this.eventService = eventService;
        this.giftCardService = giftCardService;
        this.digitalPassRepository = digitalPassRepository;
        this.nightlifeEventRepository = nightlifeEventRepository;
        this.nightlifeReviewRepository = nightlifeReviewRepository;
    }

    @GetMapping
    public ResponseEntity<List<BookingOrder>> getAllBookings() {
        return ResponseEntity.ok(bookingOrderRepository.findAllByOrderByCreatedAtDesc());
    }

    @GetMapping("/payment-summary")
    public ResponseEntity<Map<String, Object>> getPaymentDashboardSummary() {
        List<BookingOrder> allOrders = bookingOrderRepository.findAllByOrderByCreatedAtDesc();

        long totalCount = allOrders.size();
        long confirmedCount = allOrders.stream().filter(o -> "CONFIRMED".equalsIgnoreCase(o.getBookingStatus())).count();
        long cancelledCount = allOrders.stream().filter(o -> "CANCELLED".equalsIgnoreCase(o.getBookingStatus())).count();

        java.math.BigDecimal grossTotal = allOrders.stream()
                .map(o -> o.getGrandTotal() != null ? o.getGrandTotal() : java.math.BigDecimal.ZERO)
                .reduce(java.math.BigDecimal.ZERO, java.math.BigDecimal::add);

        java.math.BigDecimal netSettledTotal = allOrders.stream()
                .filter(o -> "CONFIRMED".equalsIgnoreCase(o.getBookingStatus()))
                .map(o -> o.getGrandTotal() != null ? o.getGrandTotal() : java.math.BigDecimal.ZERO)
                .reduce(java.math.BigDecimal.ZERO, java.math.BigDecimal::add);

        java.math.BigDecimal totalRefunded = allOrders.stream()
                .filter(o -> "CANCELLED".equalsIgnoreCase(o.getBookingStatus()))
                .map(o -> o.getRefundAmount() != null && o.getRefundAmount().compareTo(java.math.BigDecimal.ZERO) > 0
                        ? o.getRefundAmount()
                        : (o.getGrandTotal() != null ? o.getGrandTotal() : java.math.BigDecimal.ZERO))
                .reduce(java.math.BigDecimal.ZERO, java.math.BigDecimal::add);

        long activeRefundWindows = allOrders.stream()
                .filter(o -> "CONFIRMED".equalsIgnoreCase(o.getBookingStatus()))
                .filter(o -> {
                    java.time.LocalDateTime conf = o.getConfirmedAt() != null ? o.getConfirmedAt() : o.getCreatedAt();
                    return conf != null && java.time.Duration.between(conf, java.time.LocalDateTime.now()).toHours() < 24;
                })
                .count();

        Map<String, Object> summary = new LinkedHashMap<>();
        summary.put("totalBookings", totalCount);
        summary.put("confirmedBookings", confirmedCount);
        summary.put("cancelledBookings", cancelledCount);
        summary.put("grossTotal", grossTotal);
        summary.put("netSettledTotal", netSettledTotal);
        summary.put("totalRefunded", totalRefunded);
        summary.put("activeRefundWindows", activeRefundWindows);
        summary.put("policyNotice", "100% full refund within 24h grace period. All seats restored to inventory.");

        return ResponseEntity.ok(summary);
    }

    @GetMapping("/my-bookings")
    public ResponseEntity<List<Map<String, Object>>> getMyBookings(
            @RequestParam(required = false) String email,
            @RequestParam(required = false) String phone) {

        List<BookingOrder> orders = Collections.emptyList();
        if (email != null && !email.isBlank()) {
            orders = bookingOrderRepository.findByAttendeeEmailIgnoreCaseOrderByCreatedAtDesc(email.trim());
        } else if (phone != null && !phone.isBlank()) {
            orders = bookingOrderRepository.findByAttendeePhoneOrderByCreatedAtDesc(phone.trim());
        } else {
            orders = bookingOrderRepository.findAllByOrderByCreatedAtDesc();
        }

        List<Map<String, Object>> response = new ArrayList<>();
        for (BookingOrder order : orders) {
            Map<String, Object> map = new LinkedHashMap<>();
            map.put("id", order.getId());
            map.put("bookingReference", order.getBookingReference());
            map.put("eventId", order.getEventId());
            map.put("eventTitle", order.getEventTitle());
            map.put("eventDate", order.getEventDate());
            map.put("venue", order.getVenue());
            map.put("ticketTierName", order.getTicketTierName());
            map.put("unitPrice", order.getUnitPrice());
            map.put("quantity", order.getQuantity());
            map.put("subtotal", order.getSubtotal());
            map.put("convenienceFee", order.getConvenienceFee());
            map.put("gst", order.getGst());
            map.put("grandTotal", order.getGrandTotal());
            map.put("attendeeName", order.getAttendeeName());
            map.put("attendeeEmail", order.getAttendeeEmail());
            map.put("attendeePhone", order.getAttendeePhone());
            map.put("attendeeCity", order.getAttendeeCity());
            map.put("bookingStatus", order.getBookingStatus());
            map.put("paymentMode", order.getPaymentMode());
            map.put("roomId", order.getRoomId());
            map.put("roomCode", order.getRoomCode());
            boolean isSquad = (order.getRoomId() != null && !order.getRoomId().isBlank())
                    || "SQUAD_CREATOR".equalsIgnoreCase(order.getPaymentMode())
                    || "SQUAD_SPLIT".equalsIgnoreCase(order.getPaymentMode())
                    || (order.getBookingReference() != null && order.getBookingReference().startsWith("ZW-SB-"));
            map.put("isSquadBooking", isSquad);
            map.put("createdAt", order.getCreatedAt());
            map.put("confirmedAt", order.getConfirmedAt());
            map.put("seats", order.getSeatsJson() != null ? Arrays.asList(order.getSeatsJson().split(",\\s*")) : Collections.emptyList());

            // 24-hour Cancellation & Refund Policy Fields
            java.time.LocalDateTime confirmationTime = order.getConfirmedAt() != null ? order.getConfirmedAt() : order.getCreatedAt();
            long hoursElapsed = confirmationTime != null ? java.time.Duration.between(confirmationTime, java.time.LocalDateTime.now()).toHours() : 999;
            boolean canCancel = "CONFIRMED".equalsIgnoreCase(order.getBookingStatus()) && hoursElapsed < 24;
            map.put("canCancel", canCancel);
            map.put("hoursElapsed", hoursElapsed);
            map.put("cancellationHoursRemaining", Math.max(0, 24 - hoursElapsed));
            if (confirmationTime != null) {
                map.put("cancellationDeadline", confirmationTime.plusHours(24));
            }
            map.put("refundReference", order.getRefundReference());
            map.put("refundAmount", order.getRefundAmount());
            map.put("refundedAt", order.getRefundedAt());
            map.put("cancellationReason", order.getCancellationReason());

            // Attach payment & receipt if present
            List<Payment> payments = paymentRepository.findByBookingReference(order.getBookingReference());
            if (!payments.isEmpty()) {
                Payment latestPayment = payments.get(payments.size() - 1);
                map.put("paymentStatus", latestPayment.getPaymentStatus());
                map.put("paymentMethod", latestPayment.getPaymentMethod());
                map.put("transactionReference", latestPayment.getTransactionReference());
                map.put("receiptNumber", latestPayment.getReceiptNumber());

                Optional<PaymentReceipt> receipt = paymentReceiptRepository.findByPaymentId(latestPayment.getId());
                receipt.ifPresent(r -> map.put("receipt", r));
            } else {
                map.put("paymentStatus", "PENDING");
            }

            // Enrich Nightlife bookings with passes, table details & post-event review eligibility
            map.put("bookingDomain", order.getBookingDomain() != null ? order.getBookingDomain() : "EVENT");
            if ("NIGHTLIFE".equalsIgnoreCase(order.getBookingDomain())) {
                map.put("venueId", order.getVenueId());
                map.put("bookingType", order.getBookingType());
                map.put("tableCategoryName", order.getTableCategoryName());
                map.put("tableQuantity", order.getTableQuantity());
                map.put("tableReservationFee", order.getTableReservationFee());
                map.put("minimumSpendAtVenue", order.getMinimumSpendAtVenue());
                map.put("guestCount", order.getGuestCount());
                map.put("refundStatus", order.getRefundStatus());
                map.put("paymentEnvironment", order.getPaymentEnvironment());
                map.put("cancellationPolicySnapshot", order.getCancellationPolicySnapshot());
                List<DigitalPass> passes = digitalPassRepository.findByBookingReference(order.getBookingReference());
                map.put("passes", passes);

                NightlifeEvent nlEvent = nightlifeEventRepository.findById(order.getEventId()).orElse(null);
                boolean eventEnded = false;
                if (nlEvent != null) {
                    java.time.ZoneId zone = java.time.ZoneId.of(nlEvent.getTimezone() != null ? nlEvent.getTimezone() : "Asia/Kolkata");
                    eventEnded = java.time.LocalDateTime.now(zone).isAfter(nlEvent.getEndDateTime())
                            || "COMPLETED".equalsIgnoreCase(nlEvent.getStatus());
                    map.put("eventEndDateTime", nlEvent.getEndDateTime().toString());
                    map.put("eventTimezone", nlEvent.getTimezone());
                    map.put("eventSlug", nlEvent.getSlug());
                }
                boolean isSettled = "CONFIRMED".equalsIgnoreCase(order.getBookingStatus())
                        && "SUCCESS".equalsIgnoreCase(String.valueOf(map.get("paymentStatus")));
                map.put("eventEnded", eventEnded);
                map.put("reviewEligible", isSettled && eventEnded);
                Optional<NightlifeReview> rev = nightlifeReviewRepository.findByBookingReference(order.getBookingReference());
                rev.ifPresent(r -> map.put("existingReview", Map.of(
                        "id", r.getId(),
                        "rating", r.getRating(),
                        "reviewText", r.getReviewText() != null ? r.getReviewText() : "",
                        "moderationStatus", r.getModerationStatus(),
                        "createdAt", r.getCreatedAt().toString()
                )));
            }

            response.add(map);
        }

        return ResponseEntity.ok(response);
    }

    @GetMapping("/{bookingReference}")
    public ResponseEntity<?> getBookingDetails(@PathVariable String bookingReference) {
        Optional<BookingOrder> optOrder = bookingOrderRepository.findByBookingReference(bookingReference);
        if (optOrder.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("message", "Booking not found with reference: " + bookingReference));
        }

        BookingOrder order = optOrder.get();
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("booking", order);

        java.time.LocalDateTime confirmationTime = order.getConfirmedAt() != null ? order.getConfirmedAt() : order.getCreatedAt();
        long hoursElapsed = confirmationTime != null ? java.time.Duration.between(confirmationTime, java.time.LocalDateTime.now()).toHours() : 999;
        boolean canCancel = "CONFIRMED".equalsIgnoreCase(order.getBookingStatus()) && hoursElapsed < 24;
        map.put("canCancel", canCancel);
        map.put("hoursElapsed", hoursElapsed);
        map.put("cancellationHoursRemaining", Math.max(0, 24 - hoursElapsed));
        if (confirmationTime != null) {
            map.put("cancellationDeadline", confirmationTime.plusHours(24));
        }

        List<Payment> payments = paymentRepository.findByBookingReference(bookingReference);
        if (!payments.isEmpty()) {
            Payment latest = payments.get(payments.size() - 1);
            map.put("payment", latest);
            paymentReceiptRepository.findByPaymentId(latest.getId()).ifPresent(r -> map.put("receipt", r));
        }

        return ResponseEntity.ok(map);
    }

    @PatchMapping("/{bookingReference}/cancel")
    public ResponseEntity<?> cancelBooking(
            @PathVariable String bookingReference,
            @RequestBody(required = false) Map<String, String> body) {
        Optional<BookingOrder> optOrder = bookingOrderRepository.findByBookingReference(bookingReference);
        if (optOrder.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("message", "Booking not found with reference: " + bookingReference));
        }

        BookingOrder order = optOrder.get();
        if ("CANCELLED".equalsIgnoreCase(order.getBookingStatus())) {
            return ResponseEntity.badRequest().body(Map.of("message", "Booking is already cancelled"));
        }

        // Enforce 24-Hour Cancellation Policy
        java.time.LocalDateTime confirmationTime = order.getConfirmedAt() != null ? order.getConfirmedAt() : order.getCreatedAt();
        long hoursElapsed = confirmationTime != null ? java.time.Duration.between(confirmationTime, java.time.LocalDateTime.now()).toHours() : 999;
        if (hoursElapsed >= 24) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of(
                    "eligibleForRefund", false,
                    "message", "Cancellation window expired. Bookings can only be cancelled within 24 hours of confirmation as per refund policy.",
                    "hoursElapsed", hoursElapsed,
                    "policyNotice", "Non-refundable after 24 hours of booking confirmation.",
                    "refundPolicyUrl", "/refund-policy"
            ));
        }

        // Cancel order & generate refund reference
        order.setBookingStatus("CANCELLED");
        String refundRef = "RFND-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase(Locale.ROOT);
        order.setRefundReference(refundRef);
        order.setRefundAmount(order.getGrandTotal());
        order.setRefundedAt(java.time.LocalDateTime.now());
        if (body != null && body.containsKey("reason") && !body.get("reason").isBlank()) {
            order.setCancellationReason(body.get("reason").trim());
        } else {
            order.setCancellationReason("Customer requested within 24h refund window");
        }
        bookingOrderRepository.save(order);

        // Restore event capacity and tier seats
        if (eventService != null && order.getEventId() != null && order.getQuantity() != null) {
            eventService.restoreTierSeatsAndCapacity(order.getEventId(), order.getTicketTierId(), order.getQuantity());
        }

        // Restore gift card balance if used
        if (giftCardService != null && order.getGiftCardCode() != null && order.getGiftCardDeduction() != null) {
            giftCardService.restoreBalance(order.getGiftCardCode(), order.getGiftCardDeduction());
        }

        List<Payment> payments = paymentRepository.findByBookingReference(bookingReference);
        for (Payment p : payments) {
            p.setPaymentStatus("REFUNDED");
            paymentRepository.save(p);
        }

        return ResponseEntity.ok(Map.of(
                "message", "Booking " + bookingReference + " cancelled successfully. Full refund initiated.",
                "bookingStatus", "CANCELLED",
                "refundReference", refundRef,
                "refundAmount", order.getGrandTotal(),
                "refundedAt", order.getRefundedAt(),
                "restoredTickets", order.getQuantity()
        ));
    }

    @GetMapping("/{bookingReference}/qr")
    public ResponseEntity<?> getBookingQr(@PathVariable String bookingReference) {
        Optional<BookingOrder> optOrder = bookingOrderRepository.findByBookingReference(bookingReference);
        if (optOrder.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("message", "Booking not found with reference: " + bookingReference));
        }

        BookingOrder order = optOrder.get();
        String qrToken = "ZW-QR-" + order.getBookingReference() + "-" + Integer.toHexString(order.hashCode()).toUpperCase();
        String qrImageUrl = "https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=" + order.getBookingReference();

        Map<String, Object> map = new LinkedHashMap<>();
        map.put("bookingReference", order.getBookingReference());
        map.put("qrToken", qrToken);
        map.put("qrImageUrl", qrImageUrl);
        map.put("eventTitle", order.getEventTitle());
        map.put("attendeeName", order.getAttendeeName());
        map.put("ticketTierName", order.getTicketTierName());
        map.put("quantity", order.getQuantity());
        map.put("bookingStatus", order.getBookingStatus());
        map.put("checkInStatus", "CONFIRMED".equalsIgnoreCase(order.getBookingStatus()) ? "VALID_FOR_ENTRY" : "INVALID");

        return ResponseEntity.ok(map);
    }

    @PostMapping("/{bookingReference}/check-in")
    public ResponseEntity<?> checkInBooking(@PathVariable String bookingReference) {
        Optional<BookingOrder> optOrder = bookingOrderRepository.findByBookingReference(bookingReference);
        if (optOrder.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("message", "Booking not found with reference: " + bookingReference));
        }

        BookingOrder order = optOrder.get();
        if (!"CONFIRMED".equalsIgnoreCase(order.getBookingStatus())) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("message", "Ticket cannot be checked in. Current status: " + order.getBookingStatus()));
        }

        return ResponseEntity.ok(Map.of(
                "message", "Ticket scanned and verified successfully for " + order.getAttendeeName(),
                "bookingReference", order.getBookingReference(),
                "eventTitle", order.getEventTitle(),
                "quantity", order.getQuantity(),
                "checkedIn", true
        ));
    }
}
