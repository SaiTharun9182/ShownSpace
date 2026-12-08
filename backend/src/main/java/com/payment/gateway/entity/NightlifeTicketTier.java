package com.payment.gateway.entity;

import java.math.BigDecimal;
import jakarta.persistence.*;

@Entity
@Table(name = "nightlife_ticket_tiers", indexes = {
    @Index(name = "idx_nl_tier_event", columnList = "event_id")
})
public class NightlifeTicketTier {

    @Id
    @Column(nullable = false, length = 64)
    private String id;

    @Column(name = "event_id", nullable = false, length = 64)
    private String eventId;

    @Column(nullable = false, length = 160)
    private String name;

    @Column(name = "booking_type", nullable = false, length = 48)
    private String bookingType; // GENERAL_ENTRY, SINGLE_ENTRY, COUPLE_PASS, GROUP_PASS, VIP_RESERVATION, CELEBRATION_PACKAGE, CUSTOM_TIER

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal price;

    @Column(name = "guests_per_unit", nullable = false)
    private Integer guestsPerUnit = 1;

    @Column(name = "min_quantity", nullable = false)
    private Integer minQuantity = 1;

    @Column(name = "max_per_order", nullable = false)
    private Integer maxPerOrder = 6;

    @Column(name = "total_quantity", nullable = false)
    private Integer totalQuantity;

    @Column(name = "available_quantity", nullable = false)
    private Integer availableQuantity;

    @Column(name = "held_quantity", nullable = false)
    private Integer heldQuantity = 0;

    @Column(name = "inclusions_json", columnDefinition = "TEXT")
    private String inclusionsJson;

    @Column(columnDefinition = "TEXT")
    private String conditions;

    @Column(name = "age_requirement", length = 64)
    private String ageRequirement;

    @Column(length = 64)
    private String badge;

    @Column(nullable = false)
    private boolean active = true;

    @Version
    private Long version;

    public NightlifeTicketTier() {}

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getEventId() { return eventId; }
    public void setEventId(String eventId) { this.eventId = eventId; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getBookingType() { return bookingType; }
    public void setBookingType(String bookingType) { this.bookingType = bookingType; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public BigDecimal getPrice() { return price; }
    public void setPrice(BigDecimal price) { this.price = price; }
    public Integer getGuestsPerUnit() { return guestsPerUnit; }
    public void setGuestsPerUnit(Integer guestsPerUnit) { this.guestsPerUnit = guestsPerUnit; }
    public Integer getMinQuantity() { return minQuantity; }
    public void setMinQuantity(Integer minQuantity) { this.minQuantity = minQuantity; }
    public Integer getMaxPerOrder() { return maxPerOrder; }
    public void setMaxPerOrder(Integer maxPerOrder) { this.maxPerOrder = maxPerOrder; }
    public Integer getTotalQuantity() { return totalQuantity; }
    public void setTotalQuantity(Integer totalQuantity) { this.totalQuantity = totalQuantity; }
    public Integer getAvailableQuantity() { return availableQuantity; }
    public void setAvailableQuantity(Integer availableQuantity) { this.availableQuantity = availableQuantity; }
    public Integer getHeldQuantity() { return heldQuantity; }
    public void setHeldQuantity(Integer heldQuantity) { this.heldQuantity = heldQuantity; }
    public String getInclusionsJson() { return inclusionsJson; }
    public void setInclusionsJson(String inclusionsJson) { this.inclusionsJson = inclusionsJson; }
    public String getConditions() { return conditions; }
    public void setConditions(String conditions) { this.conditions = conditions; }
    public String getAgeRequirement() { return ageRequirement; }
    public void setAgeRequirement(String ageRequirement) { this.ageRequirement = ageRequirement; }
    public String getBadge() { return badge; }
    public void setBadge(String badge) { this.badge = badge; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
    public Long getVersion() { return version; }
    public void setVersion(Long version) { this.version = version; }

    public int getNetAvailable() {
        int avail = availableQuantity != null ? availableQuantity : 0;
        int held = heldQuantity != null ? heldQuantity : 0;
        return Math.max(0, avail - held);
    }
}

