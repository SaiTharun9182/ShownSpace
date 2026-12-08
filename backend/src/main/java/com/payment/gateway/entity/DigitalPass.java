package com.payment.gateway.entity;

import java.time.LocalDateTime;
import jakarta.persistence.*;

@Entity
@Table(name = "digital_passes", indexes = {
    @Index(name = "idx_dp_booking_ref", columnList = "booking_reference"),
    @Index(name = "idx_dp_qr_token", columnList = "qr_token", unique = true)
})
public class DigitalPass {

    @Id
    @Column(nullable = false, length = 64)
    private String id;

    @Column(name = "booking_reference", nullable = false, length = 64)
    private String bookingReference;

    @Column(name = "event_id", nullable = false, length = 64)
    private String eventId;

    @Column(name = "venue_id", nullable = false, length = 64)
    private String venueId;

    @Column(name = "pass_type", nullable = false, length = 32)
    private String passType; // ADMISSION, TABLE_RESERVATION, VIP_PACKAGE

    @Column(name = "pass_holder_name", nullable = false, length = 160)
    private String passHolderName;

    @Column(name = "tier_or_table_name", length = 160)
    private String tierOrTableName;

    @Column(name = "total_entitlements", nullable = false)
    private Integer totalEntitlements = 1;

    @Column(name = "checked_in_count", nullable = false)
    private Integer checkedInCount = 0;

    @Column(name = "qr_token", nullable = false, unique = true, length = 128)
    private String qrToken;

    @Column(name = "qr_payload", columnDefinition = "TEXT")
    private String qrPayload;

    @Column(nullable = false, length = 32)
    private String status = "ACTIVE"; // ACTIVE, PARTIALLY_CHECKED_IN, CHECKED_IN, CANCELLED, EXPIRED

    @Column(name = "entry_window_start")
    private LocalDateTime entryWindowStart;

    @Column(name = "entry_window_end")
    private LocalDateTime entryWindowEnd;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    public DigitalPass() {}

    @PrePersist
    public void onCreate() {
        if (createdAt == null) createdAt = LocalDateTime.now();
        if (status == null) status = "ACTIVE";
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getBookingReference() { return bookingReference; }
    public void setBookingReference(String bookingReference) { this.bookingReference = bookingReference; }
    public String getEventId() { return eventId; }
    public void setEventId(String eventId) { this.eventId = eventId; }
    public String getVenueId() { return venueId; }
    public void setVenueId(String venueId) { this.venueId = venueId; }
    public String getPassType() { return passType; }
    public void setPassType(String passType) { this.passType = passType; }
    public String getPassHolderName() { return passHolderName; }
    public void setPassHolderName(String passHolderName) { this.passHolderName = passHolderName; }
    public String getTierOrTableName() { return tierOrTableName; }
    public void setTierOrTableName(String tierOrTableName) { this.tierOrTableName = tierOrTableName; }
    public Integer getTotalEntitlements() { return totalEntitlements; }
    public void setTotalEntitlements(Integer totalEntitlements) { this.totalEntitlements = totalEntitlements; }
    public Integer getCheckedInCount() { return checkedInCount; }
    public void setCheckedInCount(Integer checkedInCount) { this.checkedInCount = checkedInCount; }
    public String getQrToken() { return qrToken; }
    public void setQrToken(String qrToken) { this.qrToken = qrToken; }
    public String getQrPayload() { return qrPayload; }
    public void setQrPayload(String qrPayload) { this.qrPayload = qrPayload; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public LocalDateTime getEntryWindowStart() { return entryWindowStart; }
    public void setEntryWindowStart(LocalDateTime entryWindowStart) { this.entryWindowStart = entryWindowStart; }
    public LocalDateTime getEntryWindowEnd() { return entryWindowEnd; }
    public void setEntryWindowEnd(LocalDateTime entryWindowEnd) { this.entryWindowEnd = entryWindowEnd; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}

