package com.payment.gateway.entity;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import jakarta.persistence.*;

@Entity
@Table(name = "nightlife_venues", indexes = {
    @Index(name = "idx_nl_venue_city", columnList = "city"),
    @Index(name = "idx_nl_venue_type", columnList = "venue_type")
})
public class NightlifeVenue {

    @Id
    @Column(nullable = false, length = 64)
    private String id;

    @Column(nullable = false, unique = true, length = 128)
    private String slug;

    @Column(nullable = false, length = 200)
    private String name;

    @Column(name = "venue_type", nullable = false, length = 48)
    private String venueType; // PUB, LOUNGE, NIGHTCLUB, BREWERY, SPORTS_BAR, PRIVATE_EVENT_VENUE

    @Column(name = "setting", nullable = false, length = 48)
    private String setting; // INDOOR, OUTDOOR, ROOFTOP, TERRACE, GARDEN, POOLSIDE, WATERFRONT, INDOOR_OUTDOOR

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(nullable = false, length = 64)
    private String city;

    @Column(nullable = false, length = 120)
    private String locality;

    @Column(length = 500)
    private String address;

    private Double latitude;
    private Double longitude;

    @Column(nullable = false, length = 64)
    private String timezone = "Asia/Kolkata";

    @Column(name = "cover_image_url", length = 1000)
    private String coverImageUrl;

    @Column(name = "banner_image_url", length = 1000)
    private String bannerImageUrl;

    @Column(name = "gallery_json", columnDefinition = "TEXT")
    private String galleryJson;

    @Column(name = "facilities_json", columnDefinition = "TEXT")
    private String facilitiesJson;

    @Column(name = "accessibility_features_json", columnDefinition = "TEXT")
    private String accessibilityFeaturesJson;

    @Column(name = "vibe_tags_json", columnDefinition = "TEXT")
    private String vibeTagsJson;

    @Column(name = "operating_hours_json", columnDefinition = "TEXT")
    private String operatingHoursJson;

    @Column(name = "open_time", length = 16)
    private String openTime;

    @Column(name = "close_time", length = 16)
    private String closeTime;

    @Column(name = "price_range_tier", length = 32)
    private String priceRangeTier; // BUDGET, MID, PREMIUM, LUXURY

    @Column(name = "min_entry_price", precision = 12, scale = 2)
    private BigDecimal minEntryPrice = BigDecimal.ZERO;

    @Column(name = "age_eligibility", length = 120)
    private String ageEligibility;

    @Column(name = "family_friendly_confirmed", nullable = false)
    private boolean familyFriendlyConfirmed = false;

    @Column(name = "dress_code", length = 255)
    private String dressCode;

    @Column(name = "entry_policy", columnDefinition = "TEXT")
    private String entryPolicy;

    @Column(name = "reservation_conditions", columnDefinition = "TEXT")
    private String reservationConditions;

    @Column(name = "cancellation_policy", columnDefinition = "TEXT")
    private String cancellationPolicy;

    @Column(name = "contact_phone", length = 32)
    private String contactPhone;

    @Column(name = "contact_email", length = 160)
    private String contactEmail;

    @Column(name = "website_url", length = 300)
    private String websiteUrl;

    @Column(name = "instagram_handle", length = 100)
    private String instagramHandle;

    @Column(nullable = false)
    private boolean verified = false;

    @Column(nullable = false)
    private boolean featured = false;

    @Column(nullable = false)
    private boolean sponsored = false;

    @Column(name = "view_count", nullable = false)
    private Long viewCount = 0L;

    @Column(name = "save_count", nullable = false)
    private Long saveCount = 0L;

    @Column(name = "average_rating", nullable = false)
    private Double averageRating = 0.0;

    @Column(name = "review_count", nullable = false)
    private Integer reviewCount = 0;

    @Column(name = "venue_supplied_info", nullable = false)
    private boolean venueSuppliedInfo = true;

    @Column(name = "last_updated_at")
    private LocalDateTime lastUpdatedAt;

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @Column(nullable = false)
    private boolean active = true;

    @Column(name = "owner_mobile", length = 32)
    private String ownerMobile;

    @Column(name = "approval_status", nullable = false, length = 32)
    private String approvalStatus = "APPROVED"; // PENDING_APPROVAL, APPROVED, REJECTED

    @Column(name = "rejection_reason", length = 500)
    private String rejectionReason;

    @Column(name = "last_submitted_at")
    private LocalDateTime lastSubmittedAt;

    @Column(name = "last_approved_at")
    private LocalDateTime lastApprovedAt;

    @Column(name = "video_urls_json", columnDefinition = "TEXT")
    private String videoUrlsJson;

    public NightlifeVenue() {}

    @PrePersist
    public void onCreate() {
        LocalDateTime now = LocalDateTime.now();
        if (createdAt == null) createdAt = now;
        if (lastUpdatedAt == null) lastUpdatedAt = now;
        if (timezone == null || timezone.isBlank()) timezone = "Asia/Kolkata";
        if (approvalStatus == null || approvalStatus.isBlank()) approvalStatus = "APPROVED";
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getSlug() { return slug; }
    public void setSlug(String slug) { this.slug = slug; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getVenueType() { return venueType; }
    public void setVenueType(String venueType) { this.venueType = venueType; }
    public String getSetting() { return setting; }
    public void setSetting(String setting) { this.setting = setting; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getCity() { return city; }
    public void setCity(String city) { this.city = city; }
    public String getLocality() { return locality; }
    public void setLocality(String locality) { this.locality = locality; }
    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }
    public Double getLatitude() { return latitude; }
    public void setLatitude(Double latitude) { this.latitude = latitude; }
    public Double getLongitude() { return longitude; }
    public void setLongitude(Double longitude) { this.longitude = longitude; }
    public String getTimezone() { return timezone; }
    public void setTimezone(String timezone) { this.timezone = timezone; }
    public String getCoverImageUrl() { return coverImageUrl; }
    public void setCoverImageUrl(String coverImageUrl) { this.coverImageUrl = coverImageUrl; }
    public String getBannerImageUrl() { return bannerImageUrl; }
    public void setBannerImageUrl(String bannerImageUrl) { this.bannerImageUrl = bannerImageUrl; }
    public String getGalleryJson() { return galleryJson; }
    public void setGalleryJson(String galleryJson) { this.galleryJson = galleryJson; }
    public String getFacilitiesJson() { return facilitiesJson; }
    public void setFacilitiesJson(String facilitiesJson) { this.facilitiesJson = facilitiesJson; }
    public String getAccessibilityFeaturesJson() { return accessibilityFeaturesJson; }
    public void setAccessibilityFeaturesJson(String accessibilityFeaturesJson) { this.accessibilityFeaturesJson = accessibilityFeaturesJson; }
    public String getVibeTagsJson() { return vibeTagsJson; }
    public void setVibeTagsJson(String vibeTagsJson) { this.vibeTagsJson = vibeTagsJson; }
    public String getOperatingHoursJson() { return operatingHoursJson; }
    public void setOperatingHoursJson(String operatingHoursJson) { this.operatingHoursJson = operatingHoursJson; }
    public String getOpenTime() { return openTime; }
    public void setOpenTime(String openTime) { this.openTime = openTime; }
    public String getCloseTime() { return closeTime; }
    public void setCloseTime(String closeTime) { this.closeTime = closeTime; }
    public String getPriceRangeTier() { return priceRangeTier; }
    public void setPriceRangeTier(String priceRangeTier) { this.priceRangeTier = priceRangeTier; }
    public BigDecimal getMinEntryPrice() { return minEntryPrice; }
    public void setMinEntryPrice(BigDecimal minEntryPrice) { this.minEntryPrice = minEntryPrice; }
    public String getAgeEligibility() { return ageEligibility; }
    public void setAgeEligibility(String ageEligibility) { this.ageEligibility = ageEligibility; }
    public boolean isFamilyFriendlyConfirmed() { return familyFriendlyConfirmed; }
    public void setFamilyFriendlyConfirmed(boolean familyFriendlyConfirmed) { this.familyFriendlyConfirmed = familyFriendlyConfirmed; }
    public String getDressCode() { return dressCode; }
    public void setDressCode(String dressCode) { this.dressCode = dressCode; }
    public String getEntryPolicy() { return entryPolicy; }
    public void setEntryPolicy(String entryPolicy) { this.entryPolicy = entryPolicy; }
    public String getReservationConditions() { return reservationConditions; }
    public void setReservationConditions(String reservationConditions) { this.reservationConditions = reservationConditions; }
    public String getCancellationPolicy() { return cancellationPolicy; }
    public void setCancellationPolicy(String cancellationPolicy) { this.cancellationPolicy = cancellationPolicy; }
    public String getContactPhone() { return contactPhone; }
    public void setContactPhone(String contactPhone) { this.contactPhone = contactPhone; }
    public String getContactEmail() { return contactEmail; }
    public void setContactEmail(String contactEmail) { this.contactEmail = contactEmail; }
    public String getWebsiteUrl() { return websiteUrl; }
    public void setWebsiteUrl(String websiteUrl) { this.websiteUrl = websiteUrl; }
    public String getInstagramHandle() { return instagramHandle; }
    public void setInstagramHandle(String instagramHandle) { this.instagramHandle = instagramHandle; }
    public boolean isVerified() { return verified; }
    public void setVerified(boolean verified) { this.verified = verified; }
    public boolean isFeatured() { return featured; }
    public void setFeatured(boolean featured) { this.featured = featured; }
    public boolean isSponsored() { return sponsored; }
    public void setSponsored(boolean sponsored) { this.sponsored = sponsored; }
    public Long getViewCount() { return viewCount; }
    public void setViewCount(Long viewCount) { this.viewCount = viewCount; }
    public Long getSaveCount() { return saveCount; }
    public void setSaveCount(Long saveCount) { this.saveCount = saveCount; }
    public Double getAverageRating() { return averageRating; }
    public void setAverageRating(Double averageRating) { this.averageRating = averageRating; }
    public Integer getReviewCount() { return reviewCount; }
    public void setReviewCount(Integer reviewCount) { this.reviewCount = reviewCount; }
    public boolean isVenueSuppliedInfo() { return venueSuppliedInfo; }
    public void setVenueSuppliedInfo(boolean venueSuppliedInfo) { this.venueSuppliedInfo = venueSuppliedInfo; }
    public LocalDateTime getLastUpdatedAt() { return lastUpdatedAt; }
    public void setLastUpdatedAt(LocalDateTime lastUpdatedAt) { this.lastUpdatedAt = lastUpdatedAt; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
    public String getOwnerMobile() { return ownerMobile; }
    public void setOwnerMobile(String ownerMobile) { this.ownerMobile = ownerMobile; }
    public String getApprovalStatus() { return approvalStatus; }
    public void setApprovalStatus(String approvalStatus) { this.approvalStatus = approvalStatus; }
    public String getRejectionReason() { return rejectionReason; }
    public void setRejectionReason(String rejectionReason) { this.rejectionReason = rejectionReason; }
    public LocalDateTime getLastSubmittedAt() { return lastSubmittedAt; }
    public void setLastSubmittedAt(LocalDateTime lastSubmittedAt) { this.lastSubmittedAt = lastSubmittedAt; }
    public LocalDateTime getLastApprovedAt() { return lastApprovedAt; }
    public void setLastApprovedAt(LocalDateTime lastApprovedAt) { this.lastApprovedAt = lastApprovedAt; }
    public String getVideoUrlsJson() { return videoUrlsJson; }
    public void setVideoUrlsJson(String videoUrlsJson) { this.videoUrlsJson = videoUrlsJson; }
}

