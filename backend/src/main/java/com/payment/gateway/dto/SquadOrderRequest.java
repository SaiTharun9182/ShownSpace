package com.payment.gateway.dto;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public class SquadOrderRequest {

    @NotBlank(message = "Room ID is required")
    private String roomId;

    private String roomCode;

    @NotBlank(message = "Event ID is required")
    private String eventId;

    private String eventTitle;
    private String eventDate;
    private String venue;

    private String ticketTierId;
    private String ticketTierName;
    private BigDecimal declaredPricePerAttendee;

    @NotBlank(message = "Payment mode is required (pay_for_everyone or split_payment)")
    private String paymentMode; // pay_for_everyone, split_payment

    @NotBlank(message = "Payer email is required")
    private String payerEmail;

    @NotBlank(message = "Payer name is required")
    private String payerName;

    private String payerPhone;
    private String payerMemberId;

    @NotNull(message = "Eligible members list is required")
    private List<Map<String, Object>> members;

    private List<String> selectedSeats;
    private String promoCode;
    private String bookingReference;

    public SquadOrderRequest() {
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

    public BigDecimal getDeclaredPricePerAttendee() {
        return declaredPricePerAttendee;
    }

    public void setDeclaredPricePerAttendee(BigDecimal declaredPricePerAttendee) {
        this.declaredPricePerAttendee = declaredPricePerAttendee;
    }

    public String getPaymentMode() {
        return paymentMode;
    }

    public void setPaymentMode(String paymentMode) {
        this.paymentMode = paymentMode;
    }

    public String getPayerEmail() {
        return payerEmail;
    }

    public void setPayerEmail(String payerEmail) {
        this.payerEmail = payerEmail;
    }

    public String getPayerName() {
        return payerName;
    }

    public void setPayerName(String payerName) {
        this.payerName = payerName;
    }

    public String getPayerPhone() {
        return payerPhone;
    }

    public void setPayerPhone(String payerPhone) {
        this.payerPhone = payerPhone;
    }

    public String getPayerMemberId() {
        return payerMemberId;
    }

    public void setPayerMemberId(String payerMemberId) {
        this.payerMemberId = payerMemberId;
    }

    public List<Map<String, Object>> getMembers() {
        return members;
    }

    public void setMembers(List<Map<String, Object>> members) {
        this.members = members;
    }

    public List<String> getSelectedSeats() {
        return selectedSeats;
    }

    public void setSelectedSeats(List<String> selectedSeats) {
        this.selectedSeats = selectedSeats;
    }

    public String getPromoCode() {
        return promoCode;
    }

    public void setPromoCode(String promoCode) {
        this.promoCode = promoCode;
    }

    public String getBookingReference() {
        return bookingReference;
    }

    public void setBookingReference(String bookingReference) {
        this.bookingReference = bookingReference;
    }
}
