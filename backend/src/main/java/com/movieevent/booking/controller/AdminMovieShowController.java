
package com.movieevent.booking.controller;

import com.movieevent.booking.entity.MovieShow;
import com.movieevent.booking.service.AdminMovieShowService;
import com.movieevent.booking.dto.MovieShowRequest;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/shows")
public class AdminMovieShowController {

    private final AdminMovieShowService adminMovieShowService;

    public AdminMovieShowController(
            AdminMovieShowService adminMovieShowService) {
        this.adminMovieShowService = adminMovieShowService;
    }

    @GetMapping
    public List<Map<String, Object>> getAllShows() {
        return adminMovieShowService.getAllShows()
                .stream()
                .map(this::toShowResponse)
                .toList();
    }

    @GetMapping("/{id}")
    public Map<String, Object> getShowById(@PathVariable Long id) {
        return toShowResponse(
                adminMovieShowService.getShowById(id));
    }

    @PutMapping("/{id}")
    public Map<String, Object> updateShow(
            @PathVariable Long id,
            @RequestBody MovieShowRequest request) {

        MovieShow show =
                adminMovieShowService.updateShow(id, request);

        Map<String, Object> response = toShowResponse(show);
        response.put("message", "Movie show updated successfully");

        return response;
    }

    @DeleteMapping("/{id}")
    public Map<String, Object> deactivateShow(
            @PathVariable Long id) {

        MovieShow show =
                adminMovieShowService.deactivateShow(id);

        Map<String, Object> response = toShowResponse(show);
        response.put("message", "Movie show deactivated successfully");

        return response;
    }

@PostMapping
@ResponseStatus(HttpStatus.CREATED)
public Map<String, Object> createShow(
        @RequestBody MovieShowRequest request) {

    MovieShow show = adminMovieShowService.createShow(request);

    Map<String, Object> response = toShowResponse(show);
    response.put("message", "Movie show created successfully");

    return response;
}


    private Map<String, Object> toShowResponse(MovieShow show) {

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
}
