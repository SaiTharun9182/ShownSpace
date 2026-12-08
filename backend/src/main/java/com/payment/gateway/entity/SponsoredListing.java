package com.payment.gateway.entity;

import java.time.LocalDateTime;
import jakarta.persistence.*;

@Entity
@Table(name = "sponsored_listings", indexes = {
    @Index(name = "idx_spon_venue", columnList = "venue_id"),
    @Index(name = "idx_spon_active_dates", columnList = "active,start_at,end_at")
})
public class SponsoredListing {

    @Id
    @Column(nullable = false, length = 64)
    private String id;

    @Column(name = "venue_id", nullable = false, length = 64)
    private String venueId;

    @Column(name = "event_id", length = 64)
    private String eventId;

    @Column(nullable = false, length = 32)
    private String placement = "RAIL_LEFT"; // RAIL_LEFT, FEATURED_CARD, DISCOVERY_PIN

    @Column(nullable = false, length = 180)
    private String headline;

    @Column(length = 260)
    private String subtitle;

    @Column(name = "badge_text", length = 48)
    private String badgeText = "Sponsored";

    @Column(name = "cta_text", length = 64)
    private String ctaText = "Explore Venue";

    @Column(name = "target_url", length = 300)
    private String targetUrl;

    @Column(name = "image_url", length = 1000)
    private String imageUrl;

    @Column(name = "start_at", nullable = false)
    private LocalDateTime startAt;

    @Column(name = "end_at", nullable = false)
    private LocalDateTime endAt;

    @Column(nullable = false)
    private boolean active = true;

    @Column(nullable = false)
    private Integer priority = 10;

    @Column(name = "impression_count", nullable = false)
    private Long impressionCount = 0L;

    @Column(name = "click_count", nullable = false)
    private Long clickCount = 0L;

    @Column(name = "created_by", length = 64)
    private String createdBy;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    public SponsoredListing() {}

    @PrePersist
    public void onCreate() {
        if (createdAt == null) createdAt = LocalDateTime.now();
        if (badgeText == null || badgeText.isBlank()) badgeText = "Sponsored";
        if (placement == null || placement.isBlank()) placement = "RAIL_LEFT";
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getVenueId() { return venueId; }
    public void setVenueId(String venueId) { this.venueId = venueId; }
    public String getEventId() { return eventId; }
    public void setEventId(String eventId) { this.eventId = eventId; }
    public String getPlacement() { return placement; }
    public void setPlacement(String placement) { this.placement = placement; }
    public String getHeadline() { return headline; }
    public void setHeadline(String headline) { this.headline = headline; }
    public String getSubtitle() { return subtitle; }
    public void setSubtitle(String subtitle) { this.subtitle = subtitle; }
    public String getBadgeText() { return badgeText; }
    public void setBadgeText(String badgeText) { this.badgeText = badgeText; }
    public String getCtaText() { return ctaText; }
    public void setCtaText(String ctaText) { this.ctaText = ctaText; }
    public String getTargetUrl() { return targetUrl; }
    public void setTargetUrl(String targetUrl) { this.targetUrl = targetUrl; }
    public String getImageUrl() { return imageUrl; }
    public void setImageUrl(String imageUrl) { this.imageUrl = imageUrl; }
    public LocalDateTime getStartAt() { return startAt; }
    public void setStartAt(LocalDateTime startAt) { this.startAt = startAt; }
    public LocalDateTime getEndAt() { return endAt; }
    public void setEndAt(LocalDateTime endAt) { this.endAt = endAt; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
    public Integer getPriority() { return priority; }
    public void setPriority(Integer priority) { this.priority = priority; }
    public Long getImpressionCount() { return impressionCount; }
    public void setImpressionCount(Long impressionCount) { this.impressionCount = impressionCount; }
    public Long getClickCount() { return clickCount; }
    public void setClickCount(Long clickCount) { this.clickCount = clickCount; }
    public String getCreatedBy() { return createdBy; }
    public void setCreatedBy(String createdBy) { this.createdBy = createdBy; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}

