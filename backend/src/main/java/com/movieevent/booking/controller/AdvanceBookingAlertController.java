package com.movieevent.booking.controller;

import com.movieevent.booking.entity.AdvanceBookingAlert;
import com.movieevent.booking.service.AdvanceBookingAlertService;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/advance-booking-alerts")
public class AdvanceBookingAlertController {

    private final AdvanceBookingAlertService alertService;

    public AdvanceBookingAlertController(
            AdvanceBookingAlertService alertService) {
        this.alertService = alertService;
    }

    @PostMapping("/{mobile}/{movieId}")
    @ResponseStatus(HttpStatus.CREATED)
    public AdvanceBookingAlert subscribe(
            @PathVariable String mobile,
            @PathVariable Long movieId) {
        return alertService.subscribe(mobile, movieId);
    }

    @GetMapping("/{mobile}")
    public List<AdvanceBookingAlert> getByCustomer(
            @PathVariable String mobile) {
        return alertService.getByCustomer(mobile);
    }

    @DeleteMapping("/{mobile}/{movieId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void unsubscribe(
            @PathVariable String mobile,
            @PathVariable Long movieId) {
        alertService.unsubscribe(mobile, movieId);
    }

    /*
     * This endpoint should be restricted to administrators
     * when we complete Step 17 security.
     */
    @PostMapping("/movie/{movieId}/mark-notified")
    public List<AdvanceBookingAlert> markNotified(
            @PathVariable Long movieId) {
        return alertService.markAlertsNotified(movieId);
    }
}