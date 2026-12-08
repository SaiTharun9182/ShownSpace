package com.payment.gateway.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "nightlife_artist_aliases", indexes = {
    @Index(name = "idx_nl_alias_norm", columnList = "normalized_alias"),
    @Index(name = "idx_nl_alias_artist", columnList = "artist_id")
})
public class ArtistAlias {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "artist_id", nullable = false, length = 64)
    private String artistId;

    @Column(name = "alias_name", nullable = false, length = 160)
    private String aliasName;

    @Column(name = "normalized_alias", nullable = false, length = 160)
    private String normalizedAlias;

    public ArtistAlias() {}

    public ArtistAlias(String artistId, String aliasName, String normalizedAlias) {
        this.artistId = artistId;
        this.aliasName = aliasName;
        this.normalizedAlias = normalizedAlias;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getArtistId() { return artistId; }
    public void setArtistId(String artistId) { this.artistId = artistId; }
    public String getAliasName() { return aliasName; }
    public void setAliasName(String aliasName) { this.aliasName = aliasName; }
    public String getNormalizedAlias() { return normalizedAlias; }
    public void setNormalizedAlias(String normalizedAlias) { this.normalizedAlias = normalizedAlias; }
}

