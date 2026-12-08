package com.payment.gateway.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "booking_guests", indexes = {
    @Index(name = "idx_bg_booking_ref", columnList = "booking_reference")
})
public class BookingGuest {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "booking_reference", nullable = false, length = 64)
    private String bookingReference;

    @Column(name = "full_name", nullable = false, length = 160)
    private String fullName;

    @Column(length = 160)
    private String email;

    @Column(length = 32)
    private String phone;

    @Column(name = "is_primary", nullable = false)
    private boolean primaryGuest = false;

    @Column(name = "age_confirmed", nullable = false)
    private boolean ageConfirmed = true;

    @Column(name = "pass_id", length = 64)
    private String passId;

    public BookingGuest() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getBookingReference() { return bookingReference; }
    public void setBookingReference(String bookingReference) { this.bookingReference = bookingReference; }
    public String getFullName() { return fullName; }
    public void setFullName(String fullName) { this.fullName = fullName; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }
    public boolean isPrimaryGuest() { return primaryGuest; }
    public void setPrimaryGuest(boolean primaryGuest) { this.primaryGuest = primaryGuest; }
    public boolean isAgeConfirmed() { return ageConfirmed; }
    public void setAgeConfirmed(boolean ageConfirmed) { this.ageConfirmed = ageConfirmed; }
    public String getPassId() { return passId; }
    public void setPassId(String passId) { this.passId = passId; }
}

