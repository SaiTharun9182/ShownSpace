package com.movieevent.booking.controller;

import com.movieevent.booking.dto.EventBookingRequest;
import com.movieevent.booking.entity.EventBooking;
import com.movieevent.booking.service.EventBookingService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequestMapping("/api/event-bookings")
public class EventBookingController {

    private final EventBookingService bookingService;

    public EventBookingController(EventBookingService bookingService) {
        this.bookingService = bookingService;
    }

    /** Books tickets for the logged-in user; the mobile number always comes from the JWT. */
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public EventBooking bookTickets(
            @Valid @RequestBody EventBookingRequest request,
            Authentication authentication) {
        request.setCustomerMobile(authentication.getName());
        return bookingService.bookTickets(request);
    }

    /** Convenience endpoint: the logged-in user's own event bookings. */
    @GetMapping("/me")
    public List<EventBooking> getMyBookings(Authentication authentication) {
        return bookingService.getCustomerBookings(authentication.getName());
    }

    @GetMapping("/customer/{mobile}")
    public List<EventBooking> getCustomerBookings(
            @PathVariable String mobile,
            Authentication authentication) {
        requireOwnerOrAdmin(mobile, authentication);
        return bookingService.getCustomerBookings(mobile);
    }

    @GetMapping("/{reference}")
    public EventBooking getBooking(
            @PathVariable String reference,
            Authentication authentication) {
        EventBooking booking = bookingService.getBooking(reference);
        requireOwnerOrAdmin(booking.getCustomerMobile(), authentication);
        return booking;
    }

    @PatchMapping("/{reference}/cancel")
    public EventBooking cancelBooking(
            @PathVariable String reference,
            Authentication authentication) {
        EventBooking booking = bookingService.getBooking(reference);
        requireOwnerOrAdmin(booking.getCustomerMobile(), authentication);
        return bookingService.cancelBooking(reference);
    }

    @PostMapping("/check-in")
    public EventBooking checkIn(@RequestParam String qrToken) {
        return bookingService.checkIn(qrToken);
    }

    private void requireOwnerOrAdmin(String mobile, Authentication authentication) {
        boolean admin = authentication.getAuthorities().stream()
                .anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()));
        if (!admin && !authentication.getName().equals(mobile)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "This booking belongs to another user");
        }
    }
}
