package com.payment.gateway.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.*;
import org.json.JSONObject;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.payment.gateway.dto.*;
import com.payment.gateway.entity.BookingOrder;
import com.payment.gateway.entity.Customer;
import com.payment.gateway.entity.EventEntity;
import com.payment.gateway.entity.Payment;
import com.payment.gateway.entity.PaymentReceipt;
import com.payment.gateway.repository.BookingOrderRepository;
import com.payment.gateway.repository.CustomerRepository;
import com.payment.gateway.repository.EventRepository;
import com.payment.gateway.repository.PaymentReceiptRepository;
import com.payment.gateway.repository.PaymentRepository;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;

@Service
public class BookingPaymentService {

    private static final Logger logger = LoggerFactory.getLogger(BookingPaymentService.class);

    // Trusted Event Catalog for Authoritative Server-Side Pricing
    private static final Map<String, AuthoritativeEvent> EVENT_CATALOG = new HashMap<>();

    static {
        EVENT_CATALOG.put("evt-hyd-01", new AuthoritativeEvent("evt-hyd-01", "Sunburn Reloaded: Neon Horizon Arena 2026", "GMC Balayogi Athletic Stadium Grounds",
                Map.of("tier-early-ga", new BigDecimal("1499"), "tier-phase-vip", new BigDecimal("3499"), "tier-backstage", new BigDecimal("7999")),
                new BigDecimal("1499")));

        EVENT_CATALOG.put("evt-hyd-02", new AuthoritativeEvent("evt-hyd-02", "Zakir Khan Live: Papa Kehte Hain", "Shilpakala Vedika, Hitec City",
                Map.of("tier-balcony", new BigDecimal("999"), "tier-gold", new BigDecimal("1999"), "tier-vip-front", new BigDecimal("2999")),
                new BigDecimal("999")));

        EVENT_CATALOG.put("evt-hyd-07", new AuthoritativeEvent("evt-hyd-07", "Prateek Kuhad: Silhouettes Tour", "Boulder Hills Golf & Country Club",
                Map.of("tier-ga", new BigDecimal("1299"), "tier-vip", new BigDecimal("2499")),
                new BigDecimal("1299")));

        EVENT_CATALOG.put("evt-hyd-11", new AuthoritativeEvent("evt-hyd-11", "Interstellar IMAX Open Air Rooftop Cinema", "OneGolf Rooftop Cinema, Financial District",
                Map.of("tier-deck-chair", new BigDecimal("650"), "tier-vip-beanbag", new BigDecimal("850")),
                new BigDecimal("650")));

        EVENT_CATALOG.put("evt-hyd-13", new AuthoritativeEvent("evt-hyd-13", "Hyderabad Indie Short Film Gala", "Lamakaan Cultural Space Amphitheatre",
                Map.of("tier-general", new BigDecimal("350"), "tier-patron", new BigDecimal("600")),
                new BigDecimal("350")));
    }

    private final RazorpayService razorpayService;
    private final PaymentRepository paymentRepository;
    private final BookingOrderRepository bookingOrderRepository;
    private final CustomerRepository customerRepository;
    private final PaymentReceiptService paymentReceiptService;
    private final PaymentReceiptRepository paymentReceiptRepository;
    private final EmailSenderService emailSenderService;
    private final EventRepository eventRepository;
    private final EventService eventService;
    private final ObjectMapper objectMapper;
    private final CouponService couponService;
    private final GiftCardService giftCardService;
    private final TicketHoldService ticketHoldService;
    private NightlifeBookingService nightlifeBookingService;

    public BookingPaymentService(
            RazorpayService razorpayService,
            PaymentRepository paymentRepository,
            BookingOrderRepository bookingOrderRepository,
            CustomerRepository customerRepository,
            PaymentReceiptService paymentReceiptService,
            PaymentReceiptRepository paymentReceiptRepository,
            EmailSenderService emailSenderService,
            EventRepository eventRepository,
            EventService eventService,
            ObjectMapper objectMapper,
            CouponService couponService,
            GiftCardService giftCardService,
            TicketHoldService ticketHoldService) {
        this.razorpayService = razorpayService;
        this.paymentRepository = paymentRepository;
        this.bookingOrderRepository = bookingOrderRepository;
        this.customerRepository = customerRepository;
        this.paymentReceiptService = paymentReceiptService;
        this.paymentReceiptRepository = paymentReceiptRepository;
        this.emailSenderService = emailSenderService;
        this.eventRepository = eventRepository;
        this.eventService = eventService;
        this.objectMapper = objectMapper;
        this.couponService = couponService;
        this.giftCardService = giftCardService;
        this.ticketHoldService = ticketHoldService;
    }

    @org.springframework.beans.factory.annotation.Autowired
    public void setNightlifeBookingService(@org.springframework.context.annotation.Lazy NightlifeBookingService nightlifeBookingService) {
        this.nightlifeBookingService = nightlifeBookingService;
    }

    public PriceBreakdown calculateAuthoritativePrice(String eventId, String tierId, int quantity, String promoCode, BigDecimal clientDeclaredPrice) {
        return calculateAuthoritativePrice(eventId, tierId, quantity, promoCode, null, null, clientDeclaredPrice);
    }

    public PriceBreakdown calculateAuthoritativePrice(String eventId, String tierId, int quantity, String promoCode,
                                                     String giftCardCode, String giftCardPin, BigDecimal clientDeclaredPrice) {
        if (quantity <= 0) {
            throw new IllegalArgumentException("Quantity must be at least 1");
        }

        BigDecimal unitPrice = null;
        String eventCategory = null;

        // 1. Live Database Lookup
        if (eventId != null && eventRepository != null) {
            Optional<EventEntity> optEvent = eventRepository.findById(eventId);
            if (optEvent.isEmpty()) {
                optEvent = eventRepository.findBySlug(eventId);
            }
            if (optEvent.isPresent()) {
                EventEntity dbEvent = optEvent.get();
                eventCategory = dbEvent.getCategorySlug();
                if (tierId != null && dbEvent.getTicketTiersJson() != null && objectMapper != null) {
                    try {
                        List<Map<String, Object>> tiers = objectMapper.readValue(
                                dbEvent.getTicketTiersJson(),
                                new TypeReference<List<Map<String, Object>>>() {}
                        );
                        for (Map<String, Object> t : tiers) {
                            if (tierId.equalsIgnoreCase(String.valueOf(t.get("id")))) {
                                Object p = t.get("price");
                                if (p instanceof Number) {
                                    unitPrice = BigDecimal.valueOf(((Number) p).doubleValue());
                                    break;
                                }
                            }
                        }
                    } catch (Exception ignored) {}
                }
                if (unitPrice == null && dbEvent.getStartingPrice() != null) {
                    unitPrice = dbEvent.getStartingPrice();
                }
            }
        }

        // 2. Static Catalog Lookup fallback
        if (unitPrice == null) {
            AuthoritativeEvent event = EVENT_CATALOG.get(eventId);
            if (event != null) {
                if (tierId != null && event.tierPrices.containsKey(tierId)) {
                    unitPrice = event.tierPrices.get(tierId);
                } else {
                    unitPrice = event.startingPrice;
                }
            }
        }

        if (unitPrice == null) {
            if (clientDeclaredPrice != null && clientDeclaredPrice.compareTo(BigDecimal.ZERO) > 0) {
                unitPrice = clientDeclaredPrice;
            } else {
                unitPrice = new BigDecimal("999");
            }
        }

        unitPrice = normalizeCurrencyAmount(unitPrice);

        BigDecimal subtotal = normalizeCurrencyAmount(unitPrice.multiply(BigDecimal.valueOf(quantity)));
        BigDecimal convenienceFee = normalizeCurrencyAmount(subtotal.multiply(new BigDecimal("0.04"))); 
        BigDecimal gst = normalizeCurrencyAmount(convenienceFee.multiply(new BigDecimal("0.18")));

        BigDecimal discount = BigDecimal.ZERO;
        if (promoCode != null && !promoCode.isBlank()) {
            if (couponService != null) {
                Map<String, Object> couponRes = couponService.validateAndCalculateDiscount(promoCode, subtotal, eventCategory, eventId);
                if (Boolean.TRUE.equals(couponRes.get("valid")) && couponRes.get("discount") instanceof BigDecimal) {
                    discount = (BigDecimal) couponRes.get("discount");
                }
            } else if (isValidPromo(promoCode)) {
                discount = subtotal.multiply(new BigDecimal("0.10")).setScale(0, RoundingMode.HALF_UP);
            }
        }

        BigDecimal netBeforeGiftCard = normalizeCurrencyAmount(subtotal.add(convenienceFee).add(gst).subtract(discount));
        if (netBeforeGiftCard.compareTo(BigDecimal.ZERO) < 0) {
            netBeforeGiftCard = BigDecimal.ZERO;
        }

        BigDecimal giftCardDeduction = BigDecimal.ZERO;
        if (giftCardCode != null && !giftCardCode.isBlank() && giftCardService != null) {
            Map<String, Object> gcRes = giftCardService.validateAndCalculateDeduction(giftCardCode, giftCardPin, netBeforeGiftCard);
            if (Boolean.TRUE.equals(gcRes.get("valid")) && gcRes.get("deduction") instanceof BigDecimal) {
                giftCardDeduction = (BigDecimal) gcRes.get("deduction");
            }
        }

        giftCardDeduction = normalizeCurrencyAmount(giftCardDeduction);
        discount = normalizeCurrencyAmount(discount);

        BigDecimal grandTotal = normalizeCurrencyAmount(netBeforeGiftCard.subtract(giftCardDeduction));
        if (grandTotal.compareTo(BigDecimal.ZERO) < 0) {
            grandTotal = BigDecimal.ZERO;
        }

        return new PriceBreakdown(unitPrice, subtotal, convenienceFee, gst, discount, giftCardDeduction, grandTotal);
    }

    private BigDecimal normalizeCurrencyAmount(BigDecimal value) {
        if (value == null) {
            return BigDecimal.ZERO;
        }
        return value.stripTrailingZeros().setScale(0, RoundingMode.HALF_UP);
    }

    private boolean isValidPromo(String code) {
        String c = code.trim().toUpperCase(Locale.ROOT);
        return "ZINI10".equals(c) || "SQUAD10".equals(c) || "FIRSTSQUAD".equals(c);
    }

    @Transactional(transactionManager = "eventsTransactionManager")
    public CreateOrderResponse createOrder(CreateOrderRequest request) {
        if (request.getQuantity() == null || request.getQuantity() <= 0) {
            throw new IllegalArgumentException("Ticket quantity must be at least 1");
        }

        PriceBreakdown breakdown = calculateAuthoritativePrice(
                request.getEventId(),
                request.getTicketTierId(),
                request.getQuantity(),
                request.getPromoCode(),
                request.getGiftCardCode(),
                request.getGiftCardPin(),
                request.getDeclaredPrice()
        );

        Customer customer = customerRepository.findByEmail(request.getAttendeeEmail().trim().toLowerCase(Locale.ROOT))
                .orElseGet(() -> {
                    Customer newCust = new Customer();
                    newCust.setFullName(request.getAttendeeName().trim());
                    newCust.setEmail(request.getAttendeeEmail().trim().toLowerCase(Locale.ROOT));
                    newCust.setMobileNumber(request.getAttendeePhone() != null ? request.getAttendeePhone().trim() : "9876543210");
                    newCust.setPaymentStatus("PENDING");
                    return customerRepository.save(newCust);
                });

        String bookingRef = request.getBookingReference();
        if (bookingRef == null || bookingRef.isBlank()) {
            bookingRef = "ZW-EVT-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase(Locale.ROOT);
        }

        BookingOrder bookingOrder = bookingOrderRepository.findByBookingReference(bookingRef)
                .orElse(new BookingOrder());

        bookingOrder.setBookingReference(bookingRef);
        bookingOrder.setEventId(request.getEventId());
        bookingOrder.setEventTitle(request.getEventTitle() != null ? request.getEventTitle() : "Tendy & Trendy Tickets Event");
        bookingOrder.setEventDate(request.getEventDate() != null ? request.getEventDate() : "Upcoming Show");
        bookingOrder.setVenue(request.getVenue() != null ? request.getVenue() : "Main Venue");
        bookingOrder.setTicketTierId(request.getTicketTierId());
        bookingOrder.setTicketTierName(request.getTicketTierName() != null ? request.getTicketTierName() : "General Admission");
        bookingOrder.setUnitPrice(breakdown.unitPrice);
        bookingOrder.setQuantity(request.getQuantity());
        bookingOrder.setSubtotal(breakdown.subtotal);
        bookingOrder.setConvenienceFee(breakdown.convenienceFee);
        bookingOrder.setGst(breakdown.gst);
        bookingOrder.setDiscount(breakdown.discount);
        bookingOrder.setPromoCode(request.getPromoCode());
        bookingOrder.setGiftCardCode(request.getGiftCardCode());
        bookingOrder.setGiftCardDeduction(breakdown.giftCardDeduction);
        bookingOrder.setGrandTotal(breakdown.grandTotal);
        bookingOrder.setAttendeeName(request.getAttendeeName().trim());
        bookingOrder.setAttendeeEmail(request.getAttendeeEmail().trim());
        bookingOrder.setAttendeePhone(request.getAttendeePhone() != null ? request.getAttendeePhone().trim() : "");
        bookingOrder.setAttendeeCity(request.getAttendeeCity());
        bookingOrder.setRoomId(request.getRoomId());
        bookingOrder.setRoomCode(request.getRoomCode());
        bookingOrder.setPaymentMode(request.getPaymentMode() != null ? request.getPaymentMode() : "DIRECT");
        bookingOrder.setBookingStatus("PENDING");

        if (request.getSelectedSeats() != null && !request.getSelectedSeats().isEmpty()) {
            bookingOrder.setSeatsJson(String.join(", ", request.getSelectedSeats()));
        }

        if (request.getHoldToken() != null && !request.getHoldToken().isBlank()) {
            bookingOrder.setHoldToken(request.getHoldToken().trim());
        }

        String nativeOrderId = "ORD-PAY-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase(Locale.ROOT);
        bookingOrder.setProviderOrderId(nativeOrderId);
        bookingOrder = bookingOrderRepository.save(bookingOrder);

        String paymentMethod = (request.getPaymentMethod() != null && !request.getPaymentMethod().isBlank())
                ? request.getPaymentMethod().trim().toUpperCase(Locale.ROOT)
                : "UPI";

        long amountInPaise = breakdown.grandTotal.multiply(BigDecimal.valueOf(100)).longValue();

        Payment payment = new Payment();
        payment.setCustomerId(customer.getId());
        payment.setAmount(breakdown.grandTotal);
        payment.setCurrency("INR");
        payment.setPaymentMethod(paymentMethod);
        payment.setPaymentStatus("PENDING");
        payment.setVerificationStatus("PENDING");
        payment.setBookingReference(bookingRef);
        payment.setRoomReference(request.getRoomId());
        payment.setPaymentMode(bookingOrder.getPaymentMode());
        payment.setPayerName(request.getAttendeeName().trim());
        payment.setProviderOrderId(nativeOrderId);
        payment.setTransactionReference("PENDING-" + nativeOrderId);

        payment = paymentRepository.save(payment);

        CreateOrderResponse response = new CreateOrderResponse();
        response.setRazorpayOrderId(nativeOrderId);
        response.setRazorpayKeyId("payflow_public_key");
        response.setAmountInPaise(amountInPaise);
        response.setAmount(breakdown.grandTotal);
        response.setCurrency("INR");
        response.setBookingReference(bookingRef);
        response.setInternalPaymentId(payment.getId());
        response.setEventTitle(bookingOrder.getEventTitle());
        response.setAttendeeName(bookingOrder.getAttendeeName());
        response.setAttendeeEmail(bookingOrder.getAttendeeEmail());
        response.setAttendeePhone(bookingOrder.getAttendeePhone());
        response.setSubtotal(breakdown.subtotal);
        response.setConvenienceFee(breakdown.convenienceFee);
        response.setGst(breakdown.gst);
        response.setDiscount(breakdown.discount);
        response.setCouponCode(request.getPromoCode());
        response.setGiftCardCode(request.getGiftCardCode());
        response.setGiftCardDeduction(breakdown.giftCardDeduction);
        response.setGrandTotal(breakdown.grandTotal);
        response.setSimulated(false);
        response.setGateway("PAYFLOW_NATIVE");
        response.setPaymentMethod(paymentMethod);
        response.setHoldToken(request.getHoldToken());

        return response;
    }

    @Transactional(transactionManager = "eventsTransactionManager")
    public CreateOrderResponse createSquadOrder(SquadOrderRequest request) {
        List<Map<String, Object>> members = request.getMembers();
        if (members == null || members.isEmpty()) {
            throw new IllegalArgumentException("Eligible squad members list cannot be empty");
        }

        int eligibleCount = members.size();
        String payerEmail = request.getPayerEmail();
        if (payerEmail == null || payerEmail.isBlank()) {
            throw new IllegalArgumentException("Squad creator email is required");
        }

        String mode = request.getPaymentMode() != null
                ? request.getPaymentMode().trim().toLowerCase(Locale.ROOT)
                : "pay_for_everyone";
        if (!Set.of("pay_for_everyone", "split_payment", "split_fare").contains(mode)) {
            throw new IllegalArgumentException("Unsupported squad payment mode");
        }

        boolean payerIsCreator = members.stream()
                .filter(Objects::nonNull)
                .filter(member -> payerEmail.equalsIgnoreCase(String.valueOf(member.get("email"))))
                .anyMatch(member -> Boolean.TRUE.equals(member.get("isHost"))
                        || Boolean.TRUE.equals(member.get("isCreator")));
        if (!payerIsCreator) {
            throw new IllegalArgumentException("Only the squad creator can pay for the booking");
        }

        PriceBreakdown fullBreakdown = calculateAuthoritativePrice(
                request.getEventId(),
                request.getTicketTierId(),
                eligibleCount,
                request.getPromoCode(),
                request.getDeclaredPricePerAttendee()
        );

        BigDecimal fullTotal = fullBreakdown.grandTotal;
        BigDecimal payableAmount = fullTotal;
        String paymentModeCategory = "SQUAD_CREATOR";

        Customer customer = customerRepository.findByEmail(request.getPayerEmail().trim().toLowerCase(Locale.ROOT))
                .orElseGet(() -> {
                    Customer newCust = new Customer();
                    newCust.setFullName(request.getPayerName().trim());
                    newCust.setEmail(request.getPayerEmail().trim().toLowerCase(Locale.ROOT));
                    newCust.setMobileNumber(request.getPayerPhone() != null ? request.getPayerPhone().trim() : "9876543210");
                    newCust.setPaymentStatus("PENDING");
                    return customerRepository.save(newCust);
                });

        String bookingRef = request.getBookingReference();
        if (bookingRef == null || bookingRef.isBlank()) {
            bookingRef = "ZW-SB-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase(Locale.ROOT);
        }

        BookingOrder bookingOrder = bookingOrderRepository.findByBookingReference(bookingRef)
                .orElse(new BookingOrder());

        bookingOrder.setBookingReference(bookingRef);
        bookingOrder.setEventId(request.getEventId());
        bookingOrder.setEventTitle(request.getEventTitle() != null ? request.getEventTitle() : "Squad Event");
        bookingOrder.setEventDate(request.getEventDate() != null ? request.getEventDate() : "Group Showtime");
        bookingOrder.setVenue(request.getVenue() != null ? request.getVenue() : "Main Venue");
        bookingOrder.setTicketTierId(request.getTicketTierId());
        bookingOrder.setTicketTierName(request.getTicketTierName() != null ? request.getTicketTierName() : "Squad Tier");
        bookingOrder.setUnitPrice(fullBreakdown.unitPrice);
        bookingOrder.setQuantity(eligibleCount);
        bookingOrder.setSubtotal(fullBreakdown.subtotal);
        bookingOrder.setConvenienceFee(fullBreakdown.convenienceFee);
        bookingOrder.setGst(fullBreakdown.gst);
        bookingOrder.setGrandTotal(fullTotal);
        bookingOrder.setAttendeeName(request.getPayerName().trim());
        bookingOrder.setAttendeeEmail(request.getPayerEmail().trim());
        bookingOrder.setAttendeePhone(request.getPayerPhone() != null ? request.getPayerPhone().trim() : "");
        bookingOrder.setRoomId(request.getRoomId());
        bookingOrder.setRoomCode(request.getRoomCode());
        bookingOrder.setPaymentMode(paymentModeCategory);
        bookingOrder.setBookingStatus("PENDING");

        if (request.getSelectedSeats() != null && !request.getSelectedSeats().isEmpty()) {
            bookingOrder.setSeatsJson(String.join(", ", request.getSelectedSeats()));
        }

        String nativeOrderId = "ORD-SQD-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase(Locale.ROOT);
        bookingOrder.setProviderOrderId(nativeOrderId);
        bookingOrder = bookingOrderRepository.save(bookingOrder);

        Payment payment = new Payment();
        payment.setCustomerId(customer.getId());
        payment.setAmount(payableAmount);
        payment.setCurrency("INR");
        payment.setPaymentMethod("UPI");
        payment.setPaymentStatus("PENDING");
        payment.setVerificationStatus("PENDING");
        payment.setBookingReference(bookingRef);
        payment.setRoomReference(request.getRoomId());
        payment.setPaymentMode(paymentModeCategory);
        payment.setParticipantEmail(request.getPayerEmail().trim().toLowerCase(Locale.ROOT));
        payment.setPayerName(request.getPayerName().trim());
        payment.setProviderOrderId(nativeOrderId);
        payment.setTransactionReference("PENDING-" + nativeOrderId);

        payment = paymentRepository.save(payment);

        CreateOrderResponse response = new CreateOrderResponse();
        response.setRazorpayOrderId(nativeOrderId);
        response.setRazorpayKeyId("payflow_public_key");
        response.setAmountInPaise(payableAmount.multiply(BigDecimal.valueOf(100)).longValue());
        response.setAmount(payableAmount);
        response.setCurrency("INR");
        response.setBookingReference(bookingRef);
        response.setInternalPaymentId(payment.getId());
        response.setEventTitle(bookingOrder.getEventTitle());
        response.setAttendeeName(request.getPayerName());
        response.setAttendeeEmail(request.getPayerEmail());
        response.setSubtotal(fullBreakdown.subtotal);
        response.setConvenienceFee(fullBreakdown.convenienceFee);
        response.setGst(fullBreakdown.gst);
        response.setDiscount(fullBreakdown.discount);
        response.setGrandTotal(fullTotal);
        response.setSimulated(false);
        response.setGateway("PAYFLOW_NATIVE");
        response.setPaymentMethod("UPI");

        return response;
    }

    @Transactional(transactionManager = "eventsTransactionManager", noRollbackFor = IllegalArgumentException.class)
    public VerifyPaymentResponse verifyPayment(VerifyPaymentRequest request) {
        if (request.getPaymentId() == null) {
            throw new IllegalArgumentException("Payment ID is required");
        }

        Payment payment = paymentRepository.findById(request.getPaymentId())
                .orElseThrow(() -> new IllegalArgumentException("Payment record not found: " + request.getPaymentId()));

        String orderId = request.getRazorpayOrderId();
        String providerPaymentId = request.getRazorpayPaymentId();
        String signature = request.getRazorpaySignature();

        if (orderId == null || orderId.isBlank()
                || providerPaymentId == null || providerPaymentId.isBlank()
                || signature == null || signature.isBlank()) {
            rejectVerification(payment, "Order ID, payment ID, and payment signature are required.");
        }
        if (payment.getProviderOrderId() == null
                || !payment.getProviderOrderId().equals(orderId.trim())) {
            rejectVerification(payment, "Order ID mismatch for payment record.");
        }
        if (request.getBookingReference() != null && !request.getBookingReference().isBlank()
                && !request.getBookingReference().equals(payment.getBookingReference())) {
            rejectVerification(payment, "Booking reference mismatch for payment record.");
        }
        if (!razorpayService.verifyPaymentSignature(orderId, providerPaymentId, signature)) {
            rejectVerification(payment, "Payment signature verification failed.");
        }

        if ("SUCCESS".equalsIgnoreCase(payment.getPaymentStatus()) && "VERIFIED".equalsIgnoreCase(payment.getVerificationStatus())) {
            if (!providerPaymentId.equals(payment.getProviderPaymentId())) {
                rejectVerification(payment, "Payment ID mismatch for verified payment.");
            }
            logger.info("Payment {} is already verified (Idempotent replay)", payment.getId());
            return buildVerifyResponse(payment, "Payment was already verified successfully.");
        }

        if (request.getPaymentMethod() != null && !request.getPaymentMethod().isBlank()) {
            payment.setPaymentMethod(request.getPaymentMethod().trim().toUpperCase(Locale.ROOT));
        }

        String txnRef = request.getTransactionReference();
        if (txnRef == null || txnRef.isBlank()) {
            txnRef = providerPaymentId.trim();
        }

        payment.setVerificationStatus("VERIFIED");
        payment.setPaymentStatus("SUCCESS");
        if (payment.getProviderOrderId() == null && orderId != null) {
            payment.setProviderOrderId(orderId.trim());
        }
        payment.setProviderPaymentId(providerPaymentId.trim());
        payment.setSignature(signature.trim());
        payment.setTransactionReference(txnRef);
        payment.setUpdatedAt(LocalDateTime.now());

        Payment savedPayment = paymentRepository.save(payment);

        final String bookingRef = savedPayment.getBookingReference();
        final String paymentMode = savedPayment.getPaymentMode();
        final String verifiedTxnRef = txnRef;

        if (bookingRef != null) {
            bookingOrderRepository.findByBookingReference(bookingRef)
                    .ifPresent(booking -> {
                        if ("SQUAD_SPLIT".equalsIgnoreCase(paymentMode)) {
                            // SQUAD_SPLIT checkout confirmation settles the squad booking
                            booking.setBookingStatus("CONFIRMED");
                            booking.setProviderPaymentId(verifiedTxnRef);
                            booking.setConfirmedAt(LocalDateTime.now());
                            if (eventService != null && booking.getEventId() != null && booking.getQuantity() != null) {
                                eventService.deductTierSeatsAndCapacity(booking.getEventId(), booking.getTicketTierId(), booking.getQuantity());
                            }
                            if (ticketHoldService != null && booking.getHoldToken() != null) {
                                ticketHoldService.consumeHold(booking.getHoldToken());
                            }
                        } else {
                            booking.setBookingStatus("CONFIRMED");
                            booking.setProviderPaymentId(verifiedTxnRef);
                            booking.setConfirmedAt(LocalDateTime.now());
                            if (eventService != null && booking.getEventId() != null && booking.getQuantity() != null) {
                                eventService.deductTierSeatsAndCapacity(booking.getEventId(), booking.getTicketTierId(), booking.getQuantity());
                            }
                            if (ticketHoldService != null && booking.getHoldToken() != null) {
                                ticketHoldService.consumeHold(booking.getHoldToken());
                            }
                            if (couponService != null && booking.getPromoCode() != null) {
                                couponService.recordCouponUsage(booking.getPromoCode());
                            }
                            if (giftCardService != null && booking.getGiftCardCode() != null && booking.getGiftCardDeduction() != null) {
                                giftCardService.deductBalance(booking.getGiftCardCode(), booking.getGiftCardDeduction());
                            }
                        }
                        bookingOrderRepository.save(booking);
                    });
        }


        try {
            PaymentReceipt receipt = paymentReceiptService.generateReceipt(savedPayment.getId());
            savedPayment.setReceiptNumber(receipt.getReceiptNumber());
            paymentRepository.save(savedPayment);
            emailSenderService.sendReceipt(receipt);
        } catch (Exception ex) {
            logger.warn("Receipt generation / email sending notice: {}", ex.getMessage());
        }

        return buildVerifyResponse(savedPayment, "Payment verified and booking confirmed successfully.");
    }

    private void rejectVerification(Payment payment, String message) {
        if (!"SUCCESS".equalsIgnoreCase(payment.getPaymentStatus())) {
            payment.setVerificationStatus("TAMPERED");
            payment.setPaymentStatus("FAILED");
            paymentRepository.save(payment);
        }
        throw new IllegalArgumentException(message);
    }

    private VerifyPaymentResponse buildVerifyResponse(Payment payment, String message) {
        VerifyPaymentResponse resp = new VerifyPaymentResponse();
        resp.setVerified(true);
        resp.setMessage(message);
        resp.setBookingReference(payment.getBookingReference());
        resp.setPaymentStatus(payment.getPaymentStatus());
        resp.setVerificationStatus(payment.getVerificationStatus());
        resp.setProviderPaymentId(payment.getProviderPaymentId());
        resp.setProviderOrderId(payment.getProviderOrderId());
        resp.setTransactionReference(payment.getTransactionReference());
        resp.setAmountPaid(payment.getAmount());
        resp.setCurrency(payment.getCurrency());
        resp.setReceiptNumber(payment.getReceiptNumber());

        if (payment.getBookingReference() != null) {
            bookingOrderRepository.findByBookingReference(payment.getBookingReference())
                    .ifPresent(booking -> {
                        resp.setBookingStatus(booking.getBookingStatus());
                        resp.setEventTitle(booking.getEventTitle());
                        resp.setEventDate(booking.getEventDate());
                        resp.setVenue(booking.getVenue());
                        resp.setTicketTierName(booking.getTicketTierName());
                        resp.setQuantity(booking.getQuantity());
                        resp.setAttendeeName(booking.getAttendeeName());
                        resp.setAttendeeEmail(booking.getAttendeeEmail());
                        resp.setConfirmedAt(booking.getConfirmedAt());
                        if (booking.getSeatsJson() != null && !booking.getSeatsJson().isBlank()) {
                            resp.setSeats(Arrays.asList(booking.getSeatsJson().split(",\\s*")));
                        }
                    });
        }

        paymentReceiptRepository.findByPaymentId(payment.getId()).ifPresent(resp::setReceipt);
        return resp;
    }

    @Transactional(transactionManager = "eventsTransactionManager")
    public boolean processWebhook(String payload, String signature) {
        if (!razorpayService.verifyWebhookSignature(payload, signature)) {
            logger.warn("Webhook signature mismatch.");
            return false;
        }

        try {
            JSONObject event = new JSONObject(payload);
            String eventType = event.optString("event");
            logger.info("Processing Razorpay webhook event: {}", eventType);

            if (nightlifeBookingService != null && nightlifeBookingService.handleNightlifeWebhookJson(event)) {
                return true;
            }

            JSONObject payloadObj = event.optJSONObject("payload");
            JSONObject paymentWrapper = payloadObj != null ? payloadObj.optJSONObject("payment") : null;
            JSONObject paymentEntity = paymentWrapper != null ? paymentWrapper.optJSONObject("entity") : null;

            if (paymentEntity != null) {
                String providerPaymentId = paymentEntity.optString("id");
                String providerOrderId = paymentEntity.optString("order_id");
                String status = paymentEntity.optString("status");

                Optional<Payment> optPayment = paymentRepository.findByProviderOrderId(providerOrderId);
                if (optPayment.isPresent()) {
                    Payment payment = optPayment.get();
                    if ("captured".equalsIgnoreCase(status) || "authorized".equalsIgnoreCase(status)) {
                        payment.setPaymentStatus("SUCCESS");
                        payment.setVerificationStatus("VERIFIED");
                        payment.setProviderPaymentId(providerPaymentId);
                        payment.setTransactionReference("RZP-" + providerPaymentId);
                        payment.setUpdatedAt(LocalDateTime.now());
                        paymentRepository.save(payment);

                        if (payment.getBookingReference() != null) {
                            bookingOrderRepository.findByBookingReference(payment.getBookingReference())
                                    .ifPresent(b -> {
                                        b.setBookingStatus("CONFIRMED");
                                        b.setProviderPaymentId(providerPaymentId);
                                        b.setConfirmedAt(LocalDateTime.now());
                                        bookingOrderRepository.save(b);
                                    });
                        }
                    } else if ("failed".equalsIgnoreCase(status)) {
                        payment.setPaymentStatus("FAILED");
                        paymentRepository.save(payment);
                    }
                }
            }
            return true;
        } catch (Exception ex) {
            logger.error("Error processing webhook payload: {}", ex.getMessage());
            return false;
        }
    }

    public static class PriceBreakdown {
        public final BigDecimal unitPrice;
        public final BigDecimal subtotal;
        public final BigDecimal convenienceFee;
        public final BigDecimal gst;
        public final BigDecimal discount;
        public final BigDecimal giftCardDeduction;
        public final BigDecimal grandTotal;

        public PriceBreakdown(BigDecimal unitPrice, BigDecimal subtotal, BigDecimal convenienceFee, BigDecimal gst, BigDecimal discount, BigDecimal giftCardDeduction, BigDecimal grandTotal) {
            this.unitPrice = unitPrice;
            this.subtotal = subtotal;
            this.convenienceFee = convenienceFee;
            this.gst = gst;
            this.discount = discount;
            this.giftCardDeduction = giftCardDeduction != null ? giftCardDeduction : BigDecimal.ZERO;
            this.grandTotal = grandTotal;
        }

        public PriceBreakdown(BigDecimal unitPrice, BigDecimal subtotal, BigDecimal convenienceFee, BigDecimal gst, BigDecimal discount, BigDecimal grandTotal) {
            this(unitPrice, subtotal, convenienceFee, gst, discount, BigDecimal.ZERO, grandTotal);
        }
    }

    private static class AuthoritativeEvent {
        final String id;
        final String title;
        final String venue;
        final Map<String, BigDecimal> tierPrices;
        final BigDecimal startingPrice;

        AuthoritativeEvent(String id, String title, String venue, Map<String, BigDecimal> tierPrices, BigDecimal startingPrice) {
            this.id = id;
            this.title = title;
            this.venue = venue;
            this.tierPrices = tierPrices;
            this.startingPrice = startingPrice;
        }
    }
}