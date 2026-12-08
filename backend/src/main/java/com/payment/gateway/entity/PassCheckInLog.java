package com.payment.gateway.entity;

import java.time.LocalDateTime;
import jakarta.persistence.*;

@Entity
@Table(name = "pass_check_in_logs", indexes = {
    @Index(name = "idx_checkin_pass", columnList = "pass_id"),
    @Index(name = "idx_checkin_booking", columnList = "booking_reference")
})
public class PassCheckInLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "pass_id", nullable = false, length = 64)
    private String passId;

    @Column(name = "booking_reference", nullable = false, length = 64)
    private String bookingReference;

    @Column(name = "event_id", nullable = false, length = 64)
    private String eventId;

    @Column(name = "venue_id", nullable = false, length = 64)
    private String venueId;

    @Column(name = "guests_admitted", nullable = false)
    private Integer guestsAdmitted = 1;

    @Column(name = "staff_identifier", nullable = false, length = 64)
    private String staffIdentifier;

    @Column(name = "staff_name", length = 120)
    private String staffName;

    @Column(name = "check_in_method", nullable = false, length = 32)
    private String checkInMethod; // QR_SCAN, MANUAL_LOOKUP

    @Column(length = 300)
    private String notes;

    @Column(name = "checked_in_at", nullable = false)
    private LocalDateTime checkedInAt;

    public PassCheckInLog() {}

    @PrePersist
    public void onCreate() {
        if (checkedInAt == null) checkedInAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getPassId() { return passId; }
    public void setPassId(String passId) { this.passId = passId; }
    public String getBookingReference() { return bookingReference; }
    public void setBookingReference(String bookingReference) { this.bookingReference = bookingReference; }
    public String getEventId() { return eventId; }
    public void setEventId(String eventId) { this.eventId = eventId; }
    public String getVenueId() { return venueId; }
    public void setVenueId(String venueId) { this.venueId = venueId; }
    public Integer getGuestsAdmitted() { return guestsAdmitted; }
    public void setGuestsAdmitted(Integer guestsAdmitted) { this.guestsAdmitted = guestsAdmitted; }
    public String getStaffIdentifier() { return staffIdentifier; }
    public void setStaffIdentifier(String staffIdentifier) { this.staffIdentifier = staffIdentifier; }
    public String getStaffName() { return staffName; }
    public void setStaffName(String staffName) { this.staffName = staffName; }
    public String getCheckInMethod() { return checkInMethod; }
    public void setCheckInMethod(String checkInMethod) { this.checkInMethod = checkInMethod; }
    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
    public LocalDateTime getCheckedInAt() { return checkedInAt; }
    public void setCheckedInAt(LocalDateTime checkedInAt) { this.checkedInAt = checkedInAt; }
}

