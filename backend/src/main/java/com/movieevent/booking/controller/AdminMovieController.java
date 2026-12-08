
package com.movieevent.booking.controller;

import com.movieevent.booking.dto.MovieRequest;
import com.movieevent.booking.entity.Movie;
import com.movieevent.booking.service.AdminMovieService;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/movies")
public class AdminMovieController {

    private final AdminMovieService adminMovieService;

    public AdminMovieController(AdminMovieService adminMovieService) {
        this.adminMovieService = adminMovieService;
    }

    @GetMapping
    public ResponseEntity<List<Movie>> getAllMovies() {
        return ResponseEntity.ok(adminMovieService.getAllMovies());
    }

    @GetMapping("/{id}")
    public ResponseEntity<Movie> getMovieById(
            @PathVariable Long id) {
        return ResponseEntity.ok(
                adminMovieService.getMovieById(id));
    }

    @PostMapping
    public ResponseEntity<Movie> createMovie(
            @RequestBody MovieRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(adminMovieService.createMovie(request));
    }

    @PutMapping("/{id}")
    public ResponseEntity<Movie> updateMovie(
            @PathVariable Long id,
            @RequestBody MovieRequest request) {
        return ResponseEntity.ok(
                adminMovieService.updateMovie(id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Movie> deactivateMovie(
            @PathVariable Long id) {
        return ResponseEntity.ok(
                adminMovieService.deactivateMovie(id));
    }
}
