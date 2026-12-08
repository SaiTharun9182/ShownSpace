package com.payment.gateway.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "event_organiser_categories")
public class EventOrganiserCategory {
    @Id @Column(length = 80) private String id;
    @Column(nullable = false, unique = true, length = 120) private String slug;
    @Column(nullable = false, length = 180) private String name;
    @Column(nullable = false, columnDefinition = "TEXT") private String payloadJson;
    @Column(nullable = false) private boolean active = true;
    public EventOrganiserCategory() {}
    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getSlug() { return slug; }
    public void setSlug(String slug) { this.slug = slug; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getPayloadJson() { return payloadJson; }
    public void setPayloadJson(String payloadJson) { this.payloadJson = payloadJson; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
}
