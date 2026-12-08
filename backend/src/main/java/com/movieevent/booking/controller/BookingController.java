
package com.movieevent.booking.controller;

import com.movieevent.booking.dto.CreateBookingRequest;
import com.movieevent.booking.service.TicketService;
import com.movieevent.booking.service.BookingService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

import java.util.List;
@RestController
@RequestMapping("/api/bookings")
public class BookingController {

    private final BookingService bookingService;
    private final TicketService ticketService;

    public BookingController(
            BookingService bookingService,
            TicketService ticketService) {

        this.bookingService = bookingService;
        this.ticketService = ticketService;
    }
@GetMapping("/my-bookings")
public ResponseEntity<List<Map<String, Object>>> getMyBookings(
        Authentication authentication) {

    return ResponseEntity.ok(
            bookingService.getMyBookings(authentication));
}


    @PostMapping
    public ResponseEntity<Map<String, Object>> createBooking(
            @Valid @RequestBody CreateBookingRequest request,
            Authentication authentication) {

        Map<String, Object> response =
                bookingService.createBooking(request, authentication);

        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }
    
    @GetMapping("/{bookingReference}")
    public ResponseEntity<Map<String, Object>> getBookingByReference(
            @PathVariable String bookingReference,
            Authentication authentication) {

        return ResponseEntity.ok(
                bookingService.getBookingByReference(
                        bookingReference, authentication));
    }
    @PutMapping("/{bookingReference}/cancel")
    public ResponseEntity<Map<String, Object>> cancelBooking(
            @PathVariable String bookingReference,
            Authentication authentication) {

        return ResponseEntity.ok(
                bookingService.cancelBooking(
                        bookingReference, authentication));
    }
    @GetMapping("/{bookingReference}/ticket")
    public ResponseEntity<Map<String, Object>> getTicket(
            @PathVariable String bookingReference,
            Authentication authentication) {

        return ResponseEntity.ok(
                ticketService.generateTicket(
                        bookingReference, authentication));
    }
    @PostMapping("/{bookingReference}/check-in")
    public ResponseEntity<Map<String, Object>> checkInTicket(
            @PathVariable String bookingReference,
            Authentication authentication) {

        return ResponseEntity.ok(
                ticketService.validateTicket(
                        bookingReference, authentication));
    }
    
}
