
package com.movieevent.booking.dto;

public record TheatreRequest(
        String name,
        String city,
        String area,
        String address,
        String postalCode,
        String contactNumber
) {
}
