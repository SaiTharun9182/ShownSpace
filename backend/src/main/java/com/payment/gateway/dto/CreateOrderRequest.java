package com.payment.gateway.dto;

import java.math.BigDecimal;
import java.util.List;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public class CreateOrderRequest {

    @NotBlank(message = "Event ID is required")
    private String eventId;

    private String eventTitle;
    private String eventDate;
    private String venue;

    private String ticketTierId;
    private String ticketTierName;

    private BigDecimal declaredPrice;

    @NotNull(message = "Quantity is required")
    @Min(value = 1, message = "Quantity must be at least 1")
    private Integer quantity;

    @NotBlank(message = "Attendee name is required")
    private String attendeeName;

    @NotBlank(message = "Attendee email is required")
    private String attendeeEmail;

    @NotBlank(message = "Attendee phone is required")
    private String attendeePhone;

    private String attendeeCity;
    private String promoCode;
    private String giftCardCode;
    private String giftCardPin;
    private String bookingReference;

    // Optional squad/room details
    private String roomId;
    private String roomCode;
    private String paymentMode; // DIRECT, SQUAD_CREATOR, SQUAD_SPLIT
    private List<String> selectedSeats;
    private String paymentMethod; // UPI, NET_BANKING, DEBIT_CARD, CREDIT_CARD, QR_CODE
    private String holdToken;

    public CreateOrderRequest() {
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

    public BigDecimal getDeclaredPrice() {
        return declaredPrice;
    }

    public void setDeclaredPrice(BigDecimal declaredPrice) {
        this.declaredPrice = declaredPrice;
    }

    public Integer getQuantity() {
        return quantity;
    }

    public void setQuantity(Integer quantity) {
        this.quantity = quantity;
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

    public String getGiftCardPin() {
        return giftCardPin;
    }

    public void setGiftCardPin(String giftCardPin) {
        this.giftCardPin = giftCardPin;
    }

    public String getBookingReference() {
        return bookingReference;
    }

    public void setBookingReference(String bookingReference) {
        this.bookingReference = bookingReference;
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

    public List<String> getSelectedSeats() {
        return selectedSeats;
    }

    public void setSelectedSeats(List<String> selectedSeats) {
        this.selectedSeats = selectedSeats;
    }

    public String getPaymentMethod() {
        return paymentMethod;
    }

    public void setPaymentMethod(String paymentMethod) {
        this.paymentMethod = paymentMethod;
    }

    public String getHoldToken() {
        return holdToken;
    }

    public void setHoldToken(String holdToken) {
        this.holdToken = holdToken;
    }
}
