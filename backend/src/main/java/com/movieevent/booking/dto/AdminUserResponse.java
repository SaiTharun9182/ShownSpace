
package com.movieevent.booking.dto;

import java.time.LocalDateTime;

public record AdminUserResponse(
        Long id,
        String fullName,
        String mobileNumber,
        String role,
        LocalDateTime createdAt
) {
}
