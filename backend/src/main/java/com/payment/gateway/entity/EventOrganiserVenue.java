package com.payment.gateway.entity;

import java.math.BigDecimal;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.Table;
import jakarta.persistence.Version;

@Entity
@Table(name = "event_organiser_venues", indexes = {
    @Index(name = "idx_eo_venue_city", columnList = "city"),
    @Index(name = "idx_eo_venue_area", columnList = "area")
})
public class EventOrganiserVenue {
    @Id @Column(length = 80) private String id;
    @Column(nullable = false, unique = true, length = 140) private String slug;
    @Column(nullable = false, length = 200) private String name;
    @Column(nullable = false, length = 100) private String city;
    @Column(nullable = false, length = 140) private String area;
    @Column(nullable = false) private int capacity;
    @Column(name = "starting_price", nullable = false, precision = 14, scale = 2) private BigDecimal startingPrice = BigDecimal.ZERO;
    @Column(name = "category_slugs_json", columnDefinition = "TEXT") private String categorySlugsJson = "[]";
    @Column(name = "payload_json", nullable = false, columnDefinition = "TEXT") private String payloadJson;
    @Column(name = "owner_mobile", length = 32) private String ownerMobile;
    @Column(nullable = false) private boolean active = true;
    @Version private Long version;
    public EventOrganiserVenue() {}
    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getSlug() { return slug; }
    public void setSlug(String slug) { this.slug = slug; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getCity() { return city; }
    public void setCity(String city) { this.city = city; }
    public String getArea() { return area; }
    public void setArea(String area) { this.area = area; }
    public int getCapacity() { return capacity; }
    public void setCapacity(int capacity) { this.capacity = capacity; }
    public BigDecimal getStartingPrice() { return startingPrice; }
    public void setStartingPrice(BigDecimal startingPrice) { this.startingPrice = startingPrice; }
    public String getCategorySlugsJson() { return categorySlugsJson; }
    public void setCategorySlugsJson(String categorySlugsJson) { this.categorySlugsJson = categorySlugsJson; }
    public String getPayloadJson() { return payloadJson; }
    public void setPayloadJson(String payloadJson) { this.payloadJson = payloadJson; }
    public String getOwnerMobile() { return ownerMobile; }
    public void setOwnerMobile(String ownerMobile) { this.ownerMobile = ownerMobile; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
}
