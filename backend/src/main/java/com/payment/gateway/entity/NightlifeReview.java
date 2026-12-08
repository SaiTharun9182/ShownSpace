package com.payment.gateway.entity;

import java.time.LocalDateTime;
import jakarta.persistence.*;

@Entity
@Table(name = "nightlife_reviews", indexes = {
    @Index(name = "idx_nl_rev_venue", columnList = "venue_id"),
    @Index(name = "idx_nl_rev_event", columnList = "event_id"),
    @Index(name = "idx_nl_rev_booking", columnList = "booking_reference", unique = true)
})
public class NightlifeReview {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "booking_reference", nullable = false, unique = true, length = 64)
    private String bookingReference;

    @Column(name = "event_id", nullable = false, length = 64)
    private String eventId;

    @Column(name = "venue_id", nullable = false, length = 64)
    private String venueId;

    @Column(name = "user_mobile", nullable = false, length = 32)
    private String userMobile;

    @Column(name = "reviewer_display_name", nullable = false, length = 100)
    private String reviewerDisplayName;

    @Column(nullable = false)
    private Integer rating; // 1 to 5

    @Column(name = "tags_json", columnDefinition = "TEXT")
    private String tagsJson;

    @Column(name = "review_text", columnDefinition = "TEXT")
    private String reviewText;

    @Column(name = "photo_urls_json", columnDefinition = "TEXT")
    private String photoUrlsJson;

    @Column(name = "verified_check_in", nullable = false)
    private boolean verifiedCheckIn = false;

    @Column(name = "moderation_status", nullable = false, length = 32)
    private String moderationStatus = "APPROVED"; // APPROVED, PENDING, FLAGGED, REJECTED

    @Column(name = "report_count", nullable = false)
    private Integer reportCount = 0;

    @Column(name = "last_report_reason", length = 300)
    private String lastReportReason;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    public NightlifeReview() {}

    @PrePersist
    public void onCreate() {
        LocalDateTime now = LocalDateTime.now();
        if (createdAt == null) createdAt = now;
        if (updatedAt == null) updatedAt = now;
        if (moderationStatus == null) moderationStatus = "APPROVED";
    }

    @PreUpdate
    public void onUpdate() {
        updatedAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getBookingReference() { return bookingReference; }
    public void setBookingReference(String bookingReference) { this.bookingReference = bookingReference; }
    public String getEventId() { return eventId; }
    public void setEventId(String eventId) { this.eventId = eventId; }
    public String getVenueId() { return venueId; }
    public void setVenueId(String venueId) { this.venueId = venueId; }
    public String getUserMobile() { return userMobile; }
    public void setUserMobile(String userMobile) { this.userMobile = userMobile; }
    public String getReviewerDisplayName() { return reviewerDisplayName; }
    public void setReviewerDisplayName(String reviewerDisplayName) { this.reviewerDisplayName = reviewerDisplayName; }
    public Integer getRating() { return rating; }
    public void setRating(Integer rating) { this.rating = rating; }
    public String getTagsJson() { return tagsJson; }
    public void setTagsJson(String tagsJson) { this.tagsJson = tagsJson; }
    public String getReviewText() { return reviewText; }
    public void setReviewText(String reviewText) { this.reviewText = reviewText; }
    public String getPhotoUrlsJson() { return photoUrlsJson; }
    public void setPhotoUrlsJson(String photoUrlsJson) { this.photoUrlsJson = photoUrlsJson; }
    public boolean isVerifiedCheckIn() { return verifiedCheckIn; }
    public void setVerifiedCheckIn(boolean verifiedCheckIn) { this.verifiedCheckIn = verifiedCheckIn; }
    public String getModerationStatus() { return moderationStatus; }
    public void setModerationStatus(String moderationStatus) { this.moderationStatus = moderationStatus; }
    public Integer getReportCount() { return reportCount; }
    public void setReportCount(Integer reportCount) { this.reportCount = reportCount; }
    public String getLastReportReason() { return lastReportReason; }
    public void setLastReportReason(String lastReportReason) { this.lastReportReason = lastReportReason; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}

