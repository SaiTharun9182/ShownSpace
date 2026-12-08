
package com.movieevent.booking.controller;

import com.movieevent.booking.dto.MovieShowRequest;
import com.movieevent.booking.entity.MovieShow;
import com.movieevent.booking.service.MovieShowService;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/shows")
public class MovieShowController {

    private final MovieShowService movieShowService;

    public MovieShowController(MovieShowService movieShowService) {
        this.movieShowService = movieShowService;
    }

@GetMapping
public java.util.List<Map<String, Object>> getAllShows() {
    return movieShowService.getAllActiveShows()
            .stream()
            .map(this::toShowResponse)
            .toList();
}

@GetMapping("/movie/{movieId}")
public java.util.List<Map<String, Object>> getShowsByMovie(
        @PathVariable Long movieId) {
    return movieShowService.getShowsByMovie(movieId)
            .stream()
            .map(this::toShowResponse)
            .toList();
}

@GetMapping("/auditorium/{auditoriumId}")
public java.util.List<Map<String, Object>> getShowsByAuditoriumAndDate(
        @PathVariable Long auditoriumId,
        @RequestParam String date) {

    java.time.LocalDate showDate;
    try {
        showDate = java.time.LocalDate.parse(date);
    } catch (java.time.format.DateTimeParseException ex) {
        throw new org.springframework.web.server.ResponseStatusException(
                org.springframework.http.HttpStatus.BAD_REQUEST,
                "Date must use YYYY-MM-DD format");
    }

    return movieShowService
            .getShowsByAuditoriumAndDate(auditoriumId, showDate)
            .stream()
            .map(this::toShowResponse)
            .toList();
}

private Map<String, Object> toShowResponse(
        com.movieevent.booking.entity.MovieShow show) {

    Map<String, Object> response = new LinkedHashMap<>();
    response.put("showId", show.getId());
    response.put("movieId", show.getMovie().getId());
    response.put("movieTitle", show.getMovie().getTitle());
    response.put("auditoriumId", show.getAuditorium().getId());
    response.put("auditoriumName", show.getAuditorium().getName());
    response.put("showDate", show.getShowDate());
    response.put("startTime", show.getStartTime());
    response.put("endTime", show.getEndTime());
    response.put("ticketPrice", show.getTicketPrice());
    response.put("active", show.isActive());
    return response;
}


    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> createShow(
            @RequestBody MovieShowRequest request) {

        MovieShow show = movieShowService.createShow(request);

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("message", "Movie show scheduled successfully");
        response.put("showId", show.getId());
        response.put("movieId", show.getMovie().getId());
        response.put("movieTitle", show.getMovie().getTitle());
        response.put("auditoriumId", show.getAuditorium().getId());
        response.put("auditoriumName", show.getAuditorium().getName());
        response.put("showDate", show.getShowDate());
        response.put("startTime", show.getStartTime());
        response.put("endTime", show.getEndTime());
        response.put("ticketPrice", show.getTicketPrice());
        response.put("active", show.isActive());

        return response;
    }

@PutMapping("/{showId}/interval")
public Map<String, Object> updateInterval(
        @PathVariable Long showId,
        @RequestBody Map<String, String> request) {

    java.time.LocalTime intervalStartTime;
    java.time.LocalTime intervalEndTime;

    try {
        intervalStartTime = java.time.LocalTime.parse(
                request.get("intervalStartTime"));
        intervalEndTime = java.time.LocalTime.parse(
                request.get("intervalEndTime"));
    } catch (Exception ex) {
        throw new org.springframework.web.server.ResponseStatusException(
                org.springframework.http.HttpStatus.BAD_REQUEST,
                "Provide intervalStartTime and intervalEndTime in HH:mm format");
    }

    MovieShow show = movieShowService.updateIntervalTimes(
            showId, intervalStartTime, intervalEndTime);

    Map<String, Object> response = new LinkedHashMap<>();
    response.put("message", "Interval times updated successfully");
    response.put("showId", show.getId());
    response.put("intervalStartTime", show.getIntervalStartTime());
    response.put("intervalEndTime", show.getIntervalEndTime());

    return response;
}

}
