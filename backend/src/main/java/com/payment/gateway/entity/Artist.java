package com.payment.gateway.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "nightlife_artists", indexes = {
    @Index(name = "idx_nl_artist_norm", columnList = "normalized_name")
})
public class Artist {

    @Id
    @Column(nullable = false, length = 64)
    private String id;

    @Column(name = "canonical_name", nullable = false, length = 160)
    private String canonicalName;

    @Column(name = "normalized_name", nullable = false, length = 160)
    private String normalizedName;

    @Column(name = "artist_type", nullable = false, length = 48)
    private String artistType; // DJ, BAND, SINGER, MC, PRODUCER, LIVE_ACT

    @Column(name = "genres_json", columnDefinition = "TEXT")
    private String genresJson;

    @Column(columnDefinition = "TEXT")
    private String bio;

    @Column(name = "image_url", length = 1000)
    private String imageUrl;

    @Column(name = "origin_city", length = 80)
    private String originCity;

    @Column(nullable = false)
    private boolean verified = false;

    public Artist() {}

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getCanonicalName() { return canonicalName; }
    public void setCanonicalName(String canonicalName) { this.canonicalName = canonicalName; }
    public String getNormalizedName() { return normalizedName; }
    public void setNormalizedName(String normalizedName) { this.normalizedName = normalizedName; }
    public String getArtistType() { return artistType; }
    public void setArtistType(String artistType) { this.artistType = artistType; }
    public String getGenresJson() { return genresJson; }
    public void setGenresJson(String genresJson) { this.genresJson = genresJson; }
    public String getBio() { return bio; }
    public void setBio(String bio) { this.bio = bio; }
    public String getImageUrl() { return imageUrl; }
    public void setImageUrl(String imageUrl) { this.imageUrl = imageUrl; }
    public String getOriginCity() { return originCity; }
    public void setOriginCity(String originCity) { this.originCity = originCity; }
    public boolean isVerified() { return verified; }
    public void setVerified(boolean verified) { this.verified = verified; }
}

