
package com.movieevent.booking.dto;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

public class HoldSeatsRequest {

    @NotNull(message = "Seat IDs are required")
    @NotEmpty(message = "Select at least one seat")
    @Size(max = 10, message = "You can select a maximum of 10 seats")
    private List<Long> showSeatIds;

    public HoldSeatsRequest() {
    }

    public List<Long> getShowSeatIds() {
        return showSeatIds;
    }

    public void setShowSeatIds(List<Long> showSeatIds) {
        this.showSeatIds = showSeatIds;
    }
}
