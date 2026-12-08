package com.payment.gateway.entity;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import jakarta.persistence.Version;

@Entity
@Table(name = "event_organiser_bookings", indexes = {
    @Index(name = "idx_eo_booking_customer", columnList = "customer_mobile"),
    @Index(name = "idx_eo_booking_slot", columnList = "venue_id,event_date,time_slot"),
    @Index(name = "idx_eo_booking_order", columnList = "provider_order_id")
})
public class EventOrganiserBooking {
    @Id @Column(length = 48) private String id;
    @Column(name = "venue_id", nullable = false, length = 80) private String venueId;
    @Column(name = "venue_name", nullable = false, length = 200) private String venueName;
    @Column(name = "venue_slug", nullable = false, length = 140) private String venueSlug;
    @Column(nullable = false, length = 100) private String city;
    @Column(nullable = false, length = 140) private String area;
    @Column(name = "category_slug", length = 120) private String categorySlug;
    @Column(name = "category_name", length = 180) private String categoryName;
    @Column(name = "sub_type", length = 180) private String subType;
    @Column(name = "event_date", nullable = false) private LocalDate eventDate;
    @Column(name = "time_slot", nullable = false, length = 100) private String timeSlot;
    @Column(name = "guest_count", nullable = false) private int guestCount;
    @Column(name = "customer_name", nullable = false, length = 180) private String customerName;
    @Column(name = "customer_email", nullable = false, length = 200) private String customerEmail;
    @Column(name = "customer_phone", nullable = false, length = 40) private String customerPhone;
    @Column(name = "customer_mobile", length = 32) private String customerMobile;
    @Column(name = "owner_mobile", length = 32) private String ownerMobile;
    @Column(name = "special_requests", columnDefinition = "TEXT") private String specialRequests;
    @Column(name = "package_name", nullable = false, length = 140) private String packageName;
    @Column(name = "addons_json", nullable = false, columnDefinition = "TEXT") private String addOnsJson = "[]";
    @Column(name = "price_json", nullable = false, columnDefinition = "TEXT") private String priceJson = "{}";
    @Column(name = "total_amount", nullable = false, precision = 14, scale = 2) private BigDecimal totalAmount = BigDecimal.ZERO;
    @Column(nullable = false, length = 24) private String status = "Pending";
    @Column(name = "payment_status", nullable = false, length = 24) private String paymentStatus = "UNPAID";
    @Column(name = "provider_order_id", unique = true, length = 96) private String providerOrderId;
    @Column(name = "provider_payment_id", length = 96) private String providerPaymentId;
    @Column(name = "refund_status", length = 32) private String refundStatus = "NONE";
    @Column(name = "created_at", nullable = false) private LocalDateTime createdAt;
    @Column(name = "updated_at", nullable = false) private LocalDateTime updatedAt;
    @Version private Long version;
    public EventOrganiserBooking() {}
    @PrePersist public void beforeInsert() { LocalDateTime now = LocalDateTime.now(); if (createdAt == null) createdAt = now; updatedAt = now; }
    @PreUpdate public void beforeUpdate() { updatedAt = LocalDateTime.now(); }
    public String getId() { return id; } public void setId(String v) { id=v; }
    public String getVenueId() { return venueId; } public void setVenueId(String v) { venueId=v; }
    public String getVenueName() { return venueName; } public void setVenueName(String v) { venueName=v; }
    public String getVenueSlug() { return venueSlug; } public void setVenueSlug(String v) { venueSlug=v; }
    public String getCity() { return city; } public void setCity(String v) { city=v; }
    public String getArea() { return area; } public void setArea(String v) { area=v; }
    public String getCategorySlug() { return categorySlug; } public void setCategorySlug(String v) { categorySlug=v; }
    public String getCategoryName() { return categoryName; } public void setCategoryName(String v) { categoryName=v; }
    public String getSubType() { return subType; } public void setSubType(String v) { subType=v; }
    public LocalDate getEventDate() { return eventDate; } public void setEventDate(LocalDate v) { eventDate=v; }
    public String getTimeSlot() { return timeSlot; } public void setTimeSlot(String v) { timeSlot=v; }
    public int getGuestCount() { return guestCount; } public void setGuestCount(int v) { guestCount=v; }
    public String getCustomerName() { return customerName; } public void setCustomerName(String v) { customerName=v; }
    public String getCustomerEmail() { return customerEmail; } public void setCustomerEmail(String v) { customerEmail=v; }
    public String getCustomerPhone() { return customerPhone; } public void setCustomerPhone(String v) { customerPhone=v; }
    public String getCustomerMobile() { return customerMobile; } public void setCustomerMobile(String v) { customerMobile=v; }
    public String getOwnerMobile() { return ownerMobile; } public void setOwnerMobile(String v) { ownerMobile=v; }
    public String getSpecialRequests() { return specialRequests; } public void setSpecialRequests(String v) { specialRequests=v; }
    public String getPackageName() { return packageName; } public void setPackageName(String v) { packageName=v; }
    public String getAddOnsJson() { return addOnsJson; } public void setAddOnsJson(String v) { addOnsJson=v; }
    public String getPriceJson() { return priceJson; } public void setPriceJson(String v) { priceJson=v; }
    public BigDecimal getTotalAmount() { return totalAmount; } public void setTotalAmount(BigDecimal v) { totalAmount=v; }
    public String getStatus() { return status; } public void setStatus(String v) { status=v; }
    public String getPaymentStatus() { return paymentStatus; } public void setPaymentStatus(String v) { paymentStatus=v; }
    public String getProviderOrderId() { return providerOrderId; } public void setProviderOrderId(String v) { providerOrderId=v; }
    public String getProviderPaymentId() { return providerPaymentId; } public void setProviderPaymentId(String v) { providerPaymentId=v; }
    public String getRefundStatus() { return refundStatus; } public void setRefundStatus(String v) { refundStatus=v; }
    public LocalDateTime getCreatedAt() { return createdAt; }
}
