package com.payment.gateway.entity;

import java.time.LocalDateTime;
import jakarta.persistence.*;

@Entity
@Table(name = "venue_staff_assignments", indexes = {
    @Index(name = "idx_vsa_venue", columnList = "venue_id"),
    @Index(name = "idx_vsa_staff", columnList = "staff_mobile")
})
public class VenueStaffAssignment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "venue_id", nullable = false, length = 64)
    private String venueId;

    @Column(name = "staff_mobile", nullable = false, length = 32)
    private String staffMobile;

    @Column(name = "staff_name", length = 120)
    private String staffName;

    @Column(name = "assigned_by", length = 64)
    private String assignedBy;

    @Column(nullable = false)
    private boolean active = true;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    public VenueStaffAssignment() {}

    @PrePersist
    public void onCreate() {
        if (createdAt == null) createdAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getVenueId() { return venueId; }
    public void setVenueId(String venueId) { this.venueId = venueId; }
    public String getStaffMobile() { return staffMobile; }
    public void setStaffMobile(String staffMobile) { this.staffMobile = staffMobile; }
    public String getStaffName() { return staffName; }
    public void setStaffName(String staffName) { this.staffName = staffName; }
    public String getAssignedBy() { return assignedBy; }
    public void setAssignedBy(String assignedBy) { this.assignedBy = assignedBy; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}

