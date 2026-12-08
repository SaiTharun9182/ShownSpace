package com.movieevent.booking.controller;

import com.movieevent.booking.dto.GroupBookingRequest;
import com.movieevent.booking.entity.GroupBooking;
import com.movieevent.booking.service.GroupBookingService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/group-bookings")
public class GroupBookingController {

    private final GroupBookingService groupBookingService;

    public GroupBookingController(
            GroupBookingService groupBookingService) {
        this.groupBookingService = groupBookingService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public GroupBooking create(
            @Valid @RequestBody GroupBookingRequest request) {
        return groupBookingService.createRequest(request);
    }

    @GetMapping("/customer/{mobile}")
    public List<GroupBooking> getByCustomer(
            @PathVariable String mobile) {
        return groupBookingService.getByCustomer(mobile);
    }

    @GetMapping("/{reference}")
    public GroupBooking getByReference(
            @PathVariable String reference) {
        return groupBookingService.getByReference(reference);
    }

    /*
     * Restrict this status-update endpoint to administrators
     * when completing Step 17.
     */
    @PatchMapping("/{reference}/status")
    public GroupBooking updateStatus(
            @PathVariable String reference,
            @RequestBody Map<String, String> request) {

        String status = request.get("status");

        if (status == null) {
            throw new org.springframework.web.server.ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Status is required"
            );
        }

        return groupBookingService.updateStatus(reference, status);
    }
}