package com.payment.gateway.entity;

import java.time.LocalDate;
import java.time.LocalDateTime;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

@Entity
@Table(name = "event_organiser_enquiries", indexes = @Index(name = "idx_eo_enquiry_venue", columnList = "venue_id"))
public class EventOrganiserEnquiry {
    @Id @Column(length = 48) private String id;
    @Column(name = "venue_id", nullable = false, length = 80) private String venueId;
    @Column(name = "venue_name", nullable = false, length = 200) private String venueName;
    @Column(nullable = false, length = 180) private String name;
    @Column(nullable = false, length = 200) private String email;
    @Column(nullable = false, length = 40) private String phone;
    @Column(name = "event_date") private LocalDate eventDate;
    @Column(columnDefinition = "TEXT") private String message;
    @Column(nullable = false, length = 24) private String status = "New";
    @Column(name = "customer_mobile", length = 32) private String customerMobile;
    @Column(name = "owner_mobile", length = 32) private String ownerMobile;
    @Column(name = "created_at", nullable = false) private LocalDateTime createdAt;
    public EventOrganiserEnquiry() {}
    @PrePersist public void beforeInsert() { if (createdAt == null) createdAt = LocalDateTime.now(); }
    public String getId() { return id; } public void setId(String v) { id=v; }
    public String getVenueId() { return venueId; } public void setVenueId(String v) { venueId=v; }
    public String getVenueName() { return venueName; } public void setVenueName(String v) { venueName=v; }
    public String getName() { return name; } public void setName(String v) { name=v; }
    public String getEmail() { return email; } public void setEmail(String v) { email=v; }
    public String getPhone() { return phone; } public void setPhone(String v) { phone=v; }
    public LocalDate getEventDate() { return eventDate; } public void setEventDate(LocalDate v) { eventDate=v; }
    public String getMessage() { return message; } public void setMessage(String v) { message=v; }
    public String getStatus() { return status; } public void setStatus(String v) { status=v; }
    public String getCustomerMobile() { return customerMobile; } public void setCustomerMobile(String v) { customerMobile=v; }
    public String getOwnerMobile() { return ownerMobile; } public void setOwnerMobile(String v) { ownerMobile=v; }
    public LocalDateTime getCreatedAt() { return createdAt; }
}
