
package com.movieevent.booking.entity;
import jakarta.persistence.Column;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "bookings")
public class Booking {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String bookingReference;

    private String mobileNumber;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "show_id", nullable = false)
    private MovieShow movieShow;

    private Integer totalSeats;

    private BigDecimal totalAmount;

    private String status = "PENDING";

    private LocalDateTime createdAt;
    
    @Column(nullable = false)
    private boolean checkedIn = false;
    
    @Column(nullable = false, columnDefinition = "boolean default false")
    private boolean reminderSent = false;
    
    @Column(nullable = false)
    private boolean showReminderSent = false;

    @Column(nullable = false)
    private boolean intervalStartReminderSent = false;

    @Column(nullable = false)
    private boolean intervalEndReminderSent = false;

    
    public boolean isReminderSent() {
        return reminderSent;
    }

    public void setReminderSent(boolean reminderSent) {
        this.reminderSent = reminderSent;
    }
    public Booking() {
    }

    @PrePersist
    public void prePersist() {
        createdAt = LocalDateTime.now();
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getBookingReference() {
        return bookingReference;
    }

    public void setBookingReference(String bookingReference) {
        this.bookingReference = bookingReference;
    }

    public String getMobileNumber() {
        return mobileNumber;
    }

    public void setMobileNumber(String mobileNumber) {
        this.mobileNumber = mobileNumber;
    }

    public MovieShow getMovieShow() {
        return movieShow;
    }

    public void setMovieShow(MovieShow movieShow) {
        this.movieShow = movieShow;
    }

    public Integer getTotalSeats() {
        return totalSeats;
    }

    public void setTotalSeats(Integer totalSeats) {
        this.totalSeats = totalSeats;
    }

    public BigDecimal getTotalAmount() {
        return totalAmount;
    }

    public void setTotalAmount(BigDecimal totalAmount) {
        this.totalAmount = totalAmount;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
    public boolean isCheckedIn() {
        return checkedIn;
    }

    public void setCheckedIn(boolean checkedIn) {
        this.checkedIn = checkedIn;
    }
    
    public boolean isShowReminderSent() {
        return showReminderSent;
    }

    public void setShowReminderSent(boolean showReminderSent) {
        this.showReminderSent = showReminderSent;
    }

    public boolean isIntervalStartReminderSent() {
        return intervalStartReminderSent;
    }

    public void setIntervalStartReminderSent(boolean intervalStartReminderSent) {
        this.intervalStartReminderSent = intervalStartReminderSent;
    }

    public boolean isIntervalEndReminderSent() {
        return intervalEndReminderSent;
    }

    public void setIntervalEndReminderSent(boolean intervalEndReminderSent) {
        this.intervalEndReminderSent = intervalEndReminderSent;
    }
}
