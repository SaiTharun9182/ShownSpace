package com.payment.gateway.entity;

import java.math.BigDecimal;
import jakarta.persistence.*;

@Entity
@Table(name = "nightlife_table_categories", indexes = {
    @Index(name = "idx_nl_tbl_event", columnList = "event_id"),
    @Index(name = "idx_nl_tbl_venue", columnList = "venue_id")
})
public class NightlifeTableCategory {

    @Id
    @Column(nullable = false, length = 64)
    private String id;

    @Column(name = "event_id", nullable = false, length = 64)
    private String eventId;

    @Column(name = "venue_id", nullable = false, length = 64)
    private String venueId;

    @Column(nullable = false, length = 160)
    private String name;

    @Column(name = "setting_zone", length = 80)
    private String settingZone;

    @Column(name = "min_guests", nullable = false)
    private Integer minGuests = 2;

    @Column(name = "max_guests", nullable = false)
    private Integer maxGuests = 6;

    @Column(name = "reservation_fee", nullable = false, precision = 12, scale = 2)
    private BigDecimal reservationFee;

    @Column(name = "minimum_spend", nullable = false, precision = 12, scale = 2)
    private BigDecimal minimumSpend = BigDecimal.ZERO;

    @Column(name = "entry_tickets_included", nullable = false)
    private Integer entryTicketsIncluded = 0;

    @Column(name = "inclusions_json", columnDefinition = "TEXT")
    private String inclusionsJson;

    @Column(columnDefinition = "TEXT")
    private String conditions;

    @Column(name = "total_tables", nullable = false)
    private Integer totalTables;

    @Column(name = "available_tables", nullable = false)
    private Integer availableTables;

    @Column(name = "held_tables", nullable = false)
    private Integer heldTables = 0;

    @Column(nullable = false)
    private boolean active = true;

    @Version
    private Long version;

    public NightlifeTableCategory() {}

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getEventId() { return eventId; }
    public void setEventId(String eventId) { this.eventId = eventId; }
    public String getVenueId() { return venueId; }
    public void setVenueId(String venueId) { this.venueId = venueId; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getSettingZone() { return settingZone; }
    public void setSettingZone(String settingZone) { this.settingZone = settingZone; }
    public Integer getMinGuests() { return minGuests; }
    public void setMinGuests(Integer minGuests) { this.minGuests = minGuests; }
    public Integer getMaxGuests() { return maxGuests; }
    public void setMaxGuests(Integer maxGuests) { this.maxGuests = maxGuests; }
    public BigDecimal getReservationFee() { return reservationFee; }
    public void setReservationFee(BigDecimal reservationFee) { this.reservationFee = reservationFee; }
    public BigDecimal getMinimumSpend() { return minimumSpend; }
    public void setMinimumSpend(BigDecimal minimumSpend) { this.minimumSpend = minimumSpend; }
    public Integer getEntryTicketsIncluded() { return entryTicketsIncluded; }
    public void setEntryTicketsIncluded(Integer entryTicketsIncluded) { this.entryTicketsIncluded = entryTicketsIncluded; }
    public String getInclusionsJson() { return inclusionsJson; }
    public void setInclusionsJson(String inclusionsJson) { this.inclusionsJson = inclusionsJson; }
    public String getConditions() { return conditions; }
    public void setConditions(String conditions) { this.conditions = conditions; }
    public Integer getTotalTables() { return totalTables; }
    public void setTotalTables(Integer totalTables) { this.totalTables = totalTables; }
    public Integer getAvailableTables() { return availableTables; }
    public void setAvailableTables(Integer availableTables) { this.availableTables = availableTables; }
    public Integer getHeldTables() { return heldTables; }
    public void setHeldTables(Integer heldTables) { this.heldTables = heldTables; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
    public Long getVersion() { return version; }
    public void setVersion(Long version) { this.version = version; }

    public int getNetAvailableTables() {
        int avail = availableTables != null ? availableTables : 0;
        int held = heldTables != null ? heldTables : 0;
        return Math.max(0, avail - held);
    }
}

