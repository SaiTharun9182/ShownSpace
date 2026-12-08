package com.payment.gateway.entity;

import java.time.LocalDateTime;
import jakarta.persistence.*;

@Entity
@Table(name = "inventory_holds", indexes = {
    @Index(name = "idx_hold_event_status", columnList = "event_id,status"),
    @Index(name = "idx_hold_expires", columnList = "expires_at")
})
public class InventoryHold {

    @Id
    @Column(name = "hold_token", nullable = false, length = 64)
    private String holdToken;

    @Column(name = "resource_type", nullable = false, length = 32)
    private String resourceType; // NIGHTLIFE_TICKET, NIGHTLIFE_TABLE, NIGHTLIFE_COMBO, EVENT_TICKET

    @Column(name = "event_id", nullable = false, length = 64)
    private String eventId;

    @Column(name = "ticket_tier_id", length = 64)
    private String ticketTierId;

    @Column(name = "ticket_quantity", nullable = false)
    private Integer ticketQuantity = 0;

    @Column(name = "table_category_id", length = 64)
    private String tableCategoryId;

    @Column(name = "table_quantity", nullable = false)
    private Integer tableQuantity = 0;

    @Column(name = "seat_number", length = 64)
    private String seatNumber;

    @Column(name = "session_id", nullable = false, length = 128)
    private String sessionId;

    @Column(name = "user_mobile", length = 32)
    private String userMobile;

    @Column(nullable = false, length = 32)
    private String status = "ACTIVE"; // ACTIVE, PAYMENT_PENDING, CONSUMED, RELEASED, EXPIRED

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @Column(name = "expires_at", nullable = false)
    private LocalDateTime expiresAt;

    public InventoryHold() {}

    @PrePersist
    public void onCreate() {
        if (createdAt == null) createdAt = LocalDateTime.now();
        if (status == null || status.isBlank()) status = "ACTIVE";
    }

    public String getHoldToken() { return holdToken; }
    public void setHoldToken(String holdToken) { this.holdToken = holdToken; }
    public String getResourceType() { return resourceType; }
    public void setResourceType(String resourceType) { this.resourceType = resourceType; }
    public String getEventId() { return eventId; }
    public void setEventId(String eventId) { this.eventId = eventId; }
    public String getTicketTierId() { return ticketTierId; }
    public void setTicketTierId(String ticketTierId) { this.ticketTierId = ticketTierId; }
    public Integer getTicketQuantity() { return ticketQuantity; }
    public void setTicketQuantity(Integer ticketQuantity) { this.ticketQuantity = ticketQuantity; }
    public String getTableCategoryId() { return tableCategoryId; }
    public void setTableCategoryId(String tableCategoryId) { this.tableCategoryId = tableCategoryId; }
    public Integer getTableQuantity() { return tableQuantity; }
    public void setTableQuantity(Integer tableQuantity) { this.tableQuantity = tableQuantity; }
    public String getSeatNumber() { return seatNumber; }
    public void setSeatNumber(String seatNumber) { this.seatNumber = seatNumber; }
    public String getSessionId() { return sessionId; }
    public void setSessionId(String sessionId) { this.sessionId = sessionId; }
    public String getUserMobile() { return userMobile; }
    public void setUserMobile(String userMobile) { this.userMobile = userMobile; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
    public LocalDateTime getExpiresAt() { return expiresAt; }
    public void setExpiresAt(LocalDateTime expiresAt) { this.expiresAt = expiresAt; }

    public boolean isExpired() {
        return expiresAt != null && LocalDateTime.now().isAfter(expiresAt);
    }
}

