package com.payment.gateway.entity;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import jakarta.persistence.*;

@Entity
@Table(name = "nightlife_events", indexes = {
    @Index(name = "idx_nl_evt_venue", columnList = "venue_id"),
    @Index(name = "idx_nl_evt_date", columnList = "event_date"),
    @Index(name = "idx_nl_evt_type", columnList = "event_type")
})
public class NightlifeEvent {

    @Id
    @Column(nullable = false, length = 64)
    private String id;

    @Column(nullable = false, unique = true, length = 128)
    private String slug;

    @Column(name = "venue_id", nullable = false, length = 64)
    private String venueId;

    @Column(nullable = false, length = 220)
    private String title;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(name = "event_type", nullable = false, length = 48)
    private String eventType; // DJ_NIGHT, LIVE_MUSIC, THEMED_PARTY, KARAOKE, SPECIAL_CELEBRATION

    @Column(name = "setting", nullable = false, length = 48)
    private String setting; // INDOOR, OUTDOOR, OPEN_AIR, ROOFTOP, TERRACE, GARDEN, POOLSIDE, WATERFRONT, INDOOR_OUTDOOR

    @Column(name = "audiences_json", columnDefinition = "TEXT")
    private String audiencesJson; // SOLO, COUPLES, FRIENDS, BIRTHDAYS, WORK_GATHERINGS, FAMILY_FRIENDLY

    @Column(name = "music_genres_json", columnDefinition = "TEXT")
    private String musicGenresJson;

    @Column(name = "event_date", nullable = false)
    private LocalDate eventDate;

    @Column(name = "doors_open_time", nullable = false)
    private LocalTime doorsOpenTime;

    @Column(name = "start_date_time", nullable = false)
    private LocalDateTime startDateTime;

    @Column(name = "end_date_time", nullable = false)
    private LocalDateTime endDateTime;

    @Column(name = "entry_cutoff_time")
    private LocalTime entryCutoffTime;

    @Column(name = "booking_cutoff_date_time")
    private LocalDateTime bookingCutoffDateTime;

    @Column(nullable = false, length = 64)
    private String timezone = "Asia/Kolkata";

    @Column(nullable = false, length = 32)
    private String status = "UPCOMING"; // UPCOMING, LIVE_NOW, SOLD_OUT, CANCELLED, COMPLETED

    @Column(name = "age_eligibility", length = 120)
    private String ageEligibility;

    @Column(name = "rules", columnDefinition = "TEXT")
    private String rules;

    @Column(name = "cover_image_url", length = 1000)
    private String coverImageUrl;

    @Column(name = "banner_image_url", length = 1000)
    private String bannerImageUrl;

    @Column(nullable = false)
    private boolean featured = false;

    @Column(name = "average_rating", nullable = false)
    private Double averageRating = 0.0;

    @Column(name = "review_count", nullable = false)
    private Integer reviewCount = 0;

    @Column(name = "view_count", nullable = false)
    private Long viewCount = 0L;

    @Column(name = "last_updated_at")
    private LocalDateTime lastUpdatedAt;

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @Column(nullable = false)
    private boolean active = true;

    public NightlifeEvent() {}

    @PrePersist
    public void onCreate() {
        LocalDateTime now = LocalDateTime.now();
        if (createdAt == null) createdAt = now;
        if (lastUpdatedAt == null) lastUpdatedAt = now;
        if (timezone == null || timezone.isBlank()) timezone = "Asia/Kolkata";
        if (status == null || status.isBlank()) status = "UPCOMING";
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getSlug() { return slug; }
    public void setSlug(String slug) { this.slug = slug; }
    public String getVenueId() { return venueId; }
    public void setVenueId(String venueId) { this.venueId = venueId; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getEventType() { return eventType; }
    public void setEventType(String eventType) { this.eventType = eventType; }
    public String getSetting() { return setting; }
    public void setSetting(String setting) { this.setting = setting; }
    public String getAudiencesJson() { return audiencesJson; }
    public void setAudiencesJson(String audiencesJson) { this.audiencesJson = audiencesJson; }
    public String getMusicGenresJson() { return musicGenresJson; }
    public void setMusicGenresJson(String musicGenresJson) { this.musicGenresJson = musicGenresJson; }
    public LocalDate getEventDate() { return eventDate; }
    public void setEventDate(LocalDate eventDate) { this.eventDate = eventDate; }
    public LocalTime getDoorsOpenTime() { return doorsOpenTime; }
    public void setDoorsOpenTime(LocalTime doorsOpenTime) { this.doorsOpenTime = doorsOpenTime; }
    public LocalDateTime getStartDateTime() { return startDateTime; }
    public void setStartDateTime(LocalDateTime startDateTime) { this.startDateTime = startDateTime; }
    public LocalDateTime getEndDateTime() { return endDateTime; }
    public void setEndDateTime(LocalDateTime endDateTime) { this.endDateTime = endDateTime; }
    public LocalTime getEntryCutoffTime() { return entryCutoffTime; }
    public void setEntryCutoffTime(LocalTime entryCutoffTime) { this.entryCutoffTime = entryCutoffTime; }
    public LocalDateTime getBookingCutoffDateTime() { return bookingCutoffDateTime; }
    public void setBookingCutoffDateTime(LocalDateTime bookingCutoffDateTime) { this.bookingCutoffDateTime = bookingCutoffDateTime; }
    public String getTimezone() { return timezone; }
    public void setTimezone(String timezone) { this.timezone = timezone; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public String getAgeEligibility() { return ageEligibility; }
    public void setAgeEligibility(String ageEligibility) { this.ageEligibility = ageEligibility; }
    public String getRules() { return rules; }
    public void setRules(String rules) { this.rules = rules; }
    public String getCoverImageUrl() { return coverImageUrl; }
    public void setCoverImageUrl(String coverImageUrl) { this.coverImageUrl = coverImageUrl; }
    public String getBannerImageUrl() { return bannerImageUrl; }
    public void setBannerImageUrl(String bannerImageUrl) { this.bannerImageUrl = bannerImageUrl; }
    public boolean isFeatured() { return featured; }
    public void setFeatured(boolean featured) { this.featured = featured; }
    public Double getAverageRating() { return averageRating; }
    public void setAverageRating(Double averageRating) { this.averageRating = averageRating; }
    public Integer getReviewCount() { return reviewCount; }
    public void setReviewCount(Integer reviewCount) { this.reviewCount = reviewCount; }
    public Long getViewCount() { return viewCount; }
    public void setViewCount(Long viewCount) { this.viewCount = viewCount; }
    public LocalDateTime getLastUpdatedAt() { return lastUpdatedAt; }
    public void setLastUpdatedAt(LocalDateTime lastUpdatedAt) { this.lastUpdatedAt = lastUpdatedAt; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
}

