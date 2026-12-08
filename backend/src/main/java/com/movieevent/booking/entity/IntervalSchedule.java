
package com.movieevent.booking.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(
    name = "interval_schedules",
    uniqueConstraints = @UniqueConstraint(columnNames = "show_id")
)
public class IntervalSchedule {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "show_id", nullable = false)
    private Long showId;

    @Column(nullable = false)
    private Integer intervalStartMinute;

    @Column(nullable = false)
    private Integer intervalDurationMinutes;

    @Column(nullable = false)
    private boolean enabled = true;

    private LocalDateTime lastIntervalReminderAt;

    private LocalDateTime lastRestartReminderAt;

    public IntervalSchedule() {
    }

    public Long getId() {
        return id;
    }

    public Long getShowId() {
        return showId;
    }

    public void setShowId(Long showId) {
        this.showId = showId;
    }

    public Integer getIntervalStartMinute() {
        return intervalStartMinute;
    }

    public void setIntervalStartMinute(Integer intervalStartMinute) {
        this.intervalStartMinute = intervalStartMinute;
    }

    public Integer getIntervalDurationMinutes() {
        return intervalDurationMinutes;
    }

    public void setIntervalDurationMinutes(Integer intervalDurationMinutes) {
        this.intervalDurationMinutes = intervalDurationMinutes;
    }

    public boolean isEnabled() {
        return enabled;
    }

    public void setEnabled(boolean enabled) {
        this.enabled = enabled;
    }

    public LocalDateTime getLastIntervalReminderAt() {
        return lastIntervalReminderAt;
    }

    public void setLastIntervalReminderAt(LocalDateTime value) {
        this.lastIntervalReminderAt = value;
    }

    public LocalDateTime getLastRestartReminderAt() {
        return lastRestartReminderAt;
    }

    public void setLastRestartReminderAt(LocalDateTime value) {
        this.lastRestartReminderAt = value;
    }
}
