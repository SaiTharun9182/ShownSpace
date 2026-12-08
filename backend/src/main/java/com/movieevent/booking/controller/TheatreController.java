
package com.movieevent.booking.controller;

import com.movieevent.booking.entity.Theatre;
import com.movieevent.booking.service.TheatreService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/theatres")
public class TheatreController {

    private final TheatreService theatreService;

    public TheatreController(TheatreService theatreService) {
        this.theatreService = theatreService;
    }

    @PostMapping
    public ResponseEntity<Theatre> addTheatre(
            @RequestBody Theatre theatre) {
        Theatre saved = theatreService.addTheatre(theatre);
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @GetMapping
    public ResponseEntity<List<Theatre>> getAllTheatres() {
        return ResponseEntity.ok(theatreService.getAllTheatres());
    }

    @GetMapping("/city/{city}")
    public ResponseEntity<List<Theatre>> getTheatresByCity(
            @PathVariable String city) {
        return ResponseEntity.ok(
                theatreService.getTheatresByCity(city));
    }

    @GetMapping("/{id}")
    public ResponseEntity<Theatre> getTheatreById(
            @PathVariable Long id) {
        return ResponseEntity.ok(theatreService.getTheatreById(id));
    }

    @PutMapping("/{id}")
    public ResponseEntity<Theatre> updateTheatre(
            @PathVariable Long id,
            @RequestBody Theatre theatre) {
        return ResponseEntity.ok(
                theatreService.updateTheatre(id, theatre));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, String>> deleteTheatre(
            @PathVariable Long id) {
        theatreService.deleteTheatre(id);
        return ResponseEntity.ok(
                Map.of("message", "Theatre deleted successfully"));
    }
}
