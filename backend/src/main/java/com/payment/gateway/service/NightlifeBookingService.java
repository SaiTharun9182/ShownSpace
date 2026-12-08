package com.payment.gateway.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.*;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.payment.gateway.entity.*;
import com.payment.gateway.repository.*;

@Service
public class NightlifeBookingService {

    private static final Logger logger = LoggerFactory.getLogger(NightlifeBookingService.class);

    @Value("${payment.demo.enabled:true}")
    private boolean demoPaymentEnabled = true;

    @Value("${payment.mode:SANDBOX}")
    private String paymentMode = "SANDBOX";

    private final NightlifeVenueRepository venueRepository;
    private final NightlifeEventRepository eventRepository;
    private final NightlifeTicketTierRepository ticketTierRepository;
    private final NightlifeTableCategoryRepository tableCategoryRepository;
    private final BookingOrderRepository bookingOrderRepository;
    private final BookingGuestRepository bookingGuestRepository;
    private final PaymentRepository paymentRepository;
    private final PaymentReceiptRepository paymentReceiptRepository;
    private final CustomerRepository customerRepository;
    private final DigitalPassRepository digitalPassRepository;
    private final PassCheckInLogRepository checkInLogRepository;
    private final NightlifeEngagementEventRepository engagementRepository;
    private final VenueStaffAssignmentRepository staffAssignmentRepository;
    private final TicketHoldService ticketHoldService;
    private final CouponService couponService;
    private final GiftCardService giftCardService;
    private final RazorpayService razorpayService;
    private final PaymentReceiptService paymentReceiptService;
    private final EmailSenderService emailSenderService;
    private final NotificationBridgeService notificationBridgeService;
    private final AuditService auditService;

    public NightlifeBookingService(
            NightlifeVenueRepository venueRepository,
            NightlifeEventRepository eventRepository,
            NightlifeTicketTierRepository ticketTierRepository,
            NightlifeTableCategoryRepository tableCategoryRepository,
            BookingOrderRepository bookingOrderRepository,
            BookingGuestRepository bookingGuestRepository,
            PaymentRepository paymentRepository,
            PaymentReceiptRepository paymentReceiptRepository,
            CustomerRepository customerRepository,
            DigitalPassRepository digitalPassRepository,
            PassCheckInLogRepository checkInLogRepository,
            NightlifeEngagementEventRepository engagementRepository,
            VenueStaffAssignmentRepository staffAssignmentRepository,
            TicketHoldService ticketHoldService,
            CouponService couponService,
            GiftCardService giftCardService,
            RazorpayService razorpayService,
            PaymentReceiptService paymentReceiptService,
            EmailSenderService emailSenderService,
            NotificationBridgeService notificationBridgeService,
            AuditService auditService) {
        this.venueRepository = venueRepository;
        this.eventRepository = eventRepository;
        this.ticketTierRepository = ticketTierRepository;
        this.tableCategoryRepository = tableCategoryRepository;
        this.bookingOrderRepository = bookingOrderRepository;
        this.bookingGuestRepository = bookingGuestRepository;
        this.paymentRepository = paymentRepository;
        this.paymentReceiptRepository = paymentReceiptRepository;
        this.customerRepository = customerRepository;
        this.digitalPassRepository = digitalPassRepository;
        this.checkInLogRepository = checkInLogRepository;
        this.engagementRepository = engagementRepository;
        this.staffAssignmentRepository = staffAssignmentRepository;
        this.ticketHoldService = ticketHoldService;
        this.couponService = couponService;
        this.giftCardService = giftCardService;
        this.razorpayService = razorpayService;
        this.paymentReceiptService = paymentReceiptService;
        this.emailSenderService = emailSenderService;
        this.notificationBridgeService = notificationBridgeService;
        this.auditService = auditService;
    }

    public Map<String, Object> calculateServerQuote(
            String eventId,
            String ticketTierId,
            int ticketQuantity,
            String tableCategoryId,
            int tableQuantity,
            int guestCount,
            String promoCode,
            String giftCardCode,
            String giftCardPin) {

        NightlifeEvent event = eventRepository.findById(eventId)
                .filter(NightlifeEvent::isActive)
                .orElseThrow(() -> new IllegalArgumentException("Nightlife event not found: " + eventId));
        NightlifeVenue venue = venueRepository.findById(event.getVenueId())
                .orElseThrow(() -> new IllegalArgumentException("Venue not found for event"));

        BigDecimal ticketSubtotal = BigDecimal.ZERO;
        BigDecimal ticketUnitPrice = BigDecimal.ZERO;
        NightlifeTicketTier tier = null;
        if (ticketTierId != null && !ticketTierId.isBlank() && ticketQuantity > 0) {
            tier = ticketTierRepository.findById(ticketTierId)
                    .filter(t -> t.isActive() && t.getEventId().equals(event.getId()))
                    .orElseThrow(() -> new IllegalArgumentException("Invalid ticket tier for this event."));
            ticketUnitPrice = tier.getPrice();
            ticketSubtotal = ticketUnitPrice.multiply(BigDecimal.valueOf(ticketQuantity));
        }

        BigDecimal tableReservationFee = BigDecimal.ZERO;
        BigDecimal minimumSpendAtVenue = BigDecimal.ZERO;
        NightlifeTableCategory table = null;
        if (tableCategoryId != null && !tableCategoryId.isBlank() && tableQuantity > 0) {
            table = tableCategoryRepository.findById(tableCategoryId)
                    .filter(t -> t.isActive() && t.getEventId().equals(event.getId()))
                    .orElseThrow(() -> new IllegalArgumentException("Invalid table category for this event."));
            if (guestCount < table.getMinGuests() || guestCount > table.getMaxGuests() * tableQuantity) {
                throw new IllegalArgumentException("Guest count must be between " + table.getMinGuests()
                        + " and " + (table.getMaxGuests() * tableQuantity) + " for " + table.getName());
            }
            tableReservationFee = table.getReservationFee().multiply(BigDecimal.valueOf(tableQuantity));
            minimumSpendAtVenue = table.getMinimumSpend().multiply(BigDecimal.valueOf(tableQuantity));
        }

        if (ticketSubtotal.compareTo(BigDecimal.ZERO) == 0 && tableReservationFee.compareTo(BigDecimal.ZERO) == 0 && table == null && tier == null) {
            throw new IllegalArgumentException("Select at least one ticket tier or table category.");
        }

        BigDecimal onlineSubtotal = ticketSubtotal.add(tableReservationFee);
        BigDecimal platformFee = onlineSubtotal.multiply(new BigDecimal("0.04")).setScale(0, RoundingMode.HALF_UP);
        BigDecimal gst = platformFee.multiply(new BigDecimal("0.18")).setScale(0, RoundingMode.HALF_UP);

        BigDecimal discount = BigDecimal.ZERO;
        if (promoCode != null && !promoCode.isBlank()) {
            Map<String, Object> couponRes = couponService.validateAndCalculateDiscount(promoCode, onlineSubtotal, "parties", event.getId());
            if (Boolean.TRUE.equals(couponRes.get("valid")) && couponRes.get("discount") instanceof BigDecimal d) {
                discount = d;
            }
        }

        BigDecimal netBeforeGc = onlineSubtotal.add(platformFee).add(gst).subtract(discount).max(BigDecimal.ZERO);
        BigDecimal giftCardDeduction = BigDecimal.ZERO;
        if (giftCardCode != null && !giftCardCode.isBlank()) {
            Map<String, Object> gcRes = giftCardService.validateAndCalculateDeduction(giftCardCode, giftCardPin, netBeforeGc);
            if (Boolean.TRUE.equals(gcRes.get("valid")) && gcRes.get("deduction") instanceof BigDecimal d) {
                giftCardDeduction = d;
            }
        }

        BigDecimal grandTotal = netBeforeGc.subtract(giftCardDeduction).max(BigDecimal.ZERO);

        Map<String, Object> quote = new LinkedHashMap<>();
        quote.put("eventId", event.getId());
        quote.put("venueId", venue.getId());
        quote.put("ticketTierId", tier != null ? tier.getId() : null);
        quote.put("ticketTierName", tier != null ? tier.getName() : null);
        quote.put("ticketUnitPrice", ticketUnitPrice);
        quote.put("ticketQuantity", ticketQuantity);
        quote.put("ticketSubtotal", ticketSubtotal);
        quote.put("tableCategoryId", table != null ? table.getId() : null);
        quote.put("tableCategoryName", table != null ? table.getName() : null);
        quote.put("tableQuantity", tableQuantity);
        quote.put("tableReservationFee", tableReservationFee);
        quote.put("minimumSpendAtVenue", minimumSpendAtVenue);
        quote.put("onlineSubtotal", onlineSubtotal);
        quote.put("convenienceFee", platformFee);
        quote.put("gst", gst);
        quote.put("discount", discount);
        quote.put("giftCardDeduction", giftCardDeduction);
        quote.put("grandTotal", grandTotal);
        quote.put("cancellationPolicy", venue.getCancellationPolicy());
        return quote;
    }

    @Transactional(transactionManager = "eventsTransactionManager")
    public Map<String, Object> createNightlifeOrder(Map<String, Object> req, String authenticatedMobile) {
        String idempotencyKey = req.get("idempotencyKey") != null ? String.valueOf(req.get("idempotencyKey")).trim() : null;
        if (idempotencyKey != null && !idempotencyKey.isBlank()) {
            Optional<BookingOrder> existing = bookingOrderRepository.findByIdempotencyKey(idempotencyKey);
            if (existing.isPresent()) {
                BookingOrder ord = existing.get();
                List<Payment> pays = paymentRepository.findByBookingReference(ord.getBookingReference());
                Payment latest = pays.isEmpty() ? null : pays.get(pays.size() - 1);
                return buildOrderResponse(ord, latest, true);
            }
        }

        String holdToken = req.get("holdToken") != null ? String.valueOf(req.get("holdToken")).trim() : null;
        InventoryHold hold = ticketHoldService.validateAndMarkPaymentPending(holdToken);

        String eventId = String.valueOf(req.get("eventId"));
        if (!hold.getEventId().equals(eventId)) {
            throw new IllegalArgumentException("Hold token does not match selected event.");
        }

        int guestCount = req.get("guestCount") instanceof Number n ? n.intValue() : Math.max(1, hold.getTicketQuantity());
        String promoCode = req.get("promoCode") != null ? String.valueOf(req.get("promoCode")) : "";
        String giftCardCode = req.get("giftCardCode") != null ? String.valueOf(req.get("giftCardCode")) : "";
        String giftCardPin = req.get("giftCardPin") != null ? String.valueOf(req.get("giftCardPin")) : "";

        Map<String, Object> quote = calculateServerQuote(
                eventId,
                hold.getTicketTierId(),
                hold.getTicketQuantity(),
                hold.getTableCategoryId(),
                hold.getTableQuantity(),
                guestCount,
                promoCode,
                giftCardCode,
                giftCardPin
        );

        NightlifeEvent event = eventRepository.findById(eventId).orElseThrow();
        NightlifeVenue venue = venueRepository.findById(event.getVenueId()).orElseThrow();

        String attendeeName = String.valueOf(req.getOrDefault("attendeeName", "")).trim();
        String attendeeEmail = String.valueOf(req.getOrDefault("attendeeEmail", "")).trim();
        String attendeePhone = String.valueOf(req.getOrDefault("attendeePhone", "")).trim();
        if (attendeeName.isBlank() || attendeeEmail.isBlank() || attendeePhone.isBlank()) {
            throw new IllegalArgumentException("Primary guest name, email, and mobile number are required.");
        }
        boolean ageConfirmed = Boolean.TRUE.equals(req.get("ageConfirmed"));
        if (!ageConfirmed) {
            throw new IllegalArgumentException("You must confirm the venue's age eligibility and entry policy.");
        }

        Customer customer = customerRepository.findByEmail(attendeeEmail.toLowerCase(Locale.ROOT))
                .orElseGet(() -> {
                    Customer c = new Customer();
                    c.setFullName(attendeeName);
                    c.setEmail(attendeeEmail.toLowerCase(Locale.ROOT));
                    c.setMobileNumber(attendeePhone);
                    c.setPaymentStatus("PENDING");
                    return customerRepository.save(c);
                });

        String bookingRef = "ZW-NL-" + UUID.randomUUID().toString().replace("-", "").substring(0, 8).toUpperCase(Locale.ROOT);
        BigDecimal grandTotal = (BigDecimal) quote.get("grandTotal");
        long amountInPaise = grandTotal.multiply(BigDecimal.valueOf(100)).longValue();

        org.json.JSONObject rzpOrder = razorpayService.createOrder(
                Math.max(100L, amountInPaise),
                "INR",
                bookingRef,
                new org.json.JSONObject(Map.of("bookingReference", bookingRef, "eventId", eventId))
        );
        String providerOrderId = rzpOrder.optString("id", "order_" + UUID.randomUUID().toString().substring(0, 10));
        boolean isSimulatedOrder = rzpOrder.optBoolean("is_simulated", false);
        if (isSimulatedOrder && "PRODUCTION".equalsIgnoreCase(paymentMode)) {
            throw new IllegalStateException("Production payment gateway is not configured with live credentials.");
        }

        BookingOrder order = new BookingOrder();
        order.setBookingReference(bookingRef);
        order.setBookingDomain("NIGHTLIFE");
        order.setVenueId(venue.getId());
        order.setEventId(event.getId());
        order.setEventTitle(event.getTitle());
        order.setEventDate(event.getEventDate() + " • " + event.getDoorsOpenTime());
        order.setVenue(venue.getName() + ", " + venue.getLocality());
        order.setTicketTierId(hold.getTicketTierId());
        order.setTicketTierName((String) quote.get("ticketTierName"));
        order.setUnitPrice((BigDecimal) quote.get("ticketUnitPrice"));
        order.setQuantity(hold.getTicketQuantity() > 0 ? hold.getTicketQuantity() : Math.max(1, hold.getTableQuantity()));
        order.setTableCategoryId(hold.getTableCategoryId());
        order.setTableCategoryName((String) quote.get("tableCategoryName"));
        order.setTableQuantity(hold.getTableQuantity());
        order.setTableReservationFee((BigDecimal) quote.get("tableReservationFee"));
        order.setMinimumSpendAtVenue((BigDecimal) quote.get("minimumSpendAtVenue"));
        order.setGuestCount(guestCount);
        order.setBookingType(resolveBookingType(hold));
        order.setSubtotal((BigDecimal) quote.get("onlineSubtotal"));
        order.setConvenienceFee((BigDecimal) quote.get("convenienceFee"));
        order.setGst((BigDecimal) quote.get("gst"));
        order.setDiscount((BigDecimal) quote.get("discount"));
        order.setPromoCode(promoCode);
        order.setGiftCardCode(giftCardCode);
        order.setGiftCardDeduction((BigDecimal) quote.get("giftCardDeduction"));
        order.setGrandTotal(grandTotal);
        order.setAttendeeName(attendeeName);
        order.setAttendeeEmail(attendeeEmail);
        order.setAttendeePhone(attendeePhone);
        order.setAttendeeCity(venue.getCity());
        order.setUserMobile(authenticatedMobile != null ? authenticatedMobile : attendeePhone);
        order.setPaymentMode("DIRECT");
        order.setBookingStatus("PENDING");
        order.setRefundStatus("NONE");
        order.setHoldToken(holdToken);
        order.setProviderOrderId(providerOrderId);
        order.setIdempotencyKey(idempotencyKey != null && !idempotencyKey.isBlank() ? idempotencyKey : null);
        order.setSpecialRequests(req.get("specialRequests") != null ? String.valueOf(req.get("specialRequests")) : null);
        order.setCancellationPolicySnapshot(venue.getCancellationPolicy());
        order.setPaymentEnvironment(isSimulatedOrder ? "SANDBOX_TEST" : "PRODUCTION");
        order = bookingOrderRepository.save(order);

        // Save primary & additional guests (NO government ID numbers collected or stored)
        BookingGuest primary = new BookingGuest();
        primary.setBookingReference(bookingRef);
        primary.setFullName(attendeeName);
        primary.setEmail(attendeeEmail);
        primary.setPhone(attendeePhone);
        primary.setPrimaryGuest(true);
        primary.setAgeConfirmed(true);
        bookingGuestRepository.save(primary);

        if (req.get("additionalGuests") instanceof List<?> extraGuests) {
            for (Object gObj : extraGuests) {
                if (gObj instanceof Map<?, ?> gm) {
                    String gName = gm.get("fullName") != null ? String.valueOf(gm.get("fullName")).trim() : "";
                    if (!gName.isBlank()) {
                        BookingGuest guest = new BookingGuest();
                        guest.setBookingReference(bookingRef);
                        guest.setFullName(gName);
                        guest.setEmail(gm.get("email") != null ? String.valueOf(gm.get("email")).trim() : null);
                        guest.setPhone(gm.get("phone") != null ? String.valueOf(gm.get("phone")).trim() : null);
                        guest.setPrimaryGuest(false);
                        guest.setAgeConfirmed(true);
                        bookingGuestRepository.save(guest);
                    }
                }
            }
        }

        String method = String.valueOf(req.getOrDefault("paymentMethod", "UPI")).trim().toUpperCase(Locale.ROOT);
        Payment payment = new Payment();
        payment.setCustomerId(customer.getId());
        payment.setAmount(grandTotal);
        payment.setCurrency("INR");
        payment.setPaymentMethod(method);
        payment.setPaymentStatus("PENDING");
        payment.setVerificationStatus("PENDING");
        payment.setBookingReference(bookingRef);
        payment.setPaymentMode("NIGHTLIFE");
        payment.setPayerName(attendeeName);
        payment.setProviderOrderId(providerOrderId);
        payment.setTransactionReference("PENDING-" + providerOrderId);
        payment = paymentRepository.save(payment);

        return buildOrderResponse(order, payment, false);
    }

    @Transactional(transactionManager = "eventsTransactionManager")
    public Map<String, Object> verifyNightlifePayment(Map<String, Object> req) {
        Long paymentId = req.get("paymentId") instanceof Number n ? n.longValue() : null;
        if (paymentId == null) {
            throw new IllegalArgumentException("paymentId is required");
        }
        Payment payment = paymentRepository.findById(paymentId)
                .orElseThrow(() -> new IllegalArgumentException("Payment record not found"));

        if ("SUCCESS".equalsIgnoreCase(payment.getPaymentStatus()) && "VERIFIED".equalsIgnoreCase(payment.getVerificationStatus())) {
            BookingOrder ord = bookingOrderRepository.findByBookingReference(payment.getBookingReference()).orElseThrow();
            return buildVerifiedBookingPayload(ord, payment, true);
        }

        String orderId = String.valueOf(req.getOrDefault("razorpayOrderId", req.getOrDefault("orderId", ""))).trim();
        String providerPaymentId = String.valueOf(req.getOrDefault("razorpayPaymentId", "")).trim();
        String signature = String.valueOf(req.getOrDefault("razorpaySignature", "")).trim();
        String outcome = String.valueOf(req.getOrDefault("paymentOutcome", "SUCCESS")).trim().toUpperCase(Locale.ROOT);

        BookingOrder order = bookingOrderRepository.findByBookingReference(payment.getBookingReference())
                .orElseThrow(() -> new IllegalStateException("Booking order not found"));

        if (!payment.getProviderOrderId().equals(orderId)) {
            throw new IllegalArgumentException("Order ID mismatch.");
        }

        if ("FAILED".equals(outcome) || "CANCELLED".equals(outcome)) {
            payment.setPaymentStatus(outcome);
            payment.setVerificationStatus("FAILED");
            payment.setUpdatedAt(LocalDateTime.now());
            paymentRepository.save(payment);
            order.setBookingStatus(outcome);
            bookingOrderRepository.save(order);
            if (order.getHoldToken() != null) {
                ticketHoldService.releaseHold(order.getHoldToken());
            }
            return Map.of(
                    "verified", false,
                    "paymentStatus", outcome,
                    "bookingStatus", outcome,
                    "bookingReference", order.getBookingReference(),
                    "message", "Payment " + outcome.toLowerCase(Locale.ROOT) + ". Held inventory has been released."
            );
        }

        // Strict signature verification — no dummy signature bypass in production!
        boolean signatureValid = razorpayService.verifyPaymentSignature(orderId, providerPaymentId, signature);
        if (!signatureValid) {
            payment.setVerificationStatus("SIGNATURE_INVALID");
            payment.setPaymentStatus("FAILED");
            paymentRepository.save(payment);
            throw new IllegalArgumentException("Payment signature verification failed. Booking cannot be confirmed.");
        }

        // Consume durable inventory hold atomically
        if (order.getHoldToken() != null) {
            ticketHoldService.consumeNightlifeHold(order.getHoldToken());
        }

        payment.setPaymentStatus("SUCCESS");
        payment.setVerificationStatus("VERIFIED");
        payment.setProviderPaymentId(providerPaymentId);
        payment.setSignature(signature);
        payment.setTransactionReference(providerPaymentId);
        payment.setUpdatedAt(LocalDateTime.now());
        payment = paymentRepository.save(payment);

        order.setBookingStatus("CONFIRMED");
        order.setProviderPaymentId(providerPaymentId);
        order.setConfirmedAt(LocalDateTime.now());
        order = bookingOrderRepository.save(order);

        if (order.getPromoCode() != null && !order.getPromoCode().isBlank()) {
            couponService.recordCouponUsage(order.getPromoCode());
        }
        if (order.getGiftCardCode() != null && !order.getGiftCardCode().isBlank() && order.getGiftCardDeduction() != null) {
            giftCardService.deductBalance(order.getGiftCardCode(), order.getGiftCardDeduction());
        }

        // Generate Digital Passes
        List<DigitalPass> passes = issueDigitalPasses(order);

        // Receipt & Email
        try {
            PaymentReceipt receipt = paymentReceiptService.generateReceipt(payment.getId());
            payment.setReceiptNumber(receipt.getReceiptNumber());
            paymentRepository.save(payment);
            emailSenderService.sendReceipt(receipt);
        } catch (Exception ex) {
            logger.warn("Receipt generation notice: {}", ex.getMessage());
        }

        // Engagement & Notification
        engagementRepository.save(new NightlifeEngagementEvent(
                order.getVenueId(), order.getEventId(), "BOOKING", order.getUserMobile()));

        notificationBridgeService.sendNotification(
                order.getUserMobile(),
                "Confirmed: " + order.getEventTitle(),
                "Your nightlife pass " + order.getBookingReference() + " for " + order.getVenue() + " is confirmed.",
                "BOOKING_CONFIRMED"
        );

        auditService.record("NIGHTLIFE_BOOKING", order.getBookingReference(), "CONFIRMED",
                order.getUserMobile(), "CUSTOMER", Map.of("paymentId", payment.getId(), "environment", order.getPaymentEnvironment()));

        return buildVerifiedBookingPayload(order, payment, false);
    }

    /**
     * Generates a valid sandbox HMAC test signature ONLY when payment.demo.enabled=true and mode != PRODUCTION.
     */
    public Map<String, Object> createSandboxTestAuthorization(String orderId) {
        if (!demoPaymentEnabled || "PRODUCTION".equalsIgnoreCase(paymentMode)) {
            throw new IllegalStateException("Sandbox test authorization is disabled in production mode.");
        }
        String testPaymentId = "pay_sbx_" + UUID.randomUUID().toString().replace("-", "").substring(0, 12);
        String sig = razorpayService.generateTestSignature(orderId, testPaymentId);
        return Map.of(
                "sandboxTestMode", true,
                "razorpayOrderId", orderId,
                "razorpayPaymentId", testPaymentId,
                "razorpaySignature", sig
        );
    }

    private List<DigitalPass> issueDigitalPasses(BookingOrder order) {
        List<DigitalPass> existing = digitalPassRepository.findByBookingReference(order.getBookingReference());
        if (!existing.isEmpty()) return existing;

        NightlifeEvent ev = eventRepository.findById(order.getEventId()).orElse(null);
        LocalDateTime entryStart = ev != null ? LocalDateTime.of(ev.getEventDate(), ev.getDoorsOpenTime()) : LocalDateTime.now();
        LocalDateTime entryEnd = ev != null ? ev.getEndDateTime() : LocalDateTime.now().plusHours(8);

        List<DigitalPass> issued = new ArrayList<>();
        List<BookingGuest> guests = bookingGuestRepository.findByBookingReference(order.getBookingReference());

        if (order.getTicketTierId() != null && order.getQuantity() != null && order.getQuantity() > 0) {
            NightlifeTicketTier tier = ticketTierRepository.findById(order.getTicketTierId()).orElse(null);
            int guestsPerUnit = tier != null ? tier.getGuestsPerUnit() : 1;
            int totalAdmissions = Math.max(order.getQuantity() * guestsPerUnit, order.getGuestCount() != null ? order.getGuestCount() : 1);

            for (int i = 0; i < totalAdmissions; i++) {
                String holderName = i < guests.size() ? guests.get(i).getFullName()
                        : order.getAttendeeName() + " (Guest " + (i + 1) + ")";
                String passId = "PASS-" + UUID.randomUUID().toString().replace("-", "").substring(0, 10).toUpperCase(Locale.ROOT);
                String qrToken = "NLQR-" + order.getBookingReference() + "-" + (i + 1) + "-"
                        + UUID.randomUUID().toString().replace("-", "").substring(0, 8).toUpperCase(Locale.ROOT);

                DigitalPass pass = new DigitalPass();
                pass.setId(passId);
                pass.setBookingReference(order.getBookingReference());
                pass.setEventId(order.getEventId());
                pass.setVenueId(order.getVenueId());
                pass.setPassType("VIP_RESERVATION".equalsIgnoreCase(order.getBookingType()) ? "VIP_PACKAGE" : "ADMISSION");
                pass.setPassHolderName(holderName);
                pass.setTierOrTableName(order.getTicketTierName());
                pass.setTotalEntitlements(1);
                pass.setCheckedInCount(0);
                pass.setQrToken(qrToken);
                pass.setQrPayload(qrToken + "|" + order.getEventId() + "|" + order.getBookingReference());
                pass.setStatus("ACTIVE");
                pass.setEntryWindowStart(entryStart);
                pass.setEntryWindowEnd(entryEnd);
                issued.add(digitalPassRepository.save(pass));

                if (i < guests.size()) {
                    BookingGuest bg = guests.get(i);
                    bg.setPassId(passId);
                    bookingGuestRepository.save(bg);
                }
            }
        }

        if (order.getTableCategoryId() != null && order.getTableQuantity() != null && order.getTableQuantity() > 0) {
            String passId = "TBLP-" + UUID.randomUUID().toString().replace("-", "").substring(0, 10).toUpperCase(Locale.ROOT);
            String qrToken = "NLTBL-" + order.getBookingReference() + "-"
                    + UUID.randomUUID().toString().replace("-", "").substring(0, 8).toUpperCase(Locale.ROOT);

            DigitalPass tablePass = new DigitalPass();
            tablePass.setId(passId);
            tablePass.setBookingReference(order.getBookingReference());
            tablePass.setEventId(order.getEventId());
            tablePass.setVenueId(order.getVenueId());
            tablePass.setPassType("TABLE_RESERVATION");
            tablePass.setPassHolderName(order.getAttendeeName());
            tablePass.setTierOrTableName(order.getTableQuantity() + "x " + order.getTableCategoryName());
            tablePass.setTotalEntitlements(order.getGuestCount() != null ? order.getGuestCount() : 4);
            tablePass.setCheckedInCount(0);
            tablePass.setQrToken(qrToken);
            tablePass.setQrPayload(qrToken + "|" + order.getEventId() + "|TABLE");
            tablePass.setStatus("ACTIVE");
            tablePass.setEntryWindowStart(entryStart);
            tablePass.setEntryWindowEnd(entryEnd);
            issued.add(digitalPassRepository.save(tablePass));
        }

        return issued;
    }

    @Transactional(transactionManager = "eventsTransactionManager")
    public Map<String, Object> checkInPass(String qrTokenOrBookingRef, int guestsToAdmit, String staffMobile, String staffName, String expectedVenueId) {
        return checkInPass(qrTokenOrBookingRef, guestsToAdmit, staffMobile, staffName, expectedVenueId, false);
    }

    @Transactional(transactionManager = "eventsTransactionManager")
    public Map<String, Object> checkInPass(String qrTokenOrBookingRef, int guestsToAdmit, String staffMobile, String staffName, String expectedVenueId, boolean isAdmin) {
        if (guestsToAdmit <= 0) {
            throw new IllegalArgumentException("guestsToAdmit must be at least 1");
        }

        DigitalPass pass = digitalPassRepository.findByQrToken(qrTokenOrBookingRef.trim())
                .orElseGet(() -> {
                    List<DigitalPass> byRef = digitalPassRepository.findByBookingReference(qrTokenOrBookingRef.trim());
                    return byRef.stream().filter(p -> p.getCheckedInCount() < p.getTotalEntitlements()).findFirst()
                            .orElse(byRef.isEmpty() ? null : byRef.get(0));
                });

        if (pass == null) {
            throw new IllegalArgumentException("No digital pass found for QR token or booking reference: " + qrTokenOrBookingRef);
        }

        if (expectedVenueId != null && !expectedVenueId.isBlank() && !expectedVenueId.equals(pass.getVenueId())) {
            throw new IllegalStateException("Venue mismatch: pass belongs to venue " + pass.getVenueId());
        }

        if (!isAdmin && staffMobile != null && !staffMobile.isBlank()) {
            List<VenueStaffAssignment> assigned = staffAssignmentRepository.findByStaffMobileAndActiveTrue(staffMobile);
            boolean allowed = assigned.stream().anyMatch(a -> a.getVenueId().equals(pass.getVenueId()));
            if (!allowed) {
                throw new SecurityException("Gate access denied: you are not assigned as check-in staff for venue " + pass.getVenueId());
            }
        }

        BookingOrder order = bookingOrderRepository.findByBookingReference(pass.getBookingReference())
                .orElseThrow(() -> new IllegalStateException("Booking order missing"));

        if (!"CONFIRMED".equalsIgnoreCase(order.getBookingStatus())) {
            throw new IllegalStateException("Booking is not confirmed (status: " + order.getBookingStatus() + ")");
        }

        List<Payment> pays = paymentRepository.findByBookingReference(order.getBookingReference());
        boolean paid = pays.stream().anyMatch(p -> "SUCCESS".equalsIgnoreCase(p.getPaymentStatus()));
        if (!paid) {
            throw new IllegalStateException("Payment is not settled for this booking.");
        }

        if ("CANCELLED".equalsIgnoreCase(pass.getStatus()) || "EXPIRED".equalsIgnoreCase(pass.getStatus())) {
            throw new IllegalStateException("Pass is " + pass.getStatus());
        }

        NightlifeEvent ev = eventRepository.findById(pass.getEventId()).orElse(null);
        if (ev != null) {
            ZoneId zone = ZoneId.of(ev.getTimezone() != null ? ev.getTimezone() : "Asia/Kolkata");
            LocalDateTime now = LocalDateTime.now(zone);
            if (pass.getEntryWindowEnd() != null && now.isAfter(pass.getEntryWindowEnd().plusHours(1))) {
                throw new IllegalStateException("Event entry window has ended.");
            }
        }

        int remaining = pass.getTotalEntitlements() - pass.getCheckedInCount();
        if (remaining <= 0) {
            throw new IllegalStateException("Duplicate entry denied: all " + pass.getTotalEntitlements() + " entitlement(s) already checked in.");
        }
        if (guestsToAdmit > remaining) {
            throw new IllegalStateException("Only " + remaining + " remaining guest entitlement(s) on this pass.");
        }

        pass.setCheckedInCount(pass.getCheckedInCount() + guestsToAdmit);
        pass.setStatus(pass.getCheckedInCount() >= pass.getTotalEntitlements() ? "CHECKED_IN" : "PARTIALLY_CHECKED_IN");
        digitalPassRepository.save(pass);

        PassCheckInLog log = new PassCheckInLog();
        log.setPassId(pass.getId());
        log.setBookingReference(pass.getBookingReference());
        log.setEventId(pass.getEventId());
        log.setVenueId(pass.getVenueId());
        log.setGuestsAdmitted(guestsToAdmit);
        log.setStaffIdentifier(staffMobile);
        log.setStaffName(staffName != null ? staffName : "Gate Staff");
        log.setCheckInMethod(qrTokenOrBookingRef.startsWith("NL") ? "QR_SCAN" : "MANUAL_LOOKUP");
        log.setCheckedInAt(LocalDateTime.now());
        checkInLogRepository.save(log);

        auditService.record("DIGITAL_PASS", pass.getId(), "CHECK_IN", staffMobile, "STAFF",
                Map.of("guestsAdmitted", guestsToAdmit, "checkedInCount", pass.getCheckedInCount(), "totalEntitlements", pass.getTotalEntitlements()));

        Map<String, Object> resp = new LinkedHashMap<>();
        resp.put("checkedIn", true);
        resp.put("pass", pass);
        resp.put("bookingReference", order.getBookingReference());
        resp.put("eventTitle", order.getEventTitle());
        resp.put("venue", order.getVenue());
        resp.put("guestsAdmitted", guestsToAdmit);
        resp.put("remainingEntitlements", pass.getTotalEntitlements() - pass.getCheckedInCount());
        resp.put("checkedInAt", log.getCheckedInAt().toString());
        resp.put("staffIdentifier", staffMobile);
        return resp;
    }

    public Map<String, Object> lookupForCheckIn(String query) {
        return lookupForCheckIn(query, null, true);
    }

    public Map<String, Object> lookupForCheckIn(String query, String staffMobile, boolean isAdmin) {
        String q = query != null ? query.trim() : "";
        Optional<DigitalPass> byQr = digitalPassRepository.findByQrToken(q);
        String bookingRef = byQr.map(DigitalPass::getBookingReference).orElse(q);
        BookingOrder order = bookingOrderRepository.findByBookingReference(bookingRef)
                .orElseThrow(() -> new IllegalArgumentException("Booking not found for: " + q));
        if (!isAdmin && staffMobile != null && !staffMobile.isBlank()) {
            boolean allowed = staffAssignmentRepository.findByStaffMobileAndActiveTrue(staffMobile).stream()
                    .anyMatch(a -> a.getVenueId().equals(order.getVenueId()));
            if (!allowed) {
                throw new SecurityException("Gate access denied: pass belongs to another venue not assigned to your account.");
            }
        }
        List<DigitalPass> passes = digitalPassRepository.findByBookingReference(bookingRef);
        List<PassCheckInLog> logs = checkInLogRepository.findByBookingReferenceOrderByCheckedInAtDesc(bookingRef);
        return Map.of(
                "booking", order,
                "passes", passes,
                "checkInLogs", logs
        );
    }

    @Transactional(transactionManager = "eventsTransactionManager")
    public Map<String, Object> cancelNightlifeBooking(String bookingReference, String reason, String actorMobile, boolean isAdmin) {
        BookingOrder order = bookingOrderRepository.findByBookingReference(bookingReference)
                .orElseThrow(() -> new IllegalArgumentException("Booking not found: " + bookingReference));

        if (!isAdmin && actorMobile != null && order.getUserMobile() != null && !order.getUserMobile().equals(actorMobile)) {
            throw new IllegalStateException("You are not authorized to cancel this booking.");
        }
        if ("CANCELLED".equalsIgnoreCase(order.getBookingStatus())) {
            throw new IllegalStateException("Booking is already cancelled.");
        }
        if (checkInLogRepository.existsByBookingReference(bookingReference)) {
            throw new IllegalStateException("Checked-in bookings cannot be cancelled.");
        }

        NightlifeEvent ev = eventRepository.findById(order.getEventId()).orElse(null);
        ZoneId zone = ZoneId.of(ev != null && ev.getTimezone() != null ? ev.getTimezone() : "Asia/Kolkata");
        LocalDateTime now = LocalDateTime.now(zone);

        if (ev != null && now.isAfter(ev.getStartDateTime())) {
            throw new IllegalStateException("Cancellation window closed because the event has already started.");
        }

        BigDecimal refundAmount = order.getGrandTotal();
        if (ev != null && now.isAfter(ev.getStartDateTime().minusHours(6))) {
            refundAmount = order.getGrandTotal().multiply(new BigDecimal("0.50")).setScale(0, RoundingMode.HALF_UP);
        }

        // Restore relational ticket & table inventory atomically
        if (order.getTicketTierId() != null && order.getQuantity() != null && order.getQuantity() > 0) {
            ticketTierRepository.findByIdForUpdate(order.getTicketTierId()).ifPresent(tier -> {
                tier.setAvailableQuantity(Math.min(tier.getTotalQuantity(), tier.getAvailableQuantity() + order.getQuantity()));
                ticketTierRepository.save(tier);
            });
        }
        if (order.getTableCategoryId() != null && order.getTableQuantity() != null && order.getTableQuantity() > 0) {
            tableCategoryRepository.findByIdForUpdate(order.getTableCategoryId()).ifPresent(tbl -> {
                tbl.setAvailableTables(Math.min(tbl.getTotalTables(), tbl.getAvailableTables() + order.getTableQuantity()));
                tableCategoryRepository.save(tbl);
            });
        }

        // Cancel passes
        List<DigitalPass> passes = digitalPassRepository.findByBookingReference(bookingReference);
        for (DigitalPass p : passes) {
            p.setStatus("CANCELLED");
            digitalPassRepository.save(p);
        }

        // Refund handling: only mark CONFIRMED in sandbox/provider-confirmed flow; in production if real refund fails/pending, mark REQUESTED until webhook/provider confirms
        String refundRef = "RFND-" + UUID.randomUUID().toString().replace("-", "").substring(0, 8).toUpperCase(Locale.ROOT);
        order.setBookingStatus("CANCELLED");
        order.setRefundReference(refundRef);
        order.setRefundAmount(refundAmount);
        order.setRefundedAt(LocalDateTime.now());
        order.setRefundStatus("SANDBOX_TEST".equalsIgnoreCase(order.getPaymentEnvironment()) ? "CONFIRMED" : "REQUESTED");
        order.setCancellationReason(reason != null && !reason.isBlank() ? reason.trim() : "Customer requested cancellation");
        bookingOrderRepository.save(order);

        if ("CONFIRMED".equals(order.getRefundStatus())) {
            for (Payment p : paymentRepository.findByBookingReference(bookingReference)) {
                p.setPaymentStatus("REFUNDED");
                paymentRepository.save(p);
            }
        }

        auditService.record("NIGHTLIFE_BOOKING", bookingReference, "CANCELLED",
                actorMobile != null ? actorMobile : order.getUserMobile(), isAdmin ? "ADMIN" : "CUSTOMER",
                Map.of("refundAmount", refundAmount, "refundStatus", order.getRefundStatus(), "reason", order.getCancellationReason()));

        notificationBridgeService.sendNotification(
                order.getUserMobile(),
                "Booking Cancelled: " + order.getEventTitle(),
                "Booking " + bookingReference + " cancelled. Refund of INR " + refundAmount + " status: " + order.getRefundStatus(),
                "BOOKING_CANCELLED"
        );

        return Map.of(
                "bookingReference", bookingReference,
                "bookingStatus", "CANCELLED",
                "refundReference", refundRef,
                "refundAmount", refundAmount,
                "refundStatus", order.getRefundStatus(),
                "message", "Booking cancelled and inventory restored."
        );
    }

    public Map<String, Object> getBookingDetailsWithPasses(String bookingReference) {
        BookingOrder order = bookingOrderRepository.findByBookingReference(bookingReference)
                .orElseThrow(() -> new IllegalArgumentException("Booking not found: " + bookingReference));
        List<DigitalPass> passes = digitalPassRepository.findByBookingReference(bookingReference);
        List<BookingGuest> guests = bookingGuestRepository.findByBookingReference(bookingReference);
        List<Payment> payments = paymentRepository.findByBookingReference(bookingReference);
        Payment latestPayment = payments.isEmpty() ? null : payments.get(payments.size() - 1);
        PaymentReceipt receipt = latestPayment != null
                ? paymentReceiptRepository.findByPaymentId(latestPayment.getId()).orElse(null)
                : null;
        NightlifeEvent ev = eventRepository.findById(order.getEventId()).orElse(null);
        NightlifeVenue venue = order.getVenueId() != null ? venueRepository.findById(order.getVenueId()).orElse(null) : null;

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("booking", order);
        res.put("passes", passes);
        res.put("guests", guests);
        res.put("payment", latestPayment);
        res.put("receipt", receipt);
        res.put("event", ev);
        res.put("venue", venue);
        return res;
    }

    private Map<String, Object> buildOrderResponse(BookingOrder order, Payment payment, boolean idempotentReplay) {
        Map<String, Object> resp = new LinkedHashMap<>();
        resp.put("idempotentReplay", idempotentReplay);
        resp.put("bookingReference", order.getBookingReference());
        resp.put("razorpayOrderId", order.getProviderOrderId());
        resp.put("razorpayKeyId", razorpayService.getKeyId());
        resp.put("internalPaymentId", payment != null ? payment.getId() : null);
        resp.put("amount", order.getGrandTotal());
        resp.put("amountInPaise", order.getGrandTotal().multiply(BigDecimal.valueOf(100)).longValue());
        resp.put("currency", "INR");
        resp.put("ticketSubtotal", order.getSubtotal().subtract(order.getTableReservationFee() != null ? order.getTableReservationFee() : BigDecimal.ZERO));
        resp.put("tableReservationFee", order.getTableReservationFee());
        resp.put("minimumSpendAtVenue", order.getMinimumSpendAtVenue());
        resp.put("convenienceFee", order.getConvenienceFee());
        resp.put("gst", order.getGst());
        resp.put("discount", order.getDiscount());
        resp.put("giftCardDeduction", order.getGiftCardDeduction());
        resp.put("grandTotal", order.getGrandTotal());
        resp.put("paymentEnvironment", order.getPaymentEnvironment());
        resp.put("demoModeAvailable", demoPaymentEnabled && !"PRODUCTION".equalsIgnoreCase(paymentMode));
        return resp;
    }

    private Map<String, Object> buildVerifiedBookingPayload(BookingOrder order, Payment payment, boolean idempotentReplay) {
        List<DigitalPass> passes = digitalPassRepository.findByBookingReference(order.getBookingReference());
        PaymentReceipt receipt = paymentReceiptRepository.findByPaymentId(payment.getId()).orElse(null);

        Map<String, Object> resp = new LinkedHashMap<>();
        resp.put("verified", true);
        resp.put("idempotentReplay", idempotentReplay);
        resp.put("bookingReference", order.getBookingReference());
        resp.put("bookingStatus", order.getBookingStatus());
        resp.put("paymentStatus", payment.getPaymentStatus());
        resp.put("paymentEnvironment", order.getPaymentEnvironment());
        resp.put("transactionReference", payment.getTransactionReference());
        resp.put("receiptNumber", payment.getReceiptNumber());
        resp.put("receipt", receipt);
        resp.put("amountPaid", payment.getAmount());
        resp.put("minimumSpendAtVenue", order.getMinimumSpendAtVenue());
        resp.put("tableReservationFee", order.getTableReservationFee());
        resp.put("passes", passes);
        resp.put("booking", order);
        return resp;
    }

    private String resolveBookingType(InventoryHold hold) {
        if (hold.getTableCategoryId() != null && hold.getTicketTierId() != null) {
            return "TABLE_AND_ENTRY";
        }
        if (hold.getTableCategoryId() != null) {
            return "TABLE_RESERVATION";
        }
        NightlifeTicketTier tier = hold.getTicketTierId() != null
                ? ticketTierRepository.findById(hold.getTicketTierId()).orElse(null)
                : null;
        return tier != null ? tier.getBookingType() : "GENERAL_ENTRY";
    }

    /**
     * Authoritative Razorpay Webhook handler for asynchronous Nightlife payment & refund events.
     */
    @Transactional(transactionManager = "eventsTransactionManager")
    public boolean processRazorpayWebhook(String rawPayload, String signature) {
        if (!razorpayService.verifyWebhookSignature(rawPayload, signature)) {
            logger.warn("Nightlife webhook signature verification failed.");
            return false;
        }
        try {
            org.json.JSONObject root = new org.json.JSONObject(rawPayload);
            return handleNightlifeWebhookJson(root);
        } catch (Exception ex) {
            logger.error("Failed to process Nightlife webhook payload: {}", ex.getMessage(), ex);
            return false;
        }
    }

    @Transactional(transactionManager = "eventsTransactionManager")
    public boolean handleNightlifeWebhookJson(org.json.JSONObject root) {
        String eventType = root.optString("event", "");
        org.json.JSONObject payloadObj = root.optJSONObject("payload");
        if (payloadObj == null) {
            return true;
        }

        // Handle refund.processed / refund.created / refund.failed
        org.json.JSONObject refundWrapper = payloadObj.optJSONObject("refund");
        if (refundWrapper != null && refundWrapper.optJSONObject("entity") != null) {
            org.json.JSONObject refundEntity = refundWrapper.optJSONObject("entity");
            String providerPaymentId = refundEntity.optString("payment_id", "");
            String refundId = refundEntity.optString("id", "");
            if (!providerPaymentId.isBlank()) {
                paymentRepository.findAll().stream()
                        .filter(p -> providerPaymentId.equals(p.getProviderPaymentId()))
                        .findFirst()
                        .ifPresent(pay -> bookingOrderRepository.findByBookingReference(pay.getBookingReference())
                                .ifPresent(order -> {
                                    if ("refund.processed".equalsIgnoreCase(eventType)) {
                                        order.setRefundStatus("CONFIRMED");
                                        order.setRefundedAt(LocalDateTime.now());
                                        if (!refundId.isBlank()) order.setRefundReference(refundId);
                                        bookingOrderRepository.save(order);
                                        pay.setPaymentStatus("REFUNDED");
                                        paymentRepository.save(pay);
                                        auditService.record("NIGHTLIFE_REFUND", order.getBookingReference(), "WEBHOOK_REFUND_CONFIRMED",
                                                "RAZORPAY_WEBHOOK", "SYSTEM", Map.of("refundId", refundId, "paymentId", providerPaymentId));
                                        notificationBridgeService.sendNotification(
                                                order.getUserMobile(),
                                                "Refund Confirmed: " + order.getEventTitle(),
                                                "Refund of INR " + order.getRefundAmount() + " for booking " + order.getBookingReference() + " has been confirmed by Razorpay.",
                                                "REFUND_CONFIRMED"
                                        );
                                    } else if ("refund.created".equalsIgnoreCase(eventType)) {
                                        if (!"CONFIRMED".equalsIgnoreCase(order.getRefundStatus())) {
                                            order.setRefundStatus("PROCESSING");
                                            bookingOrderRepository.save(order);
                                        }
                                    } else if ("refund.failed".equalsIgnoreCase(eventType)) {
                                        order.setRefundStatus("FAILED");
                                        bookingOrderRepository.save(order);
                                        auditService.record("NIGHTLIFE_REFUND", order.getBookingReference(), "WEBHOOK_REFUND_FAILED",
                                                "RAZORPAY_WEBHOOK", "SYSTEM", Map.of("refundId", refundId));
                                    }
                                }));
            }
            return true;
        }

        // Handle payment.captured / payment.failed
        org.json.JSONObject payWrapper = payloadObj.optJSONObject("payment");
        org.json.JSONObject paymentEntity = payWrapper != null ? payWrapper.optJSONObject("entity") : null;
        if (paymentEntity == null) {
            return true;
        }

        String providerOrderId = paymentEntity.optString("order_id", "");
        String providerPaymentId = paymentEntity.optString("id", "");
        String status = paymentEntity.optString("status", "");

        if (providerOrderId.isBlank()) {
            return true;
        }

        Optional<BookingOrder> optOrder = bookingOrderRepository.findByProviderOrderId(providerOrderId);
        Optional<Payment> optPay = paymentRepository.findByProviderOrderId(providerOrderId);
        if (optOrder.isEmpty() || optPay.isEmpty()) {
            return false; // Not a Nightlife order or unknown order
        }
        BookingOrder order = optOrder.get();
        if (!"NIGHTLIFE".equalsIgnoreCase(order.getBookingDomain())) {
            return false;
        }
        Payment payment = optPay.get();

        if ("payment.captured".equalsIgnoreCase(eventType) || "captured".equalsIgnoreCase(status)) {
            if ("SUCCESS".equalsIgnoreCase(payment.getPaymentStatus()) && "CONFIRMED".equalsIgnoreCase(order.getBookingStatus())) {
                return true; // Idempotent replay
            }
            if (order.getHoldToken() != null) {
                ticketHoldService.consumeNightlifeHold(order.getHoldToken());
            }
            payment.setPaymentStatus("SUCCESS");
            payment.setVerificationStatus("VERIFIED_WEBHOOK");
            payment.setProviderPaymentId(providerPaymentId);
            payment.setTransactionReference(providerPaymentId);
            payment.setUpdatedAt(LocalDateTime.now());
            payment = paymentRepository.save(payment);

            order.setBookingStatus("CONFIRMED");
            order.setProviderPaymentId(providerPaymentId);
            order.setConfirmedAt(LocalDateTime.now());
            bookingOrderRepository.save(order);

            issueDigitalPasses(order);
            try {
                PaymentReceipt receipt = paymentReceiptService.generateReceipt(payment.getId());
                payment.setReceiptNumber(receipt.getReceiptNumber());
                paymentRepository.save(payment);
                emailSenderService.sendReceipt(receipt);
            } catch (Exception ex) {
                logger.warn("Webhook receipt notice: {}", ex.getMessage());
            }
            engagementRepository.save(new NightlifeEngagementEvent(
                    order.getVenueId(), order.getEventId(), "BOOKING", order.getUserMobile()));
            auditService.record("NIGHTLIFE_BOOKING", order.getBookingReference(), "WEBHOOK_CONFIRMED",
                    "RAZORPAY_WEBHOOK", "SYSTEM", Map.of("providerPaymentId", providerPaymentId));
            return true;
        } else if ("payment.failed".equalsIgnoreCase(eventType) || "failed".equalsIgnoreCase(status)) {
            if (!"CONFIRMED".equalsIgnoreCase(order.getBookingStatus())) {
                payment.setPaymentStatus("FAILED");
                payment.setVerificationStatus("FAILED");
                payment.setUpdatedAt(LocalDateTime.now());
                paymentRepository.save(payment);
                order.setBookingStatus("FAILED");
                bookingOrderRepository.save(order);
                if (order.getHoldToken() != null) {
                    ticketHoldService.releaseHold(order.getHoldToken());
                }
                auditService.record("NIGHTLIFE_BOOKING", order.getBookingReference(), "WEBHOOK_PAYMENT_FAILED",
                        "RAZORPAY_WEBHOOK", "SYSTEM", Map.of("providerPaymentId", providerPaymentId));
            }
            return true;
        }
        return true;
    }
}

