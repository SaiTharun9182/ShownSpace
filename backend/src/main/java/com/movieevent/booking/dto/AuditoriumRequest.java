
package com.movieevent.booking.dto;

public record AuditoriumRequest(
        Long theatreId,
        String name,
        Integer totalSeats
) {
}
