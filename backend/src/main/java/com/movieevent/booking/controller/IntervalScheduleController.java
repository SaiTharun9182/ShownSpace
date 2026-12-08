
package com.movieevent.booking.controller;

import com.movieevent.booking.dto.IntervalScheduleRequest;
import com.movieevent.booking.entity.IntervalSchedule;
import com.movieevent.booking.service.IntervalScheduleService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/interval-schedules")
public class IntervalScheduleController {

    private final IntervalScheduleService intervalScheduleService;

    public IntervalScheduleController(
            IntervalScheduleService intervalScheduleService) {
        this.intervalScheduleService = intervalScheduleService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public IntervalSchedule configure(
            @Valid @RequestBody IntervalScheduleRequest request) {
        return intervalScheduleService.configure(request);
    }

    @GetMapping
    public List<IntervalSchedule> getAll() {
        return intervalScheduleService.getAll();
    }

    @GetMapping("/show/{showId}")
    public IntervalSchedule getByShowId(@PathVariable Long showId) {
        return intervalScheduleService.getByShowId(showId);
    }

    @PatchMapping("/show/{showId}/enabled")
    public IntervalSchedule setEnabled(
            @PathVariable Long showId,
            @RequestParam boolean enabled) {
        return intervalScheduleService.setEnabled(showId, enabled);
    }
}
