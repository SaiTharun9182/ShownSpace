package com.payment.gateway.entity;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

@Entity
@Table(name = "booking_orders")
public class BookingOrder {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "booking_reference", nullable = false, unique = true, length = 64)
    private String bookingReference;

    @Column(name = "event_id", nullable = false)
    private String eventId;

    @Column(name = "event_title")
    private String eventTitle;

    @Column(name = "event_date")
    private String eventDate;

    private String venue;

    @Column(name = "ticket_tier_id")
    private String ticketTierId;

    @Column(name = "ticket_tier_name")
    private String ticketTierName;

    @Column(name = "unit_price", precision = 12, scale = 2)
    private BigDecimal unitPrice;

    private Integer quantity;

    @Column(precision = 12, scale = 2)
    private BigDecimal subtotal;

    @Column(name = "convenience_fee", precision = 12, scale = 2)
    private BigDecimal convenienceFee;

    @Column(precision = 12, scale = 2)
    private BigDecimal gst;

    @Column(precision = 12, scale = 2)
    private BigDecimal discount = BigDecimal.ZERO;

    @Column(name = "promo_code", length = 64)
    private String promoCode;

    @Column(name = "gift_card_code", length = 64)
    private String giftCardCode;

    @Column(name = "gift_card_deduction", precision = 12, scale = 2)
    private BigDecimal giftCardDeduction = BigDecimal.ZERO;

    @Column(name = "grand_total", precision = 12, scale = 2, nullable = false)
    private BigDecimal grandTotal;

    @Column(name = "attendee_name")
    private String attendeeName;

    @Column(name = "attendee_email")
    private String attendeeEmail;

    @Column(name = "attendee_phone")
    private String attendeePhone;

    @Column(name = "attendee_city")
    private String attendeeCity;

    @Column(name = "room_id")
    private String roomId;

    @Column(name = "room_code")
    private String roomCode;

    @Column(name = "payment_mode")
    private String paymentMode = "DIRECT"; // DIRECT, SQUAD_CREATOR, SQUAD_SPLIT

    @Column(name = "booking_status", nullable = false)
    private String bookingStatus = "PENDING"; // PENDING, CONFIRMED, CANCELLED

    @Column(name = "provider_order_id")
    private String providerOrderId;

    @Column(name = "provider_payment_id")
    private String providerPaymentId;

    @Column(name = "seats_json", length = 512)
    private String seatsJson;

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @Column(name = "confirmed_at")
    private LocalDateTime confirmedAt;

    @Column(name = "refund_reference", length = 64)
    private String refundReference;

    @Column(name = "refund_amount", precision = 12, scale = 2)
    private BigDecimal refundAmount = BigDecimal.ZERO;

    @Column(name = "refunded_at")
    private LocalDateTime refundedAt;

    @Column(name = "cancellation_reason", length = 500)
    private String cancellationReason;

    @Column(name = "hold_token", length = 128)
    private String holdToken;

    @Column(name = "booking_domain", length = 32)
    private String bookingDomain = "EVENT"; // EVENT, NIGHTLIFE

    @Column(name = "venue_id", length = 64)
    private String venueId;

    @Column(name = "booking_type", length = 48)
    private String bookingType; // SINGLE_ENTRY, COUPLE_PASS, GROUP_PASS, VIP_RESERVATION, TABLE_RESERVATION, CELEBRATION_PACKAGE, CUSTOM_TIER

    @Column(name = "table_category_id", length = 64)
    private String tableCategoryId;

    @Column(name = "table_category_name", length = 160)
    private String tableCategoryName;

    @Column(name = "table_quantity")
    private Integer tableQuantity = 0;

    @Column(name = "table_reservation_fee", precision = 12, scale = 2)
    private BigDecimal tableReservationFee = BigDecimal.ZERO;

    @Column(name = "minimum_spend_at_venue", precision = 12, scale = 2)
    private BigDecimal minimumSpendAtVenue = BigDecimal.ZERO;

    @Column(name = "guest_count")
    private Integer guestCount;

    @Column(name = "user_mobile", length = 32)
    private String userMobile;

    @Column(name = "idempotency_key", unique = true, length = 128)
    private String idempotencyKey;

    @Column(name = "special_requests", length = 500)
    private String specialRequests;

    @Column(name = "cancellation_policy_snapshot", columnDefinition = "TEXT")
    private String cancellationPolicySnapshot;

    @Column(name = "refund_status", length = 32)
    private String refundStatus = "NONE"; // NONE, PENDING, CONFIRMED, FAILED

    @Column(name = "payment_environment", length = 32)
    private String paymentEnvironment; // SANDBOX_TEST, PRODUCTION

    public BookingOrder() {
    }

    @PrePersist
    public void beforeInsert() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
        if (bookingStatus == null || bookingStatus.isBlank()) {
            bookingStatus = "PENDING";
        }
        if (paymentMode == null || paymentMode.isBlank()) {
            paymentMode = "DIRECT";
        }
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getBookingReference() {
        return bookingReference;
    }

    public void setBookingReference(String bookingReference) {
        this.bookingReference = bookingReference;
    }

    public String getEventId() {
        return eventId;
    }

    public void setEventId(String eventId) {
        this.eventId = eventId;
    }

    public String getEventTitle() {
        return eventTitle;
    }

    public void setEventTitle(String eventTitle) {
        this.eventTitle = eventTitle;
    }

    public String getEventDate() {
        return eventDate;
    }

    public void setEventDate(String eventDate) {
        this.eventDate = eventDate;
    }

    public String getVenue() {
        return venue;
    }

    public void setVenue(String venue) {
        this.venue = venue;
    }

    public String getTicketTierId() {
        return ticketTierId;
    }

    public void setTicketTierId(String ticketTierId) {
        this.ticketTierId = ticketTierId;
    }

    public String getTicketTierName() {
        return ticketTierName;
    }

    public void setTicketTierName(String ticketTierName) {
        this.ticketTierName = ticketTierName;
    }

    public BigDecimal getUnitPrice() {
        return unitPrice;
    }

    public void setUnitPrice(BigDecimal unitPrice) {
        this.unitPrice = unitPrice;
    }

    public Integer getQuantity() {
        return quantity;
    }

    public void setQuantity(Integer quantity) {
        this.quantity = quantity;
    }

    public BigDecimal getSubtotal() {
        return subtotal;
    }

    public void setSubtotal(BigDecimal subtotal) {
        this.subtotal = subtotal;
    }

    public BigDecimal getConvenienceFee() {
        return convenienceFee;
    }

    public void setConvenienceFee(BigDecimal convenienceFee) {
        this.convenienceFee = convenienceFee;
    }

    public BigDecimal getGst() {
        return gst;
    }

    public void setGst(BigDecimal gst) {
        this.gst = gst;
    }

    public BigDecimal getDiscount() {
        return discount;
    }

    public void setDiscount(BigDecimal discount) {
        this.discount = discount;
    }

    public String getPromoCode() {
        return promoCode;
    }

    public void setPromoCode(String promoCode) {
        this.promoCode = promoCode;
    }

    public String getGiftCardCode() {
        return giftCardCode;
    }

    public void setGiftCardCode(String giftCardCode) {
        this.giftCardCode = giftCardCode;
    }

    public BigDecimal getGiftCardDeduction() {
        return giftCardDeduction;
    }

    public void setGiftCardDeduction(BigDecimal giftCardDeduction) {
        this.giftCardDeduction = giftCardDeduction;
    }

    public BigDecimal getGrandTotal() {
        return grandTotal;
    }

    public void setGrandTotal(BigDecimal grandTotal) {
        this.grandTotal = grandTotal;
    }

    public String getAttendeeName() {
        return attendeeName;
    }

    public void setAttendeeName(String attendeeName) {
        this.attendeeName = attendeeName;
    }

    public String getAttendeeEmail() {
        return attendeeEmail;
    }

    public void setAttendeeEmail(String attendeeEmail) {
        this.attendeeEmail = attendeeEmail;
    }

    public String getAttendeePhone() {
        return attendeePhone;
    }

    public void setAttendeePhone(String attendeePhone) {
        this.attendeePhone = attendeePhone;
    }

    public String getAttendeeCity() {
        return attendeeCity;
    }

    public void setAttendeeCity(String attendeeCity) {
        this.attendeeCity = attendeeCity;
    }

    public String getRoomId() {
        return roomId;
    }

    public void setRoomId(String roomId) {
        this.roomId = roomId;
    }

    public String getRoomCode() {
        return roomCode;
    }

    public void setRoomCode(String roomCode) {
        this.roomCode = roomCode;
    }

    public String getPaymentMode() {
        return paymentMode;
    }

    public void setPaymentMode(String paymentMode) {
        this.paymentMode = paymentMode;
    }

    public String getBookingStatus() {
        return bookingStatus;
    }

    public void setBookingStatus(String bookingStatus) {
        this.bookingStatus = bookingStatus;
    }

    public String getProviderOrderId() {
        return providerOrderId;
    }

    public void setProviderOrderId(String providerOrderId) {
        this.providerOrderId = providerOrderId;
    }

    public String getProviderPaymentId() {
        return providerPaymentId;
    }

    public void setProviderPaymentId(String providerPaymentId) {
        this.providerPaymentId = providerPaymentId;
    }

    public String getSeatsJson() {
        return seatsJson;
    }

    public void setSeatsJson(String seatsJson) {
        this.seatsJson = seatsJson;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public LocalDateTime getConfirmedAt() {
        return confirmedAt;
    }

    public void setConfirmedAt(LocalDateTime confirmedAt) {
        this.confirmedAt = confirmedAt;
    }

    public String getRefundReference() {
        return refundReference;
    }

    public void setRefundReference(String refundReference) {
        this.refundReference = refundReference;
    }

    public BigDecimal getRefundAmount() {
        return refundAmount;
    }

    public void setRefundAmount(BigDecimal refundAmount) {
        this.refundAmount = refundAmount;
    }

    public LocalDateTime getRefundedAt() {
        return refundedAt;
    }

    public void setRefundedAt(LocalDateTime refundedAt) {
        this.refundedAt = refundedAt;
    }

    public String getCancellationReason() {
        return cancellationReason;
    }

    public void setCancellationReason(String cancellationReason) {
        this.cancellationReason = cancellationReason;
    }

    public String getHoldToken() {
        return holdToken;
    }

    public void setHoldToken(String holdToken) {
        this.holdToken = holdToken;
    }

    public String getBookingDomain() { return bookingDomain; }
    public void setBookingDomain(String bookingDomain) { this.bookingDomain = bookingDomain; }
    public String getVenueId() { return venueId; }
    public void setVenueId(String venueId) { this.venueId = venueId; }
    public String getBookingType() { return bookingType; }
    public void setBookingType(String bookingType) { this.bookingType = bookingType; }
    public String getTableCategoryId() { return tableCategoryId; }
    public void setTableCategoryId(String tableCategoryId) { this.tableCategoryId = tableCategoryId; }
    public String getTableCategoryName() { return tableCategoryName; }
    public void setTableCategoryName(String tableCategoryName) { this.tableCategoryName = tableCategoryName; }
    public Integer getTableQuantity() { return tableQuantity; }
    public void setTableQuantity(Integer tableQuantity) { this.tableQuantity = tableQuantity; }
    public BigDecimal getTableReservationFee() { return tableReservationFee; }
    public void setTableReservationFee(BigDecimal tableReservationFee) { this.tableReservationFee = tableReservationFee; }
    public BigDecimal getMinimumSpendAtVenue() { return minimumSpendAtVenue; }
    public void setMinimumSpendAtVenue(BigDecimal minimumSpendAtVenue) { this.minimumSpendAtVenue = minimumSpendAtVenue; }
    public Integer getGuestCount() { return guestCount; }
    public void setGuestCount(Integer guestCount) { this.guestCount = guestCount; }
    public String getUserMobile() { return userMobile; }
    public void setUserMobile(String userMobile) { this.userMobile = userMobile; }
    public String getIdempotencyKey() { return idempotencyKey; }
    public void setIdempotencyKey(String idempotencyKey) { this.idempotencyKey = idempotencyKey; }
    public String getSpecialRequests() { return specialRequests; }
    public void setSpecialRequests(String specialRequests) { this.specialRequests = specialRequests; }
    public String getCancellationPolicySnapshot() { return cancellationPolicySnapshot; }
    public void setCancellationPolicySnapshot(String cancellationPolicySnapshot) { this.cancellationPolicySnapshot = cancellationPolicySnapshot; }
    public String getRefundStatus() { return refundStatus; }
    public void setRefundStatus(String refundStatus) { this.refundStatus = refundStatus; }
    public String getPaymentEnvironment() { return paymentEnvironment; }
    public void setPaymentEnvironment(String paymentEnvironment) { this.paymentEnvironment = paymentEnvironment; }
}
