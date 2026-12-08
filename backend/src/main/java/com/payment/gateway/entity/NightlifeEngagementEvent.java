package com.payment.gateway.entity;

import java.time.LocalDateTime;
import jakarta.persistence.*;

@Entity
@Table(name = "nightlife_engagement_events", indexes = {
    @Index(name = "idx_nl_eng_venue_time", columnList = "venue_id,created_at"),
    @Index(name = "idx_nl_eng_event_time", columnList = "event_id,created_at")
})
public class NightlifeEngagementEvent {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "venue_id", nullable = false, length = 64)
    private String venueId;

    @Column(name = "event_id", length = 64)
    private String eventId;

    @Column(name = "engagement_type", nullable = false, length = 32)
    private String engagementType; // VIEW, SAVE, BOOKING

    @Column(name = "user_identifier", length = 120)
    private String userIdentifier;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    public NightlifeEngagementEvent() {}

    public NightlifeEngagementEvent(String venueId, String eventId, String engagementType, String userIdentifier) {
        this.venueId = venueId;
        this.eventId = eventId;
        this.engagementType = engagementType;
        this.userIdentifier = userIdentifier;
        this.createdAt = LocalDateTime.now();
    }

    @PrePersist
    public void onCreate() {
        if (createdAt == null) createdAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getVenueId() { return venueId; }
    public void setVenueId(String venueId) { this.venueId = venueId; }
    public String getEventId() { return eventId; }
    public void setEventId(String eventId) { this.eventId = eventId; }
    public String getEngagementType() { return engagementType; }
    public void setEngagementType(String engagementType) { this.engagementType = engagementType; }
    public String getUserIdentifier() { return userIdentifier; }
    public void setUserIdentifier(String userIdentifier) { this.userIdentifier = userIdentifier; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}

