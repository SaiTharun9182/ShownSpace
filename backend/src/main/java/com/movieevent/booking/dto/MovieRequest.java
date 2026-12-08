
package com.movieevent.booking.dto;

import java.time.LocalDate;

public record MovieRequest(
        String title,
        String description,
        String genre,
        String language,
        Integer durationMinutes,
        LocalDate releaseDate,
        String certificate,
        String posterUrl
) {
}
