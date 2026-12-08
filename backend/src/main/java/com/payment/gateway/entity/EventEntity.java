package com.payment.gateway.entity;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

@Entity
@Table(name = "events")
public class EventEntity {

    @Id
    @Column(nullable = false, length = 64)
    private String id;

    @Column(nullable = false, unique = true, length = 128)
    private String slug;

    @Column(nullable = false, length = 255)
    private String title;

    @Column(name = "category_slug", nullable = false, length = 64)
    private String categorySlug;

    @Column(name = "category_name", nullable = false, length = 64)
    private String categoryName;

    @Column(nullable = false, length = 64)
    private String city;

    private String neighborhood;

    @Column(nullable = false, length = 255)
    private String venue;

    @Column(length = 500)
    private String address;

    @Column(name = "latitude")
    private Double latitude;

    @Column(name = "longitude")
    private Double longitude;

    @Column(name = "date_time")
    private String dateTime;

    @Column(name = "iso_date")
    private String isoDate;

    @Column(name = "is_running_today")
    private boolean isRunningToday = false;

    private String duration;

    @Column(name = "age_restriction")
    private String ageRestriction;

    private String language;

    @Column(name = "starting_price", precision = 12, scale = 2)
    private BigDecimal startingPrice;

    @Column(name = "is_free")
    private boolean isFree = false;

    @Column(name = "squad_booking_enabled")
    private boolean squadBookingEnabled = true;

    @Column(name = "booking_status")
    private String bookingStatus = "available";

    private boolean featured = false;
    private boolean promoted = false;

    @Column(name = "sample_availability")
    private String sampleAvailability;

    @Column(name = "interested_count")
    private Integer interestedCount = 0;

    @Column(name = "tags_json", length = 1000)
    private String tagsJson;

    @Column(name = "poster_url", length = 1000)
    private String posterUrl;

    @Column(name = "banner_url", length = 1000)
    private String bannerUrl;

    @Column(name = "gallery_json", columnDefinition = "TEXT")
    private String galleryJson;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(name = "highlights_json", columnDefinition = "TEXT")
    private String highlightsJson;

    @Column(name = "performers_json", columnDefinition = "TEXT")
    private String performersJson;

    @Column(name = "ticket_tiers_json", columnDefinition = "TEXT")
    private String ticketTiersJson;

    @Column(name = "schedule_json", columnDefinition = "TEXT")
    private String scheduleJson;

    @Column(name = "venue_details_json", columnDefinition = "TEXT")
    private String venueDetailsJson;

    @Column(name = "faqs_json", columnDefinition = "TEXT")
    private String faqsJson;

    @Column(name = "total_capacity")
    private Integer totalCapacity = 5000;

    @Column(name = "available_capacity")
    private Integer availableCapacity = 5000;

    private boolean active = true;

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    public EventEntity() {
    }

    @PrePersist
    public void beforeInsert() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
        if (bookingStatus == null) {
            bookingStatus = "available";
        }
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getSlug() {
        return slug;
    }

    public void setSlug(String slug) {
        this.slug = slug;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getCategorySlug() {
        return categorySlug;
    }

    public void setCategorySlug(String categorySlug) {
        this.categorySlug = categorySlug;
    }

    public String getCategoryName() {
        return categoryName;
    }

    public void setCategoryName(String categoryName) {
        this.categoryName = categoryName;
    }

    public String getCity() {
        return city;
    }

    public void setCity(String city) {
        this.city = city;
    }

    public String getNeighborhood() {
        return neighborhood;
    }

    public void setNeighborhood(String neighborhood) {
        this.neighborhood = neighborhood;
    }

    public String getVenue() {
        return venue;
    }

    public void setVenue(String venue) {
        this.venue = venue;
    }

    public String getAddress() {
        return address;
    }

    public void setAddress(String address) {
        this.address = address;
    }

    public String getDateTime() {
        return dateTime;
    }

    public void setDateTime(String dateTime) {
        this.dateTime = dateTime;
    }

    public String getIsoDate() {
        return isoDate;
    }

    public void setIsoDate(String isoDate) {
        this.isoDate = isoDate;
    }

    public boolean isRunningToday() {
        return isRunningToday;
    }

    public void setRunningToday(boolean runningToday) {
        isRunningToday = runningToday;
    }

    public String getDuration() {
        return duration;
    }

    public void setDuration(String duration) {
        this.duration = duration;
    }

    public String getAgeRestriction() {
        return ageRestriction;
    }

    public void setAgeRestriction(String ageRestriction) {
        this.ageRestriction = ageRestriction;
    }

    public String getLanguage() {
        return language;
    }

    public void setLanguage(String language) {
        this.language = language;
    }

    public BigDecimal getStartingPrice() {
        return startingPrice;
    }

    public void setStartingPrice(BigDecimal startingPrice) {
        this.startingPrice = startingPrice;
    }

    public boolean isFree() {
        return isFree;
    }

    public void setFree(boolean free) {
        isFree = free;
    }

    public boolean isSquadBookingEnabled() {
        return squadBookingEnabled;
    }

    public void setSquadBookingEnabled(boolean squadBookingEnabled) {
        this.squadBookingEnabled = squadBookingEnabled;
    }

    public String getBookingStatus() {
        return bookingStatus;
    }

    public void setBookingStatus(String bookingStatus) {
        this.bookingStatus = bookingStatus;
    }

    public boolean isFeatured() {
        return featured;
    }

    public void setFeatured(boolean featured) {
        this.featured = featured;
    }

    public boolean isPromoted() {
        return promoted;
    }

    public void setPromoted(boolean promoted) {
        this.promoted = promoted;
    }

    public String getSampleAvailability() {
        return sampleAvailability;
    }

    public void setSampleAvailability(String sampleAvailability) {
        this.sampleAvailability = sampleAvailability;
    }

    public Integer getInterestedCount() {
        return interestedCount;
    }

    public void setInterestedCount(Integer interestedCount) {
        this.interestedCount = interestedCount;
    }

    public String getTagsJson() {
        return tagsJson;
    }

    public void setTagsJson(String tagsJson) {
        this.tagsJson = tagsJson;
    }

    public String getPosterUrl() {
        return posterUrl;
    }

    public void setPosterUrl(String posterUrl) {
        this.posterUrl = posterUrl;
    }

    public String getBannerUrl() {
        return bannerUrl;
    }

    public void setBannerUrl(String bannerUrl) {
        this.bannerUrl = bannerUrl;
    }

    public String getGalleryJson() {
        return galleryJson;
    }

    public void setGalleryJson(String galleryJson) {
        this.galleryJson = galleryJson;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public String getHighlightsJson() {
        return highlightsJson;
    }

    public void setHighlightsJson(String highlightsJson) {
        this.highlightsJson = highlightsJson;
    }

    public String getPerformersJson() {
        return performersJson;
    }

    public void setPerformersJson(String performersJson) {
        this.performersJson = performersJson;
    }

    public String getTicketTiersJson() {
        return ticketTiersJson;
    }

    public void setTicketTiersJson(String ticketTiersJson) {
        this.ticketTiersJson = ticketTiersJson;
    }

    public String getScheduleJson() {
        return scheduleJson;
    }

    public void setScheduleJson(String scheduleJson) {
        this.scheduleJson = scheduleJson;
    }

    public String getVenueDetailsJson() {
        return venueDetailsJson;
    }

    public void setVenueDetailsJson(String venueDetailsJson) {
        this.venueDetailsJson = venueDetailsJson;
    }

    public String getFaqsJson() {
        return faqsJson;
    }

    public void setFaqsJson(String faqsJson) {
        this.faqsJson = faqsJson;
    }

    public Integer getTotalCapacity() {
        return totalCapacity;
    }

    public void setTotalCapacity(Integer totalCapacity) {
        this.totalCapacity = totalCapacity;
    }

    public Integer getAvailableCapacity() {
        return availableCapacity;
    }

    public void setAvailableCapacity(Integer availableCapacity) {
        this.availableCapacity = availableCapacity;
    }

    public boolean isActive() {
        return active;
    }

    public void setActive(boolean active) {
        this.active = active;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public Double getLatitude() {
        return latitude;
    }

    public void setLatitude(Double latitude) {
        this.latitude = latitude;
    }

    public Double getLongitude() {
        return longitude;
    }

    public void setLongitude(Double longitude) {
        this.longitude = longitude;
    }
}
