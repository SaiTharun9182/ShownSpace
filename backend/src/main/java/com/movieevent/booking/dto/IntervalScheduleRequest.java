
package com.movieevent.booking.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public class IntervalScheduleRequest {

    @NotNull
    private Long showId;

    @NotNull
    @Min(1)
    @Max(600)
    private Integer intervalStartMinute;

    @NotNull
    @Min(1)
    @Max(60)
    private Integer intervalDurationMinutes;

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
}
