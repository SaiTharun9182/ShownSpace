
package com.movieevent.booking.controller;

import com.movieevent.booking.service.ShowSeatService;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import java.util.Map;

import com.movieevent.booking.dto.HoldSeatsRequest;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.ResponseStatus;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/shows")
public class ShowSeatController {

    private final ShowSeatService showSeatService;

    public ShowSeatController(ShowSeatService showSeatService) {
        this.showSeatService = showSeatService;
    }

    @PostMapping("/{showId}/seats/initialize")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> initializeSeats(
            @PathVariable Long showId) {
        return showSeatService.initializeSeatsForShow(showId);
    }
    @GetMapping("/{showId}/seats/status/{status}")
    public Object getSeatsByStatus(
            @PathVariable Long showId,
            @PathVariable String status) {

        if (!status.equalsIgnoreCase("AVAILABLE")
                && !status.equalsIgnoreCase("BOOKED")
                && !status.equalsIgnoreCase("HELD")) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid seat status"
            );
        }

        return showSeatService.getSeatsByStatus(showId, status);
    }

    @GetMapping("/{showId}/seats")
    public Object getSeatsForShow(@PathVariable Long showId) {
        return showSeatService.getSeatsForShow(showId);
    }
    @PostMapping("/{showId}/seats/hold")
    @ResponseStatus(HttpStatus.OK)
    public Map<String, Object> holdSeats(
            @PathVariable Long showId,
            @Valid @RequestBody HoldSeatsRequest request,
            Authentication authentication) {

        return showSeatService.holdSeats(
                showId, request, authentication);
    }
    @PostMapping("/seats/release-expired")
    public Map<String, Object> releaseExpiredHolds() {
        return showSeatService.releaseExpiredHolds();
    }
}
