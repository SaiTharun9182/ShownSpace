
package com.movieevent.booking.controller;

import com.movieevent.booking.dto.BookingResponse;
import com.movieevent.booking.service.AdminBookingService;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/bookings")
public class AdminBookingController {

    private final AdminBookingService adminBookingService;

    public AdminBookingController(
            AdminBookingService adminBookingService) {
        this.adminBookingService = adminBookingService;
    }

    // 1. Get all bookings
    @GetMapping
    public List<BookingResponse> getAllBookings() {
        return adminBookingService.getAllBookings();
    }

    // 2. Get booking by ID
    @GetMapping("/{id}")
    public BookingResponse getBookingById(@PathVariable Long id) {
        return adminBookingService.getBookingById(id);
    }

    // 3. Search booking by reference
    @GetMapping("/reference/{reference}")
    public BookingResponse getBookingByReference(
            @PathVariable String reference) {
        return adminBookingService.getBookingByReference(reference);
    }

    // 4. Filter bookings by status
    @GetMapping("/status/{status}")
    public List<BookingResponse> getBookingsByStatus(
            @PathVariable String status) {
        return adminBookingService.getBookingsByStatus(status);
    }
}
