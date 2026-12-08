package com.movieevent.booking.controller;

import com.movieevent.booking.entity.GroupBooking;
import com.movieevent.booking.service.GroupBookingService;

import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/operations")
public class AdminOperationsController {

    private final GroupBookingService groupBookingService;

    public AdminOperationsController(
            GroupBookingService groupBookingService) {
        this.groupBookingService = groupBookingService;
    }

    @GetMapping("/group-bookings/{reference}")
    public GroupBooking getGroupBooking(
            @PathVariable String reference) {
        return groupBookingService.getByReference(reference);
    }

    @PatchMapping("/group-bookings/{reference}/status")
    public GroupBooking updateGroupBookingStatus(
            @PathVariable String reference,
            @RequestBody StatusRequest request) {

        return groupBookingService.updateStatus(
                reference,
                request.getStatus()
        );
    }

    public static class StatusRequest {

        private String status;

        public StatusRequest() {
        }

        public String getStatus() {
            return status;
        }

        public void setStatus(String status) {
            this.status = status;
        }
    }
}